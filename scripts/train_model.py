"""
Food Delivery ETA — Model Training Script
==========================================

Trains and benchmarks the four candidate models required by the project
specification on the REAL Kaggle dataset:

    "Food Delivery Time Prediction" by denkuznetz
    https://www.kaggle.com/datasets/denkuznetz/food-delivery-time-prediction

Dataset: data/Food_Delivery_Times_Cleaned.csv (1000 rows)

Models:
    1. Multiple Linear Regression
    2. Ridge Regression
    3. Lasso Regression
    4. Random Forest Regressor (baseline + tuned via GridSearchCV)

Outputs:
    model/model.pkl              — best pipeline (joblib)
    model/metrics.json           — benchmark report (read by About page)
    model_comparison.csv         — model comparison table
    src/lib/ml/model-artifact.json — JSON export for TypeScript runtime
    plots/actual_vs_predicted.png
    plots/residuals.png
    plots/residual_distribution.png

Usage:
    python scripts/train_model.py
"""

from __future__ import annotations

import json
import math
import os
from datetime import datetime, timezone
from pathlib import Path

import joblib
import matplotlib
matplotlib.use("Agg")  # headless backend — no display required
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import Lasso, LinearRegression, Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "Food_Delivery_Times_Cleaned.csv"
MODEL_DIR = ROOT / "model"
ARTIFACT_DIR = ROOT / "src" / "lib" / "ml"
PLOTS_DIR = ROOT / "plots"

RANDOM_STATE = 336
TARGET = "Delivery_Time_min"

FEATURE_COLUMNS = [
    "Distance_km",
    "Weather",
    "Traffic_Level",
    "Time_of_Day",
    "Vehicle_Type",
    "Preparation_Time_min",
    "Courier_Experience_yrs",
]
NUMERIC_FEATURES = ["Distance_km", "Preparation_Time_min", "Courier_Experience_yrs"]
CATEGORICAL_FEATURES = ["Weather", "Traffic_Level", "Time_of_Day", "Vehicle_Type"]

# ---------------------------------------------------------------------------
# Pipeline construction
# ---------------------------------------------------------------------------

def build_preprocessor() -> ColumnTransformer:
    """Return a ColumnTransformer that fits only on training data."""
    numeric_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])
    categorical_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
    ])
    return ColumnTransformer([
        ("numeric", numeric_pipe, NUMERIC_FEATURES),
        ("categorical", categorical_pipe, CATEGORICAL_FEATURES),
    ])


def build_pipeline(estimator) -> Pipeline:
    return Pipeline([
        ("preprocessor", build_preprocessor()),
        ("model", estimator),
    ])


def metrics(y_true, y_pred) -> dict:
    return {
        "mae": round(float(mean_absolute_error(y_true, y_pred)), 4),
        "rmse": round(float(math.sqrt(mean_squared_error(y_true, y_pred))), 4),
        "r2": round(float(r2_score(y_true, y_pred)), 4),
    }


# ---------------------------------------------------------------------------
# JSON artifact export helpers
# ---------------------------------------------------------------------------

def _get_scaler(pipe: Pipeline) -> StandardScaler:
    """Extract the fitted StandardScaler from the pipeline."""
    ct = pipe.named_steps["preprocessor"]
    # The numeric sub-pipeline has an imputer then a scaler
    num_pipe = ct.named_transformers_["numeric"]
    return num_pipe.named_steps["scaler"]


def _get_encoder(pipe: Pipeline) -> OneHotEncoder:
    """Extract the fitted OneHotEncoder from the pipeline."""
    ct = pipe.named_steps["preprocessor"]
    cat_pipe = ct.named_transformers_["categorical"]
    return cat_pipe.named_steps["onehot"]


