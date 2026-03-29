"""
Model Training & Evaluation Module
Trains Decision Tree (CART), Random Forest, and XGBoost classifiers
for venture debt risk tier prediction.
"""

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder, label_binarize
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
    roc_curve,
    auc,
)
from xgboost import XGBClassifier


# ──────────────────────────────────────────────
# Data Preparation
# ──────────────────────────────────────────────

def prepare_data(df: pd.DataFrame, test_size: float = 0.2, random_state: int = 42):
    """
    Prepare features and labels for training.
    Encodes categorical features and splits into train/test sets.

    Returns:
        X_train, X_test, y_train, y_test, label_encoder, feature_names
    """
    df_model = df.drop(columns=["company_name"])

    # Encode categorical columns
    le_sector = LabelEncoder()
    le_tier = LabelEncoder()
    le_target = LabelEncoder()

    df_model["market_sector"] = le_sector.fit_transform(df_model["market_sector"])
    df_model["investor_tier"] = le_tier.fit_transform(df_model["investor_tier"])
    df_model["risk_tier"] = le_target.fit_transform(df_model["risk_tier"])

    feature_cols = [c for c in df_model.columns if c != "risk_tier"]
    X = df_model[feature_cols]
    y = df_model["risk_tier"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state, stratify=y
    )

    return X_train, X_test, y_train, y_test, le_target, le_sector, le_tier, feature_cols


# ──────────────────────────────────────────────
# Model Definitions
# ──────────────────────────────────────────────

def get_models(max_depth: int = 6, min_samples_leaf: int = 10):
    """
    Return a dictionary of model name → model instance.
    """
    models = {
        "Decision Tree (CART)": DecisionTreeClassifier(
            criterion="gini",
            max_depth=max_depth,
            min_samples_leaf=min_samples_leaf,
            class_weight="balanced",
            random_state=42,
        ),
        "Random Forest": RandomForestClassifier(
            n_estimators=150,
            criterion="gini",
            max_depth=max_depth,
            min_samples_leaf=min_samples_leaf,
            class_weight="balanced",
            random_state=42,
            n_jobs=-1,
        ),
        "XGBoost": XGBClassifier(
            n_estimators=150,
            max_depth=max_depth,
            learning_rate=0.1,
            use_label_encoder=False,
            eval_metric="mlogloss",
            random_state=42,
        ),
    }
    return models


# ──────────────────────────────────────────────
# Training & Evaluation
# ──────────────────────────────────────────────

def train_and_evaluate(X_train, X_test, y_train, y_test, le_target, max_depth=6, min_samples_leaf=10):
    """
    Train all models and compute evaluation metrics.

    Returns:
        results: dict of {model_name: {model, metrics, y_pred, y_proba, cm}}
    """
    models = get_models(max_depth=max_depth, min_samples_leaf=min_samples_leaf)
    classes = np.unique(y_train)
    n_classes = len(classes)
    results = {}

    for name, model in models.items():
        # Train
        model.fit(X_train, y_train)

        # Predict
        y_pred = model.predict(X_test)
        y_proba = model.predict_proba(X_test)

        # Metrics
        metrics = {
            "Accuracy": round(accuracy_score(y_test, y_pred), 4),
            "Precision": round(precision_score(y_test, y_pred, average="weighted", zero_division=0), 4),
            "Recall": round(recall_score(y_test, y_pred, average="weighted", zero_division=0), 4),
            "F1 Score": round(f1_score(y_test, y_pred, average="weighted", zero_division=0), 4),
            "AUC-ROC": round(
                roc_auc_score(
                    label_binarize(y_test, classes=classes),
                    y_proba,
                    multi_class="ovr",
                    average="weighted",
                ),
                4,
            ),
        }

        # Confusion Matrix
        cm = confusion_matrix(y_test, y_pred)

        # ROC curve data (per-class)
        y_test_bin = label_binarize(y_test, classes=classes)
        roc_data = {}
        for i in range(n_classes):
            fpr, tpr, _ = roc_curve(y_test_bin[:, i], y_proba[:, i])
            roc_auc_val = auc(fpr, tpr)
            class_name = le_target.inverse_transform([classes[i]])[0]
            roc_data[class_name] = {"fpr": fpr, "tpr": tpr, "auc": roc_auc_val}

        results[name] = {
            "model": model,
            "metrics": metrics,
            "y_pred": y_pred,
            "y_proba": y_proba,
            "confusion_matrix": cm,
            "roc_data": roc_data,
        }

    return results


def get_metrics_dataframe(results: dict) -> pd.DataFrame:
    """
    Convert results dict into a comparison DataFrame.
    """
    rows = []
    for name, res in results.items():
        row = {"Model": name}
        row.update(res["metrics"])
        rows.append(row)
    return pd.DataFrame(rows).set_index("Model")
