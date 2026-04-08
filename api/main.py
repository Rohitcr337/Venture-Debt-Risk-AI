import io
import base64
import sys
import os
import json
import logging
from typing import Dict, Any, List, Optional

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Add parent directory to path to import utils
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from utils.data_generator import generate_dataset, get_feature_columns, get_feature_descriptions
from utils.model_trainer import prepare_data, train_and_evaluate, get_metrics_dataframe
from utils.pdf_report import generate_prediction_pdf

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import shap
import xgboost as xgb

app = FastAPI(title="Venture Debt Risk Assessment API")

# Setup CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------
# Global State (In-memory cache for simplicity)
# In production, use database/Redis for state
# ---------------------------------------------------------
logger = logging.getLogger("uvicorn.error")

try:
    df = generate_dataset()
    logger.info(f"Generated dataset with {len(df)} records.")
except Exception as e:
    logger.error(f"Failed to generate dataset: {e}")
    df = pd.DataFrame()

# Global variables for models and state
global_results = None
global_le_target = None
global_le_sector = None
global_le_tier = None
global_feature_cols = None
global_X_test = None
global_y_test = None


# ---------------------------------------------------------
# Pydantic Models for Requests
# ---------------------------------------------------------

class TrainRequest(BaseModel):
    max_depth: int = 6
    min_samples_leaf: int = 10

class PredictRequest(BaseModel):
    monthly_burn_rate: float
    cash_runway_months: float
    arr: float
    mom_growth_rate: float
    last_funding_round: float
    investor_tier: str
    debt_to_equity_ratio: float
    founder_experience_score: float
    loan_to_value_ratio: float
    warrant_coverage_pct: float
    market_sector: str

class ShapRequest(BaseModel):
    model_name: str
    class_name: str
    sample_index: Optional[int] = None  # None for Beeswarm, specific integer for Waterfall

class PdfRequest(BaseModel):
    startup_details: Dict[str, Any]
    predicted_tier: str
    confidence_scores: Dict[str, float]
    rationale: str
    feature_contributions: Dict[str, float]

class RegenerateDataRequest(BaseModel):
    num_records: int = 800
    risk_appetite: str = "Moderate"

# ---------------------------------------------------------
# Utility Functions
# ---------------------------------------------------------

def plt_to_base64() -> str:
    """Save current Matplotlib figure to Base64 string."""
    buf = io.BytesIO()
    plt.savefig(buf, format="png", bbox_inches="tight", transparent=True, dpi=120)
    buf.seek(0)
    b64 = base64.b64encode(buf.read()).decode("utf-8")
    plt.close()
    return f"data:image/png;base64,{b64}"


def configure_matplotlib_dark():
    """Configure matplotlib with the premium dark theme."""
    plt.style.use("dark_background")
    matplotlib.rcParams.update({
        "axes.facecolor": "none",
        "figure.facecolor": "none",
        "text.color": "#e0e0e0",
        "axes.labelcolor": "#e0e0e0",
        "xtick.color": "#8890a8",
        "ytick.color": "#8890a8",
        "axes.edgecolor": "#f0b429", # RGBA strings fail here, so we use HEX
    })


def compute_shap_values(model, data):
    """Compute SHAP values resiliently across SHAP library versions and model types."""
    # Always use TreeExplainer without background data for all tree-based models.
    # Passing `data` as background to sklearn models (RF, CART) causes shape mismatches.
    explainer = shap.TreeExplainer(model)
        
    raw_sv = explainer.shap_values(data)
    
    # Handle SHAP v0.51.0+ 3D array output format (samples, features, classes)
    if isinstance(raw_sv, np.ndarray) and raw_sv.ndim == 3:
        n_classes = raw_sv.shape[2]
        return explainer, [raw_sv[:, :, i] for i in range(n_classes)]
    # Handle older SHAP list-of-arrays format (one array per class)
    elif isinstance(raw_sv, list):
        return explainer, raw_sv
    # Handle single 2D array (binary or single output)
    else:
        return explainer, [raw_sv]

# ---------------------------------------------------------
# API Endpoints
# ---------------------------------------------------------

@app.get("/")
def read_root():
    return {"status": "ok", "app": "Venture Debt API"}


