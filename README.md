# FPL Analytics

Full-stack Fantasy Premier League analytics dashboard — XGBoost predictions, PuLP squad optimisation, live fixtures, and AI-powered player insights.

## Screenshots

> _Add screenshots here_

## Tech Stack

| Layer | Tech |
|---|---|
| Language | Python 3.12+, TypeScript |
| Backend | FastAPI, SQLAlchemy 2, SQLite |
| ML | XGBoost, scikit-learn, pandas, PuLP |
| Frontend | React 19, Vite, Tailwind CSS v4, Recharts |
| HTTP | httpx (async FPL API calls) |
| AI | Anthropic API (player analysis) |

## Features

- **XGBoost predictions** — trained on 12k+ GW records with rolling features (form, minutes, goals, clean sheets)
- **Squad optimizer** — PuLP linear programming: optimal 15-man squad under £100m with formation + team constraints
- **Live fixtures** — next 5 GWs from FPL API with fixture difficulty ratings and team ticker
- **Player explorer** — search, filter by position, sort by predicted pts / form / price / value
- **AI analysis** — per-player buy/hold/sell analysis via Anthropic API
- **Dark dashboard** — stat cards, position bar chart, top picks row

## Setup

### 1. Clone

```bash
git clone <repo-url>
cd fpl-tool
```

### 2. Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # then add your ANTHROPIC_API_KEY
```

Install OpenMP (required by XGBoost on macOS):

```bash
brew install libomp
```

### 3. Scrape FPL data

```bash
cd backend
python data/fpl_scraper.py           # incremental
python data/fpl_scraper.py --refresh # wipe and re-fetch
```

Fetches all players + per-GW history from the FPL API into `fpl.db`.

### 4. Train the model

```bash
cd backend
python models/train.py
# Prints MAE and R², saves xgb_model.pkl and feature_importance.json
```

### 5. Run backend

```bash
cd backend
uvicorn main:app --reload --port 8000
# API: http://localhost:8000
# Docs: http://localhost:8000/docs
```

### 6. Run frontend

```bash
cd frontend
npm install
npm run dev
# App: http://localhost:5173
```

## API Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/api/players` | All players. Filter: `?position=GKP\|DEF\|MID\|FWD`, `?min_minutes=N` |
| GET | `/api/players/{id}/history` | GW-by-GW history for a player |
| GET | `/api/predictions` | XGBoost predicted points, sorted descending |
| GET | `/api/squad` | Optimal 15-man squad with starting XI and captain |
| GET | `/api/fixtures` | Next 5 GWs with FDR ratings and team ticker |
| GET | `/api/analysis/{id}` | AI-generated player analysis |
| GET | `/api/meta` | Current GW, player count, model stats |
| GET | `/health` | Health check |

## Project Structure

```
fpl-tool/
├── backend/
│   ├── main.py                  # FastAPI app, CORS, router registration
│   ├── requirements.txt
│   ├── .env.example
│   ├── data/
│   │   ├── db.py                # SQLAlchemy models (players, player_gameweeks)
│   │   └── fpl_scraper.py       # Async FPL API ingestion
│   ├── models/
│   │   ├── train.py             # Feature engineering + XGBoost training
│   │   ├── predict.py           # Model inference for active players
│   │   └── optimizer.py         # PuLP squad optimizer
│   └── routes/
│       ├── players.py
│       ├── predictions.py       # Also: /squad, /meta
│       ├── fixtures.py
│       └── analysis.py
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── types.ts
│   │   ├── hooks/useApi.ts
│   │   ├── components/
│   │   │   ├── Layout.tsx
│   │   │   ├── StatCard.tsx
│   │   │   ├── PlayerCard.tsx
│   │   │   ├── PlayerTable.tsx
│   │   │   ├── PlayerModal.tsx
│   │   │   ├── PitchView.tsx
│   │   │   ├── AnalysisCard.tsx
│   │   │   └── LoadingSkeleton.tsx
│   │   └── pages/
│   │       ├── Dashboard.tsx
│   │       ├── Players.tsx
│   │       ├── Fixtures.tsx
│   │       ├── Squad.tsx
│   │       └── Analysis.tsx
│   └── package.json
└── data/
    └── raw/                     # Generated: feature_matrix.parquet
```

## License

MIT