def export_linear_artifact(pipe: Pipeline, model_name: str, m: dict) -> dict:
    scaler = _get_scaler(pipe)
    encoder = _get_encoder(pipe)
    estimator = pipe.named_steps["model"]
    return {
        "schemaVersion": 1,
        "modelType": "linear",
        "modelName": model_name,
        "featureOrder": FEATURE_COLUMNS,
        "numericFeatures": NUMERIC_FEATURES,
        "categoricalFeatures": CATEGORICAL_FEATURES,
        "numericScaler": {
            "features": NUMERIC_FEATURES,
            "mean": [float(v) for v in scaler.mean_],
            "scale": [float(v) for v in scaler.scale_],
        },
        "oneHot": {
            "features": CATEGORICAL_FEATURES,
            "categories": [[str(c) for c in cats] for cats in encoder.categories_],
        },
        "intercept": float(estimator.intercept_),
        "coefficients": [float(c) for c in estimator.coef_],
        "metrics": m,
        "trainedAt": datetime.now(timezone.utc).isoformat(),
    }


def export_rf_artifact(pipe: Pipeline, model_name: str, m: dict) -> dict:
    scaler = _get_scaler(pipe)
    encoder = _get_encoder(pipe)
    forest = pipe.named_steps["model"]
    trees = []
    for est in forest.estimators_:
        t = est.tree_
        trees.append({
            "childrenLeft": [int(v) for v in t.children_left],
            "childrenRight": [int(v) for v in t.children_right],
            "feature": [int(v) for v in t.feature],
            "threshold": [float(v) for v in t.threshold],
            "value": [float(v[0][0]) for v in t.value],
        })
    return {
        "schemaVersion": 1,
        "modelType": "random_forest",
        "modelName": model_name,
        "featureOrder": FEATURE_COLUMNS,
        "numericFeatures": NUMERIC_FEATURES,
        "categoricalFeatures": CATEGORICAL_FEATURES,
        "numericScaler": {
            "features": NUMERIC_FEATURES,
            "mean": [float(v) for v in scaler.mean_],
            "scale": [float(v) for v in scaler.scale_],
        },
        "oneHot": {
            "features": CATEGORICAL_FEATURES,
            "categories": [[str(c) for c in cats] for cats in encoder.categories_],
        },
        "nEstimators": len(trees),
        "trees": trees,
        "metrics": m,
        "trainedAt": datetime.now(timezone.utc).isoformat(),
    }


# ---------------------------------------------------------------------------
# Diagnostic plots
# ---------------------------------------------------------------------------

def save_plots(y_test, y_pred, model_name: str) -> None:
    PLOTS_DIR.mkdir(exist_ok=True)

    # 1. Actual vs Predicted
    fig, ax = plt.subplots(figsize=(7, 6))
    ax.scatter(y_test, y_pred, alpha=0.5, edgecolors="none", s=18, color="#6366f1")
    lims = [min(y_test.min(), y_pred.min()), max(y_test.max(), y_pred.max())]
    ax.plot(lims, lims, "r--", linewidth=1, label="Perfect fit")
    ax.set_xlabel("Actual Delivery Time (min)")
    ax.set_ylabel("Predicted Delivery Time (min)")
    ax.set_title(f"Actual vs Predicted — {model_name}")
    ax.legend()
    fig.tight_layout()
    fig.savefig(PLOTS_DIR / "actual_vs_predicted.png", dpi=120)
    plt.close(fig)

    # 2. Residuals vs Predicted
    residuals = y_test - y_pred
    fig, ax = plt.subplots(figsize=(7, 5))
    ax.scatter(y_pred, residuals, alpha=0.5, edgecolors="none", s=18, color="#6366f1")
    ax.axhline(0, color="red", linewidth=1, linestyle="--")
    ax.set_xlabel("Predicted Delivery Time (min)")
    ax.set_ylabel("Residual (Actual − Predicted)")
    ax.set_title(f"Residuals — {model_name}")
    fig.tight_layout()
    fig.savefig(PLOTS_DIR / "residuals.png", dpi=120)
    plt.close(fig)

    # 3. Residual distribution
    fig, ax = plt.subplots(figsize=(7, 5))
    ax.hist(residuals, bins=30, color="#6366f1", edgecolor="white", linewidth=0.4)
    ax.axvline(0, color="red", linewidth=1, linestyle="--")
    ax.set_xlabel("Residual (Actual − Predicted)")
    ax.set_ylabel("Count")
    ax.set_title(f"Residual Distribution — {model_name}")
    fig.tight_layout()
    fig.savefig(PLOTS_DIR / "residual_distribution.png", dpi=120)
    plt.close(fig)

    print(f"Saved diagnostic plots to {PLOTS_DIR}/")


