# Deployment Guide — FoodTrack on Vercel + Neon PostgreSQL

## Overview

| Layer | Service |
|---|---|
| Frontend + API routes | Vercel (Next.js) |
| Database | Neon PostgreSQL (serverless) |
| ML model artifact | Bundled in repo (`src/lib/ml/model-artifact.json`) |

---

## 1. Prerequisites

- Node.js 20+
- npm 10+
- Python 3.10+ (for local model retraining only)
- A [Neon](https://neon.tech) account with a database already created
- A [Vercel](https://vercel.com) account

---

## 2. Local Development Setup

### Clone and install

```bash
git clone <your-repo-url>
cd <repo>
npm install
```

### Configure environment

```bash
cp .env.example .env
# Edit .env and set DATABASE_URL to your Neon pooled connection string
```

`.env` (never commit this):
```
DATABASE_URL=postgresql://neondb_owner:<password>@<pooler-host>/neondb?sslmode=require&channel_binding=require
```

### Run database migrations

```bash
# This applies all pending migrations in /drizzle to your Neon database
npx drizzle-kit migrate
```

### Start development server

```bash
npm run dev
# → http://localhost:3000
```

---

## 3. Database Migrations

Migrations live in `drizzle/`. They are safe to re-run — Drizzle tracks which ones have been applied.

| File | Description |
|---|---|
| `0000_square_professor_monster.sql` | Create `predictions` table |
| `0001_slow_morgan_stark.sql` | Add performance indexes |

### Run migrations

```bash
npx drizzle-kit migrate
```

### Inspect the live schema (optional)

```bash
npx drizzle-kit studio
# Opens a browser-based schema inspector at http://local.drizzle.studio
```

### Never run these in production

```bash
# DO NOT run these — they will drop data
npx drizzle-kit push   # skips migration history, use migrate instead
npx drizzle-kit drop   # destructive
```

---

## 4. GitHub Repository Setup

```bash
git init
git add .
git commit -m "Initial commit — FoodTrack with Neon integration"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

**Important:** Verify `.env` is NOT tracked before pushing:

```bash
git status    # .env must not appear
git ls-files  # .env must not appear in this list
```

---

## 5. Vercel Deployment

### Step 1 — Import the project

1. Go to [vercel.com/new](https://vercel.com/new)
2. Click **Import Git Repository**
3. Select your GitHub repo
4. Framework: **Next.js** (auto-detected)
5. Build command: `npm run build` (default)
6. Output directory: `.next` (default)

### Step 2 — Set environment variables

In Vercel: **Project → Settings → Environment Variables**

| Name | Value | Environments |
|---|---|---|
| `DATABASE_URL` | Your Neon **pooled** connection string | Production, Preview, Development |

The pooled connection string from Neon looks like:
```
postgresql://neondb_owner:<pass>@ep-xxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
```

> **Never** paste the connection string in source code, `next.config.ts`, or any file that gets committed.

### Step 3 — Run migrations before first deploy

Migrations are run from your local machine against the live Neon database:

```bash
DATABASE_URL="your-neon-pooled-url" npx drizzle-kit migrate
```

Or just ensure `.env` is set and run:

```bash
npx drizzle-kit migrate
```

### Step 4 — Deploy

Click **Deploy** in Vercel, or push to `main`:

```bash
git push origin main
# Vercel automatically deploys on push
```

---

## 6. Post-Deployment Testing

After deployment, test these URLs (replace with your Vercel domain):

```bash
# Health check
curl https://your-app.vercel.app/api/health
# Expected: {"ok":true,"db":"connected"}

# Make a prediction
curl -X POST https://your-app.vercel.app/api/predict \
  -H "Content-Type: application/json" \
  -d '{"distanceKm":8,"weather":"Clear","trafficLevel":"Medium","timeOfDay":"Evening","vehicleType":"Bike","preparationTimeMin":15,"courierExperienceYrs":3}'
# Expected: 200 with predictedEtaMin, slaStatus, fee, predictionId

# Fetch history
curl https://your-app.vercel.app/api/predictions?limit=5
# Expected: 200 with items array

# Analytics
curl https://your-app.vercel.app/api/analytics
# Expected: 200 with hasData:true after first prediction
```

---

## 7. Neon Database Notes

- **Branching:** Neon supports database branches (like git branches). Use a branch for staging/preview deployments.
- **Connection limits:** The free tier allows ~10 concurrent connections. The app uses `max: 1` in production mode to avoid exhausting this.
- **Pooler:** Always use the **pooled** connection string (`-pooler.` in the hostname) for the application. The direct (non-pooled) URL is only needed for tooling like `drizzle-kit` if the pooler causes issues.
- **SSL:** Neon requires SSL. The connection string includes `sslmode=require` and the app sets `ssl: { rejectUnauthorized: false }` to handle Neon's certificate.

---

## 8. ML Model

The ML model runs entirely in Next.js — no Python server needed in production.

- `src/lib/ml/model-artifact.json` — the trained pipeline exported as JSON
- `src/lib/ml/predict.ts` — TypeScript inference engine
- Parity with `model/model.pkl` verified to max|diff| < 1.42e-14

To retrain with new data:

```bash
python scripts/train_model.py    # regenerates model artifacts
python scripts/verify_parity.py  # verifies JSON ↔ pkl parity
# Then commit the updated model-artifact.json
```

---

## 9. Environment Variable Reference

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes (for history/analytics) | Neon pooled PostgreSQL connection string |

The ML prediction works **without** a database. Only history storage, analytics, and dashboard KPI cards require `DATABASE_URL`.
