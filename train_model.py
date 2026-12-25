"""Train and evaluate the Food Delivery ETA prediction pipeline.

Run from this directory with: python train_model.py
The script expects data/Food_Delivery_Times_Cleaned.csv relative to this file.
"""
from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LinearRegression, Ridge, Lasso
from sklearn.metrics import mean_absolute_error, mean_squared_error
from sklearn.model_selection import train_test_split, GridSearchCV
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

ROOT = Path(__file__).resolve().parent
DATA_PATH = ROOT / "data" / "Food_Delivery_Times_Cleaned.csv"
MODEL_PATH = ROOT / "model.pkl"
RANDOM_STATE = 336
TARGET = "Delivery_Time_min"
FEATURES = ["Distance_km", "Weather", "Traffic_Level", "Time_of_Day", "Vehicle_Type", "Preparation_Time_min", "Courier_Experience_yrs"]
NUMERIC = ["Distance_km", "Preparation_Time_min", "Courier_Experience_yrs"]
CATEGORICAL = ["Weather", "Traffic_Level", "Time_of_Day", "Vehicle_Type"]


def build_preprocessor():
    numeric_pipe = Pipeline([("imputer", SimpleImputer(strategy="median")), ("scaler", StandardScaler())])
    categorical_pipe = Pipeline([("imputer", SimpleImputer(strategy="most_frequent")), ("onehot", OneHotEncoder(handle_unknown="ignore"))])
    return ColumnTransformer([("numeric", numeric_pipe, NUMERIC), ("categorical", categorical_pipe, CATEGORICAL)])


def metrics(y_true, y_pred):
    return {"MAE": float(mean_absolute_error(y_true, y_pred)), "RMSE": float(np.sqrt(mean_squared_error(y_true, y_pred)))}


def main():
    if not DATA_PATH.exists():
        raise FileNotFoundError(f"Dataset not found: {DATA_PATH}")
    df = pd.read_csv(DATA_PATH)
    required = FEATURES + [TARGET]
    missing = [c for c in required if c not in df.columns]
    if missing:
        raise ValueError(f"Dataset is missing required columns: {missing}")
    df = df[required].copy()
    df[TARGET] = pd.to_numeric(df[TARGET], errors="coerce")
    df = df.dropna(subset=[TARGET])
    X, y = df[FEATURES], df[TARGET]
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.20, random_state=RANDOM_STATE)

    estimators = {
        "Multiple Linear Regression": LinearRegression(),
        "Ridge Regression": Ridge(alpha=1.0),
        "Lasso Regression": Lasso(alpha=0.1, max_iter=10000),
        "Random Forest Regressor": RandomForestRegressor(n_estimators=300, random_state=RANDOM_STATE, n_jobs=-1),
    }
    rows, fitted = [], {}
    for name, estimator in estimators.items():
        pipe = Pipeline([("preprocessor", build_preprocessor()), ("model", estimator)])
        pipe.fit(X_train, y_train)
        score = metrics(y_test, pipe.predict(X_test))
        rows.append({"Model": name, **score, "Stage": "Baseline"})
        fitted[name] = (pipe, score)

    # Tune Random Forest on training data only; the held-out test set remains untouched.
    rf_pipe = Pipeline([("preprocessor", build_preprocessor()), ("model", RandomForestRegressor(random_state=RANDOM_STATE, n_jobs=-1))])
    search = GridSearchCV(rf_pipe, {"model__n_estimators": [200, 400], "model__max_depth": [None, 12], "model__min_samples_leaf": [1, 2]}, cv=3, scoring="neg_root_mean_squared_error", n_jobs=-1)
    search.fit(X_train, y_train)
    tuned_pipe = search.best_estimator_
    tuned_score = metrics(y_test, tuned_pipe.predict(X_test))
    rows.append({"Model": "Tuned Random Forest", **tuned_score, "Stage": "Tuned"})

    comparison = pd.DataFrame(rows).sort_values("RMSE").reset_index(drop=True)
    comparison.to_csv(ROOT / "model_comparison.csv", index=False)
    # Select the lowest-RMSE model among all evaluated candidates.
    if tuned_score["RMSE"] <= min(v[1]["RMSE"] for v in fitted.values()):
        best_name, best_pipe, best_score = "Tuned Random Forest", tuned_pipe, tuned_score
    else:
        best_name = min(fitted, key=lambda k: fitted[k][1]["RMSE"])
        best_pipe, best_score = fitted[best_name]
    joblib.dump(best_pipe, MODEL_PATH)
    pred = best_pipe.predict(X_test)
    pd.DataFrame({"Actual_Delivery_Time_min": y_test.to_numpy(), "Predicted_Delivery_Time_min": pred}).to_csv(ROOT / "test_predictions.csv", index=False)
    report = [
        "FOOD DELIVERY ETA & DYNAMIC FEE ESTIMATOR — PROJECT REPORT",
        "=" * 66, "", "Dataset and target", f"Rows used: {len(df)}", f"Features: {', '.join(FEATURES)}", f"Target: {TARGET}",
        "", "Preprocessing", "Numeric features: median imputation + StandardScaler.", "Categorical features: most-frequent imputation + OneHotEncoder(handle_unknown='ignore').",
        "Preprocessing is fitted inside a scikit-learn Pipeline using training data only to avoid leakage.",
        "", "Train/test split", f"Training rows: {len(X_train)}", f"Testing rows: {len(X_test)}", "Test size: 20%", f"random_state: {RANDOM_STATE}",
        "", "Model comparison (held-out test set)", comparison.to_string(index=False), "", "Tuning",
        "Random Forest tuned with 3-fold GridSearchCV on the training split.", f"Best parameters: {json.dumps(search.best_params_, sort_keys=True)}",
        "", "Selected model", f"Model: {best_name}", f"MAE: {best_score['MAE']:.4f} minutes", f"RMSE: {best_score['RMSE']:.4f} minutes",
        "", "Serialization", "The complete preprocessing + estimator pipeline is saved as model.pkl using joblib.",
        "The website should pass a one-row pandas DataFrame with the exact seven feature names to pipeline.predict().",
        "", "Dynamic fee note", "The dataset has no delivery-fee target. Any fee shown by the website must be described as an illustrative rule-based estimate, not an ML prediction.",
        "", "Reproducibility", "Run: python train_model.py", "Keep package versions compatible with requirements.txt when loading the pickle artifact.",
    ]
    (ROOT / "PROJECT_REPORT.txt").write_text("\n".join(report), encoding="utf-8")
    print(comparison.to_string(index=False))
    print(f"\nSelected: {best_name}; model saved to {MODEL_PATH}")

if __name__ == "__main__":
    main()
