# Food Delivery ETA & Dynamic Fee Estimator

A university Machine Learning project presented as a production-style SaaS dashboard. It predicts food delivery time using a trained scikit-learn pipeline on the **real Kaggle dataset**, flags deliveries that risk breaching an SLA, and estimates an indicative delivery fee with transparent business rules.

**Dataset:** [Food Delivery Time Prediction by denkuznetz](https://www.kaggle.com/datasets/denkuznetz/food-delivery-time-prediction) — 1,000 real delivery records.

---

## Model Performance (Real Kaggle Dataset)

| Model | MAE (min) | RMSE (min) | R² | Stage |
|---|---|---|---|---|
| **Multiple Linear Regression** ✓ | **6.1904** | **10.3992** | **0.7765** | Baseline |
| Ridge Regression | 6.1951 | 10.3992 | 0.7765 | Baseline |
| Lasso Regression | 6.3146 | 10.4547 | 0.7741 | Baseline |
| Tuned Random Forest | 7.1745 | 11.1781 | 0.7417 | Tuned |
| Random Forest Regressor | 7.3549 | 11.2516 | 0.7383 | Baseline |

Selected model: **Multiple Linear Regression** (lowest test RMSE, random_state=336, 80/20 split).

---

## Features

- **Dashboard** — total predictions, average ETA, SLA risk count, average fee, recent history, ETA distribution, traffic & weather impact.
- **ETA Prediction** — validated 7-feature form, premium result panel with SLA status, fee breakdown and input summary.
- **Dynamic Fee Calculator** — transparent rule-based fee (`base ৳50 + high-traffic ৳20 + adverse-weather ৳15 + long-distance ৳10`), labelled *Indicative Rule-Based Fee*. Never ML-generated.
- **Prediction History** — searchable, sortable, SLA- and date-filtered table, CSV export, clear-with-confirmation.
- **Analytics** — 14-day trend, SLA distribution, traffic/weather/time-of-day/vehicle comparisons, all computed from stored predictions only.
- **About the Model** — dataset source, benchmark table, selected model, preprocessing, fee & SLA rules, limitations.

---

## Architecture

Two runtimes, one trained model:

| Layer | Web App (Next.js) | Python Reference |
|---|---|---|
| Model artifact | `src/lib/ml/model-artifact.json` — JSON export of trained pipeline, verified < 1e-14 parity | `model/model.pkl` — full scikit-learn Pipeline via joblib |
| Prediction | `src/lib/ml/predict.ts` (TypeScript reimplementation) | `backend/prediction.py` |
| Fee rules | `src/lib/ml/fee.ts` + `src/lib/config.ts` | `backend/fee_calculator.py` |
| History store | PostgreSQL via Drizzle ORM | SQLite (`backend/database.py`) |

---

## Quick Start

### 1. Prerequisites

- **Python 3.10+** with pip
- **Node.js 20+** with npm
- **PostgreSQL** (optional — predictions work without it; only history/analytics require a DB)

### 2. Train the model (run once, or when you retrain)

```bash
# Install Python dependencies
pip install numpy pandas scikit-learn joblib matplotlib

# Train on the real Kaggle dataset
python scripts/train_model.py
# → writes model/model.pkl, model/metrics.json, model_comparison.csv,
#   src/lib/ml/model-artifact.json, plots/

# Verify the JSON artifact matches model.pkl (optional but recommended)
python scripts/verify_parity.py
# → n=200  max|diff|=1.42e-14 ... PARITY OK
```

### 3. Configure environment

```bash
# Copy the example and fill in your database URL
cp .env.example .env
# Edit .env and set DATABASE_URL
```

`.env`:
```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/food_delivery_eta
```

> **Without a database**, the app still runs and predictions still work. Only history, analytics, and CSV export will be unavailable.

### 4. Set up the database (if using PostgreSQL)

```bash
npx drizzle-kit push
```

### 5. Run the web application

```bash
npm install
npm run dev
# → http://localhost:3000
```

### 6. (Optional) Run the Python reference API

```bash
pip install fastapi uvicorn[standard]
uvicorn backend.app:app --reload --port 8000
# POST http://localhost:8000/predict
```

---

## Model Details

| Property | Value |
|---|---|
| Dataset | Kaggle — Food Delivery Time Prediction (denkuznetz), 1,000 rows |
| Target | `Delivery_Time_min` |
| Features (7) | `Distance_km`, `Weather`, `Traffic_Level`, `Time_of_Day`, `Vehicle_Type`, `Preparation_Time_min`, `Courier_Experience_yrs` |
| Preprocessing | `SimpleImputer(median)` + `StandardScaler` for numeric; `SimpleImputer(most_frequent)` + `OneHotEncoder(handle_unknown='ignore')` for categorical |
| Split | 80/20, `random_state=336` |
| Selected model | Multiple Linear Regression |
| MAE | 6.19 min |
| RMSE | 10.40 min |
| R² | 0.7765 |
| Parity | JSON artifact matches model.pkl to max|diff| < 1.42e-14 on 200 test inputs |

---

## Fee & SLA Rules

**Indicative Rule-Based Fee** (not ML-generated — dataset has no fee column):

| Rule | Amount |
|---|---|
| Base fee | ৳50 |
| High traffic surcharge | +৳20 |
| Adverse weather (Rainy, Snowy, Foggy) | +৳15 |
| Distance > 8 km | +৳10 |

**SLA threshold:** 60 minutes (configurable in `src/lib/config.ts`).
- ETA ≤ 60 min → Delivery On Track
- ETA > 60 min → Delivery Delay Risk

---

## Deployment

### Vercel (recommended for frontend)

1. Push to GitHub.
2. Import to Vercel.
3. Add `DATABASE_URL` environment variable (use [Neon](https://neon.tech) or [Supabase](https://supabase.com) for free PostgreSQL).
4. The build command is `npm run build` and the framework is Next.js.

### Python Backend (Render / Fly.io / Railway)

```bash
pip install -r backend/requirements.txt
uvicorn backend.app:app --host 0.0.0.0 --port 8000
```

---

## Project Structure

```
.
├── data/
│   └── Food_Delivery_Times_Cleaned.csv   # Real Kaggle dataset (1,000 rows)
├── model/
│   ├── model.pkl                          # Trained scikit-learn Pipeline
│   └── metrics.json                       # Benchmark results (read by About page)
├── plots/                                 # Diagnostic plots (generated by training)
│   ├── actual_vs_predicted.png
│   ├── residuals.png
│   └── residual_distribution.png
├── scripts/
│   ├── train_model.py                     # Training script (uses real dataset)
│   └── verify_parity.py                   # Parity check: JSON artifact vs model.pkl
├── backend/                               # FastAPI reference implementation
│   ├── app.py  prediction.py  fee_calculator.py  database.py  validation.py
│   └── requirements.txt
├── src/
│   ├── app/                               # Next.js App Router pages + API routes
│   ├── components/                        # AppShell, charts, form, result panel, UI kit
│   ├── db/                                # Drizzle schema (predictions table)
│   ├── lib/
│   │   ├── config.ts                      # SLA threshold, fee config, categorical domains
│   │   ├── validation.ts                  # Shared input validation
│   │   └── ml/
│   │       ├── predict.ts                 # TypeScript ML inference engine
│   │       ├── fee.ts                     # Rule-based fee calculator
│   │       └── model-artifact.json        # JSON export of trained pipeline
│   └── types/
│       └── modules.d.ts                   # Type declarations for packages without bundled types
├── .env.example
├── package.json
├── requirements.txt
├── model_comparison.csv
├── PROJECT_REPORT.txt
└── README.md
```

---

## Verifying the Model

```bash
# Quick end-to-end check
python -c "
import joblib, pandas as pd
m = joblib.load('model/model.pkl')
row = pd.DataFrame([{'Distance_km':8.0,'Weather':'Clear','Traffic_Level':'High',
    'Time_of_Day':'Evening','Vehicle_Type':'Bike','Preparation_Time_min':15,'Courier_Experience_yrs':3.0}])
print(f'Predicted ETA: {m.predict(row)[0]:.1f} min')
"
# → Predicted ETA: ~54 min (high-traffic adds ~6 min over medium)
```

---

## Known Limitations

- Dataset is 1,000 rows — a small sample. Predictions near the boundary of the training distribution carry higher uncertainty.
- Linear Regression assumes linearity; non-linear interactions (e.g. distance × extreme weather) are not captured.
- The model is static — it does not learn from new predictions. Retrain by running `python scripts/train_model.py`.
- Fees are illustrative business rules, not ML predictions.
- SLA threshold (60 min) is a demo default.
## 🚀 Live App

[Click Here to Open My App](https://foodeta.vercel.app/)
