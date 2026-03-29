"""
Synthetic Dataset Generator for Venture Debt Risk Assessment
Generates 800 startup records with realistic features and risk tier labels.
"""

import numpy as np
import pandas as pd
from faker import Faker

fake = Faker()
Faker.seed(42)
np.random.seed(42)

# ──────────────────────────────────────────────
# Constants
# ──────────────────────────────────────────────
SECTORS = ["SaaS", "Fintech", "Healthtech", "E-commerce", "DeepTech"]
INVESTOR_TIERS = ["Tier 1", "Tier 2", "Angel"]
N_RECORDS = 800


def generate_dataset(n: int = N_RECORDS, risk_appetite: str = "Moderate") -> pd.DataFrame:
    """
    Generate a synthetic dataset of startup records for venture debt risk assessment.

    Returns:
        pd.DataFrame with features and a 'risk_tier' target column.
    """
    data = {
        "company_name": [fake.company() for _ in range(n)],
        "market_sector": np.random.choice(SECTORS, size=n, p=[0.30, 0.25, 0.15, 0.20, 0.10]),
        "monthly_burn_rate": np.random.lognormal(mean=10.5, sigma=0.8, size=n).astype(int),
        "cash_runway_months": np.round(np.random.gamma(shape=4, scale=3, size=n), 1),
        "arr": np.random.lognormal(mean=13.5, sigma=1.2, size=n).astype(int),
        "mom_growth_rate": np.round(np.clip(np.random.normal(0.08, 0.06, size=n), -0.05, 0.40), 3),
        "last_funding_round": np.random.lognormal(mean=15, sigma=1.0, size=n).astype(int),
        "investor_tier": np.random.choice(INVESTOR_TIERS, size=n, p=[0.30, 0.40, 0.30]),
        "debt_to_equity_ratio": np.round(np.clip(np.random.exponential(0.4, size=n), 0.01, 3.0), 2),
        "founder_experience_score": np.round(np.clip(np.random.normal(6, 2, size=n), 0, 10), 1),
        "loan_to_value_ratio": np.round(np.clip(np.random.normal(0.25, 0.12, size=n), 0.05, 0.80), 2),
        "warrant_coverage_pct": np.round(np.clip(np.random.normal(0.10, 0.05, size=n), 0.01, 0.30), 3),
    }

    df = pd.DataFrame(data)

    # ──────────────────────────────────────────
    # Compute Risk Tier via scoring formula
    # ──────────────────────────────────────────
    df["risk_tier"] = _compute_risk_tiers(df, risk_appetite)

    return df


def _compute_risk_tiers(df: pd.DataFrame, risk_appetite: str = "Moderate") -> pd.Series:
    """
    Derive risk tiers from a weighted scoring formula.
    Higher score = higher risk.
    """
    # Normalize features to 0–1 scale for scoring
    burn_norm = _min_max_norm(df["monthly_burn_rate"])
    runway_norm = 1 - _min_max_norm(df["cash_runway_months"])          # low runway = high risk
    arr_norm = 1 - _min_max_norm(df["arr"])                            # low ARR = high risk
    growth_norm = 1 - _min_max_norm(df["mom_growth_rate"])             # low growth = high risk
    funding_norm = 1 - _min_max_norm(df["last_funding_round"])         # small round = higher risk
    dte_norm = _min_max_norm(df["debt_to_equity_ratio"])               # high D/E = high risk
    exp_norm = 1 - _min_max_norm(df["founder_experience_score"])       # low experience = high risk
    ltv_norm = _min_max_norm(df["loan_to_value_ratio"])                # high LTV = high risk
    warrant_norm = _min_max_norm(df["warrant_coverage_pct"])           # high warrant = riskier deal

    # Investor tier encoding: Tier 1 = low risk, Angel = high risk
    tier_map = {"Tier 1": 0.0, "Tier 2": 0.5, "Angel": 1.0}
    tier_norm = df["investor_tier"].map(tier_map)

    # Sector risk weighting
    sector_risk = {"SaaS": 0.2, "Fintech": 0.4, "Healthtech": 0.5, "E-commerce": 0.6, "DeepTech": 0.7}
    sector_norm = df["market_sector"].map(sector_risk)

    # Weighted risk score
    risk_score = (
        0.15 * burn_norm +
        0.15 * runway_norm +
        0.12 * arr_norm +
        0.10 * growth_norm +
        0.08 * funding_norm +
        0.10 * dte_norm +
        0.08 * exp_norm +
        0.08 * ltv_norm +
        0.04 * warrant_norm +
        0.05 * tier_norm +
        0.05 * sector_norm
    )

    # Add slight noise for realism
    risk_score += np.random.normal(0, 0.03, size=len(df))

    # Adjust thresholds based on the selected Risk Appetite policy
    if risk_appetite == "Conservative":
        low_p = 25  # Only 25% are Low Risk
        high_p = 60 # Top 40% are High Risk
    elif risk_appetite == "Aggressive":
        low_p = 55  # Top 55% are Low Risk
        high_p = 85 # Only top 15% are High Risk
    else: # Moderate
        low_p = 40
        high_p = 75

    low_thresh = np.percentile(risk_score, low_p)
    high_thresh = np.percentile(risk_score, high_p)

    tiers = pd.Series("Medium", index=df.index)
    tiers[risk_score <= low_thresh] = "Low"
    tiers[risk_score > high_thresh] = "High"

    return tiers


def _min_max_norm(series: pd.Series) -> pd.Series:
    """Min-Max normalize a pandas Series to [0, 1]."""
    mn, mx = series.min(), series.max()
    if mx == mn:
        return pd.Series(0.5, index=series.index)
    return (series - mn) / (mx - mn)


def get_feature_columns() -> list:
    """Return list of feature column names (excludes company_name and target)."""
    return [
        "monthly_burn_rate",
        "cash_runway_months",
        "arr",
        "mom_growth_rate",
        "last_funding_round",
        "investor_tier",
        "debt_to_equity_ratio",
        "founder_experience_score",
        "loan_to_value_ratio",
        "warrant_coverage_pct",
        "market_sector",
    ]


def get_feature_descriptions() -> dict:
    """Return human-readable descriptions for each feature."""
    return {
        "monthly_burn_rate": "Monthly Burn Rate (USD)",
        "cash_runway_months": "Cash Runway (Months)",
        "arr": "Annual Recurring Revenue (USD)",
        "mom_growth_rate": "Month-over-Month Growth Rate",
        "last_funding_round": "Last Funding Round Size (USD)",
        "investor_tier": "Investor Tier",
        "debt_to_equity_ratio": "Debt-to-Equity Ratio",
        "founder_experience_score": "Founder Experience Score (0–10)",
        "loan_to_value_ratio": "Loan-to-Value Ratio",
        "warrant_coverage_pct": "Warrant Coverage (%)",
        "market_sector": "Market Sector",
    }