@app.get("/api/data-summary")
def get_data_summary():
    """Return basic high-level details and financial KPIs about the dataset."""
    tier_counts = df["risk_tier"].value_counts().to_dict() if 'risk_tier' in df.columns else {}
    stats = [
        {"label": "Average Burn Rate", "value": f"${df['monthly_burn_rate'].mean():,.0f}/mo"},
        {"label": "Median ARR", "value": f"${df['arr'].median():,.0f}"},
        {"label": "Avg Runway", "value": f"{df['cash_runway_months'].mean():.1f} months"},
        {"label": "Avg D/E Ratio", "value": f"{df['debt_to_equity_ratio'].mean():.2f}x"}
    ]

    high_risk = len(df[df['risk_tier'] == 'High']) if 'risk_tier' in df.columns else 0
    total_arr = int(df['arr'].sum()) if 'arr' in df.columns else 0
    med_runway = float(df['cash_runway_months'].median()) if 'cash_runway_months' in df.columns else 0.0
    market_sectors = int(df['market_sector'].nunique()) if 'market_sector' in df.columns else 0

    return {
        "total_records": len(df),
        "total_features": len(get_feature_columns()),
        "market_sectors": market_sectors,
        "tier_counts": tier_counts,
        "stats": stats,
        "high_risk_count": high_risk,
        "total_arr": total_arr,
        "median_runway": med_runway
    }


@app.get("/api/features")
def get_features():
    """Get list of feature columns and descriptions."""
    return {
        "columns": get_feature_columns(),
        "descriptions": get_feature_descriptions()
    }

@app.get("/api/dataset")

def get_dataset():
    """Raw dataset for EDA page."""
    # Convert DataFrame to list of dicts for JSON
    clean_df = df.replace([np.inf, -np.inf, np.nan], None)
    return clean_df.to_dict(orient="records")


@app.post("/api/train")
def train_models(req: TrainRequest):
    """Train the machine learning models and calculate metrics."""
    global global_results, global_le_target, global_le_sector, global_le_tier, global_feature_cols, global_X_test, global_y_test

    X_train, X_test, y_train, y_test, le_target, le_sector, le_tier, feature_cols = prepare_data(df)
    results = train_and_evaluate(
        X_train, X_test, y_train, y_test, le_target,
        max_depth=req.max_depth, min_samples_leaf=req.min_samples_leaf
    )
    
    # Save to global state
    global_results = results
    global_le_target = le_target
    global_le_sector = le_sector
    global_le_tier = le_tier
    global_feature_cols = feature_cols
    global_X_test = X_test
    global_y_test = y_test
    
    # Serialize for frontend
    output = {}
    classes_list = le_target.classes_.tolist()
    
    metrics_df = get_metrics_dataframe(results)
    best_model = metrics_df["F1 Score"].idxmax()
    
    for name, res in results.items():
        roc_clean = {}
        for cname, roc in res["roc_data"].items():
            roc_clean[cname] = {
                "fpr": roc["fpr"].tolist(),
                "tpr": roc["tpr"].tolist(),
                "auc": float(roc["auc"])
            }
            
        output[name] = {
            "metrics": res["metrics"],
            "confusion_matrix": res["confusion_matrix"].tolist(),
            "roc_data": roc_clean,
        }
        
    return {
        "models": output,
        "classes": classes_list,
        "best_model": best_model,
        "is_trained": True
    }


@app.get("/api/status")
def get_status():
    """Check if models are currently trained in memory."""
    is_trained = global_results is not None
    return {"is_trained": is_trained}
    

@app.post("/api/regenerate-data")
def regenerate_data(req: RegenerateDataRequest):
    """Regenerate the synthetic dataset and reset all model states."""
    global df, global_results, global_le_target, global_le_sector, global_le_tier, global_feature_cols, global_X_test, global_y_test
    
    try:
        # Generate new dataset and save to disk
        df = generate_dataset(n=req.num_records, risk_appetite=req.risk_appetite)
        
        # Reset all trained globals
        global_results = None
        global_le_target = None
        global_le_sector = None
        global_le_tier = None
        global_feature_cols = None
        global_X_test = None
        global_y_test = None
        
        return {"status": "success", "message": f"Successfully regenerated {len(df)} records.", "total_records": len(df)}
    except Exception as e:
        logger.error(f"Failed to regenerate dataset: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/shap/beeswarm")
def get_shap_beeswarm(req: ShapRequest):
    """Generate SHAP beeswarm plot as Base64 image."""
    if global_results is None:
        raise HTTPException(status_code=400, detail="Models not trained yet.")
        
    if req.model_name not in global_results:
        raise HTTPException(status_code=404, detail="Model missing.")
        
    classes = list(global_le_target.classes_)
    if req.class_name not in classes:
        raise HTTPException(status_code=400, detail="Invalid risk class")
        
    class_idx = classes.index(req.class_name)
    model = global_results[req.model_name]["model"]
    
    # We sample for speed
    X_sample = global_X_test.head(100)
    
    explainer, shap_values = compute_shap_values(model, X_sample)
    
    if class_idx >= len(shap_values):
        class_idx = 0
        
    target_shap = shap_values[class_idx]
    
    configure_matplotlib_dark()
    plt.figure(figsize=(10, 6))
    
    # Generate SHAP Plot
    shap.summary_plot(
        target_shap,
        X_sample,
        feature_names=global_feature_cols,
        show=False,
    )
    
    # Fix spine colors to prevent RGBA tuple errors
    ax = plt.gca()
    for sp in ax.spines.values():
        sp.set_color((240/255, 180/255, 41/255, 0.2)) # Custom Gold RGBA tuple
    
    return {"image_base64": plt_to_base64()}


