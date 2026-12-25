"""Verify that src/lib/ml/model-artifact.json reproduces model.pkl predictions.

Re-implements preprocessing + inference using ONLY the JSON artifact (the same
math the TypeScript runtime will use) and compares against the sklearn
pipeline on 200 random inputs. Max absolute difference must be < 1e-6.
"""

import json
import os

import joblib
import numpy as np
import pandas as pd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

with open(os.path.join(ROOT, "src/lib/ml/model-artifact.json")) as fh:
    art = json.load(fh)
model = joblib.load(os.path.join(ROOT, "model/model.pkl"))


def artifact_predict(row: dict) -> float:
    vector = []
    for i, feat in enumerate(art["numericFeatures"]):
        vector.append((float(row[feat]) - art["numericScaler"]["mean"][i]) / art["numericScaler"]["scale"][i])
    for j, feat in enumerate(art["oneHot"]["features"]):
        for level in art["oneHot"]["categories"][j]:
            vector.append(1.0 if row[feat] == level else 0.0)

    if art["modelType"] == "linear":
        return art["intercept"] + sum(c * v for c, v in zip(art["coefficients"], vector))

    preds = []
    for tree in art["trees"]:
        node = 0
        while tree["childrenLeft"][node] != -1:
            # scikit-learn converts X to float32 before traversal and compares
            # against float64 thresholds (Cython promotes the float32 input
            # back to float64). Replicate exactly: float32(x) <= threshold.
            if float(np.float32(vector[tree["feature"][node]])) <= tree["threshold"][node]:
                node = tree["childrenLeft"][node]
            else:
                node = tree["childrenRight"][node]
        preds.append(tree["value"][node])
    return float(np.mean(preds))


rng = np.random.default_rng(123)
rows = []
for _ in range(200):
    rows.append(
        {
            "Distance_km": round(float(rng.uniform(0.5, 25)), 2),
            "Weather": rng.choice(["Clear", "Foggy", "Rainy", "Snowy", "Windy"]),
            "Traffic_Level": rng.choice(["Low", "Medium", "High"]),
            "Time_of_Day": rng.choice(["Morning", "Afternoon", "Evening", "Night"]),
            "Vehicle_Type": rng.choice(["Bike", "Car", "Scooter"]),
            "Preparation_Time_min": int(rng.integers(2, 46)),
            "Courier_Experience_yrs": round(float(rng.uniform(0, 12)), 1),
        }
    )

df = pd.DataFrame(rows, columns=art["featureOrder"])
sklearn_preds = model.predict(df)
artifact_preds = np.array([artifact_predict(r) for r in rows])

diff = np.abs(sklearn_preds - artifact_preds)
print(f"n={len(rows)}  max|diff|={diff.max():.2e}  mean|diff|={diff.mean():.2e}")
assert diff.max() < 1e-6, "Artifact predictions diverge from sklearn pipeline!"
print("PARITY OK — JSON artifact reproduces model.pkl predictions.")