# ---------------------------------------------------------------------------
# Main training routine
# ---------------------------------------------------------------------------

def main() -> None:
    MODEL_DIR.mkdir(exist_ok=True)
    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)

    # --- 1. Load real dataset ---
    if not DATA_PATH.exists():
        raise FileNotFoundError(
            f"Dataset not found: {DATA_PATH}\n"
            "Place Food_Delivery_Times_Cleaned.csv in the data/ directory."
        )
    df = pd.read_csv(DATA_PATH)
    required = FEATURE_COLUMNS + [TARGET]
    missing = [c for c in required if c not in df.columns]
    if missing:
        raise ValueError(f"Dataset is missing required columns: {missing}")

    df = df[required].copy()
    df[TARGET] = pd.to_numeric(df[TARGET], errors="coerce")
    df = df.dropna(subset=[TARGET])
    print(f"Dataset loaded: {len(df)} rows, {len(FEATURE_COLUMNS)} features → {TARGET}")

    X, y = df[FEATURE_COLUMNS], df[TARGET]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=RANDOM_STATE
    )
    print(f"Train: {len(X_train)}  Test: {len(X_test)}  random_state: {RANDOM_STATE}\n")

    # --- 2. Baseline models ---
    baseline_estimators = {
        "Multiple Linear Regression": LinearRegression(),
        "Ridge Regression": Ridge(alpha=1.0),
        "Lasso Regression": Lasso(alpha=0.1, max_iter=10000),
        "Random Forest Regressor": RandomForestRegressor(
            n_estimators=300, random_state=RANDOM_STATE, n_jobs=-1
        ),
    }

    rows, fitted = [], {}
    for name, estimator in baseline_estimators.items():
        pipe = build_pipeline(estimator)
        pipe.fit(X_train, y_train)
        m = metrics(y_test, pipe.predict(X_test))
        rows.append({"Model": name, "MAE": m["mae"], "RMSE": m["rmse"], "R2": m["r2"], "Stage": "Baseline"})
        fitted[name] = (pipe, m)
        print(f"{name:35s}  MAE={m['mae']:.4f}  RMSE={m['rmse']:.4f}  R²={m['r2']:.4f}")

    # --- 3. Tune Random Forest on training data only ---
    print("\nRunning GridSearchCV for Random Forest (3-fold, training data only)…")
    rf_pipe = build_pipeline(
        RandomForestRegressor(random_state=RANDOM_STATE, n_jobs=-1)
    )
    param_grid = {
        "model__n_estimators": [200, 400],
        "model__max_depth": [None, 12],
        "model__min_samples_leaf": [1, 2],
    }
    search = GridSearchCV(
        rf_pipe, param_grid, cv=3,
        scoring="neg_root_mean_squared_error", n_jobs=-1
    )
    search.fit(X_train, y_train)
    tuned_pipe = search.best_estimator_
    tuned_m = metrics(y_test, tuned_pipe.predict(X_test))
    rows.append({"Model": "Tuned Random Forest", "MAE": tuned_m["mae"], "RMSE": tuned_m["rmse"], "R2": tuned_m["r2"], "Stage": "Tuned"})
    print(f"{'Tuned Random Forest':35s}  MAE={tuned_m['mae']:.4f}  RMSE={tuned_m['rmse']:.4f}  R²={tuned_m['r2']:.4f}")
    print(f"Best RF params: {search.best_params_}\n")

    # --- 4. Select best model (lowest RMSE on test set) ---
    all_models = {**{n: (p, m) for n, (p, m) in fitted.items()},
                  "Tuned Random Forest": (tuned_pipe, tuned_m)}
    best_name = min(all_models, key=lambda k: all_models[k][1]["rmse"])
    best_pipe, best_m = all_models[best_name]
    print(f"Selected model (lowest test RMSE): {best_name}")
    print(f"  MAE={best_m['mae']:.4f}  RMSE={best_m['rmse']:.4f}  R²={best_m['r2']:.4f}\n")

    # --- 5. Save artifacts ---
    joblib.dump(best_pipe, MODEL_DIR / "model.pkl")
    print(f"Saved model/model.pkl")

    # Save model_comparison.csv
    comparison = pd.DataFrame(rows).sort_values("RMSE").reset_index(drop=True)
    comparison.to_csv(ROOT / "model_comparison.csv", index=False)
    print(f"Saved model_comparison.csv")

    # Save test predictions
    y_pred_best = best_pipe.predict(X_test)
    pd.DataFrame({
        "Actual_Delivery_Time_min": y_test.to_numpy(),
        "Predicted_Delivery_Time_min": y_pred_best,
    }).to_csv(ROOT / "test_predictions.csv", index=False)

    # --- 6. Export JSON artifact ---
    # Build benchmark list in canonical order for About page
    benchmark_order = [
        "Multiple Linear Regression",
        "Ridge Regression",
        "Lasso Regression",
        "Random Forest Regressor",
        "Tuned Random Forest",
    ]
    benchmarks_for_report = []
    for bname in benchmark_order:
        if bname in all_models:
            bm = all_models[bname][1]
            benchmarks_for_report.append({"model": bname, **bm})

    is_rf = "Random Forest" in best_name
    if is_rf:
        artifact = export_rf_artifact(best_pipe, best_name, best_m)
    else:
        artifact = export_linear_artifact(best_pipe, best_name, best_m)

    artifact_path = ARTIFACT_DIR / "model-artifact.json"
    with open(artifact_path, "w", encoding="utf-8") as fh:
        json.dump(artifact, fh, separators=(",", ":"))
    print(f"Saved src/lib/ml/model-artifact.json ({artifact['modelType']}, {artifact['modelName']})")

    # Get actual category levels from trained encoder (sorted as sklearn sees them)
    encoder = _get_encoder(best_pipe)
    levels = {
        feat: [str(c) for c in cats]
        for feat, cats in zip(CATEGORICAL_FEATURES, encoder.categories_)
    }

    # --- 7. Save metrics.json (read by About page) ---
    report = {
        "project": "Food Delivery ETA & Dynamic Fee Estimator",
        "trainedAt": datetime.now(timezone.utc).isoformat(),
        "randomState": RANDOM_STATE,
        "dataset": {
            "source": "Kaggle — Food Delivery Time Prediction by denkuznetz",
            "url": "https://www.kaggle.com/datasets/denkuznetz/food-delivery-time-prediction",
            "file": "data/Food_Delivery_Times_Cleaned.csv",
            "nSamples": int(len(df)),
            "trainSamples": int(len(X_train)),
            "testSamples": int(len(X_test)),
            "splitRatio": "80/20",
            "seed": RANDOM_STATE,
            "description": (
                "Real-world food delivery dataset from Kaggle (denkuznetz). "
                "Contains 1,000 delivery records with seven features: "
                "distance, weather, traffic level, time of day, vehicle type, "
                "preparation time, and courier experience. "
                "Target: Delivery_Time_min."
            ),
            "target": TARGET,
        },
        "featureSchema": {
            "featureOrder": FEATURE_COLUMNS,
            "numeric": NUMERIC_FEATURES,
            "categorical": CATEGORICAL_FEATURES,
            "levels": levels,
        },
        "preprocessing": (
            "ColumnTransformer: SimpleImputer(median) + StandardScaler for numeric features; "
            "SimpleImputer(most_frequent) + OneHotEncoder(handle_unknown='ignore') for categorical features. "
            "All transformers are fitted on training data only (no data leakage)."
        ),
        "benchmarks": benchmarks_for_report,
        "selectedModel": best_name,
        "selectedMetrics": {"model": best_name, **best_m},
        "hyperparameterTuning": {
            "method": "3-fold GridSearchCV on training split only",
            "bestParams": search.best_params_,
        },
        "artifacts": {
            "sklearnPipeline": "model/model.pkl",
            "webArtifact": "src/lib/ml/model-artifact.json",
            "plots": "plots/",
        },
    }
    with open(MODEL_DIR / "metrics.json", "w", encoding="utf-8") as fh:
        json.dump(report, fh, indent=2)
    print(f"Saved model/metrics.json")

    # --- 8. Diagnostic plots ---
    save_plots(y_test.to_numpy(), y_pred_best, best_name)

    # --- 9. Update PROJECT_REPORT.txt ---
    report_lines = [
        "FOOD DELIVERY ETA & DYNAMIC FEE ESTIMATOR — PROJECT REPORT",
        "=" * 66,
        "",
        "Dataset and target",
        f"Source: Kaggle — Food Delivery Time Prediction by denkuznetz",
        f"URL: https://www.kaggle.com/datasets/denkuznetz/food-delivery-time-prediction",
        f"File: data/Food_Delivery_Times_Cleaned.csv",
        f"Rows used: {len(df)}",
        f"Features: {', '.join(FEATURE_COLUMNS)}",
        f"Target: {TARGET}",
        "",
        "Preprocessing",
        "Numeric features: median imputation + StandardScaler.",
        "Categorical features: most-frequent imputation + OneHotEncoder(handle_unknown='ignore').",
        "Preprocessing is fitted inside a scikit-learn Pipeline using training data only to avoid leakage.",
        "",
        "Train/test split",
        f"Training rows: {len(X_train)}",
        f"Testing rows: {len(X_test)}",
        "Test size: 20%",
        f"random_state: {RANDOM_STATE}",
        "",
        "Model comparison (held-out test set)",
        comparison.to_string(index=False),
        "",
        "Hyperparameter tuning",
        "Random Forest tuned with 3-fold GridSearchCV on the training split only.",
        f"Best parameters: {json.dumps(search.best_params_, sort_keys=True)}",
        "",
        "Selected model",
        f"Model: {best_name}",
        f"MAE: {best_m['mae']:.4f} minutes",
        f"RMSE: {best_m['rmse']:.4f} minutes",
        f"R²: {best_m['r2']:.4f}",
        "",
        "Serialization",
        "The complete preprocessing + estimator pipeline is saved as model/model.pkl using joblib.",
        "The website passes a one-row pandas DataFrame with the exact seven feature names to pipeline.predict().",
        "A JSON export (src/lib/ml/model-artifact.json) enables TypeScript inference without Python.",
        "",
        "Dynamic fee note",
        "The dataset has no delivery-fee target. Any fee shown by the website is a rule-based estimate, not an ML prediction.",
        "",
        "Reproducibility",
        "Run: python scripts/train_model.py",
        "Requirements: numpy, pandas, scikit-learn, joblib, matplotlib",
        "Keep package versions compatible with requirements.txt when loading the pickle artifact.",
    ]
    (ROOT / "PROJECT_REPORT.txt").write_text("\n".join(report_lines), encoding="utf-8")
    print("Updated PROJECT_REPORT.txt")

    print("\n" + "=" * 60)
    print("Training complete.")
    print(f"  Best model : {best_name}")
    print(f"  MAE        : {best_m['mae']:.4f} min")
    print(f"  RMSE       : {best_m['rmse']:.4f} min")
    print(f"  R²         : {best_m['r2']:.4f}")
    print("=" * 60)


if __name__ == "__main__":
    main()