@app.post("/api/shap/waterfall")
def get_shap_waterfall(req: ShapRequest):
    """Generate SHAP waterfall plot and feature contributions for a specific sample."""
    if global_results is None:
        raise HTTPException(status_code=400, detail="Models not trained yet.")
        
    req.sample_index = req.sample_index or 0
    if req.sample_index < 0 or req.sample_index >= len(global_X_test):
        raise HTTPException(status_code=400, detail="Invalid sample index")

    model = global_results[req.model_name]["model"]
    
    # Single sample
    X_single = global_X_test.iloc[[req.sample_index]]
    
    # Predict
    pred_idx = model.predict(X_single)[0]
    pred_class = global_le_target.classes_[pred_idx]
    actual_class = global_le_target.classes_[global_y_test.iloc[req.sample_index]]
    
    # Compute SHAP
    explainer, shap_values = compute_shap_values(model, X_single)
    
    # We always explain the *predicted* class
    target_idx = pred_idx
    if target_idx >= len(shap_values):
        target_idx = 0
        
    target_shap = shap_values[target_idx]
    
    # Expected value handling
    expected_value = explainer.expected_value
    if isinstance(expected_value, (list, np.ndarray)):
        expected_value = expected_value[target_idx]
        
    # Generate Explanation object for waterfall
    exp = shap.Explanation(
        values=target_shap[0],
        base_values=expected_value,
        data=X_single.iloc[0].values,
        feature_names=global_feature_cols,
    )
    
    configure_matplotlib_dark()
    plt.figure(figsize=(10, 6))
    
    shap.plots.waterfall(exp, max_display=10, show=False)
    
    # Fix spine colors
    ax = plt.gca()
    for sp in ax.spines.values():
        sp.set_color((240/255, 180/255, 41/255, 0.2))
        
    img_b64 = plt_to_base64()
    
    # Format feature contributions table
    feat_contribs = []
    for i, fname in enumerate(global_feature_cols):
        fval = X_single.iloc[0, i]
        sval = float(target_shap[0, i])
        
        # Risk direction mapping
        if pred_class == "Low":
            direction = "↓ Risk" if sval > 0 else "↑ Risk"
        elif pred_class == "High":
            direction = "↑ Risk" if sval > 0 else "↓ Risk"
        else:
            direction = "↑ Risk" if sval > 0 else "↓ Risk"
            
        feat_contribs.append({
            "feature": fname,
            "value": f"{fval:.4f}",
            "shap_value": sval,
            "abs_shap": abs(sval),
            "direction": direction
        })
        
    # Sort descending by absolute shap value
    feat_contribs.sort(key=lambda x: x["abs_shap"], reverse=True)
        
    return {
        "image_base64": img_b64,
        "actual_class": actual_class,
        "predicted_class": pred_class,
        "contributions": feat_contribs,
    }

# ---------------------------------------------------------
# Application Startup
# ---------------------------------------------------------


@app.post("/api/predict")
def predict_risk(req: PredictRequest):
    """Predict risk tier based on form inputs."""
    if global_results is None:
        raise HTTPException(status_code=400, detail="Models not trained yet.")
        
    # We use XGBoost as the default predictor if available, or the first trained model
    model_name = "XGBoost" if "XGBoost" in global_results else list(global_results.keys())[0]
    model = global_results[model_name]["model"]
    
    # 1. Transform raw inputs into model-ready array
    # The order MUST perfectly match `global_feature_cols` from X_train
    input_data = {
        "monthly_burn_rate": [req.monthly_burn_rate],
        "cash_runway_months": [req.cash_runway_months],
        "arr": [req.arr],
        "mom_growth_rate": [req.mom_growth_rate],
        "last_funding_round": [req.last_funding_round],
        "investor_tier": [global_le_tier.transform([req.investor_tier])[0] if req.investor_tier in global_le_tier.classes_ else 0],
        "debt_to_equity_ratio": [req.debt_to_equity_ratio],
        "founder_experience_score": [req.founder_experience_score],
        "loan_to_value_ratio": [req.loan_to_value_ratio],
        "warrant_coverage_pct": [req.warrant_coverage_pct],
        "market_sector": [global_le_sector.transform([req.market_sector])[0] if req.market_sector in global_le_sector.classes_ else 0],
    }
    
    df_input = pd.DataFrame(input_data)
    
    # Ensure correct column order
    try:
        df_input = df_input[global_feature_cols]
    except KeyError as e:
        raise HTTPException(status_code=400, detail=f"Missing feature: {e}")

    # 2. Predict
    pred_idx = model.predict(df_input)[0]
    proba = model.predict_proba(df_input)[0]
    
    predicted_tier = global_le_target.classes_[pred_idx]
    
    confidence_scores = {
        global_le_target.classes_[i]: float(p) for i, p in enumerate(proba)
    }

    # 3. Compute SHAP for this specific sample
    explainer, shap_values = compute_shap_values(model, df_input)
    
    # Handle SHAP dimensionality to always grab the predicted class
    if isinstance(shap_values, list): # List of arrays (one per class)
        sv_class = shap_values[pred_idx]
    else: # 3D array (samples, features, classes)
        sv_class = shap_values[:, :, pred_idx]
        
    sv_arr = sv_class[0] # The single sample's SHAP values
    
    expected_value = explainer.expected_value
    if isinstance(expected_value, (list, np.ndarray)):
        expected_value = expected_value[pred_idx]
        
    # Generate Explanation object for waterfall
    exp = shap.Explanation(
        values=sv_arr,
        base_values=expected_value,
        data=df_input.iloc[0].values,
        feature_names=global_feature_cols,
    )
    
    # 4. Generate SHAP Waterfall Image
    configure_matplotlib_dark()
    plt.figure(figsize=(10, 6))
    shap.plots.waterfall(exp, max_display=10, show=False)
    
    ax = plt.gca()
    for sp in ax.spines.values():
        sp.set_color((240/255, 180/255, 41/255, 0.2))
        
    img_b64 = plt_to_base64()
    
    # 5. Extract Feature Contributions for rationale
    top_feats = sorted(zip(global_feature_cols, sv_arr), key=lambda x: abs(x[1]), reverse=True)[:3]
    
    feat_contribs = {fname: float(fval) for fname, fval in zip(global_feature_cols, sv_arr)}

    # Generate the rationale text
    if predicted_tier == "Low":
        decision = "APPROVE — This startup presents a low-risk profile for venture debt."
        detail = "The company demonstrates strong fundamentals with "
    elif predicted_tier == "Medium":
        decision = "CONDITIONAL APPROVE — This startup presents moderate risk. Consider additional covenants."
        detail = "The company shows mixed signals: "
    else:
        decision = "DECLINE / REVIEW — This startup presents elevated risk for venture debt."
        detail = "Several risk factors are concerning: "

    factors = []
    for fname, fval in top_feats:
        direction = "positively" if fval < 0 else "negatively"
        factors.append(f"{fname} contributes {direction} (SHAP: {fval:+.3f})")

    rationale = f"{decision}\n\n{detail}{', '.join(factors)}.\n\n"
    rationale += f"The model predicts {predicted_tier} Risk with {max(proba):.1%} confidence. "
    rationale += f"Monthly burn of ${req.monthly_burn_rate:,} against {req.cash_runway_months:.1f} months runway "
    rationale += f"and ARR of ${req.arr:,} were key factors in this assessment."

    return {
        "predicted_tier": predicted_tier,
        "confidence_scores": confidence_scores,
        "rationale": rationale,
        "feature_contributions": feat_contribs,
        "shap_image_base64": img_b64,
        "model_used": model_name
    }

from fastapi.responses import Response

from sklearn.tree import _tree
@app.get("/api/tree-viz")
def get_tree_viz():
    """Get the decision tree structure and feature importances."""
    if global_results is None:
        raise HTTPException(status_code=400, detail="Models not trained yet.")
        
    model = global_results["Decision Tree (CART)"]["model"]
    
    # Feature Importances
    importances = model.feature_importances_
    feat_imp = [{"feature": f, "importance": float(imp)} for f, imp in zip(global_feature_cols, importances) if imp > 0]
    feat_imp.sort(key=lambda x: x["importance"], reverse=True)
    
    # Simple JSON representation of the tree structure for rendering or simple text
    from sklearn.tree import export_text
    tree_rules = export_text(model, feature_names=global_feature_cols)
    
    return {
        "feature_importances": feat_imp,
        "tree_text_rules": tree_rules
    }

@app.post("/api/report")

def export_report(req: PdfRequest):
    """Generate PDF Report using utils/pdf_report.py"""
    
    pdf_bytes = generate_prediction_pdf(
        startup_details=req.startup_details,
        predicted_tier=req.predicted_tier,
        confidence_scores=req.confidence_scores,
        rationale=req.rationale,
        feature_contributions=req.feature_contributions
    )
    
    return Response(
        content=pdf_bytes,
        media_type="application/pdf"
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
