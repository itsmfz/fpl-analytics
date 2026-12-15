<p align="center">
  <img src="docs/assets/banner.svg" alt="FPL Analytics — Player projections · FastAPI · XGBoost · React · PuLP" width="100%">
</p>

<p align="center"><strong>Compare projected points, inspect upcoming fixtures and build a 15-player squad within budget.</strong></p>

<p align="center">
  <a href="#features">Features</a> &nbsp;·&nbsp; <a href="#quick-start">Quick start</a> &nbsp;·&nbsp; <a href="#how-it-works">How it works</a> &nbsp;·&nbsp; <a href="#api-endpoints">API endpoints</a> &nbsp;·&nbsp; <a href="#tech-stack">Tech stack</a>
</p>

---

## Features

| Question | Where to look |
| --- | --- |
| Who looks promising next week? | Sort the [player table](frontend/src/components/PlayerTable.tsx) by projected points, form, cost or value. |
| Which teams have a good run? | Check the [fixture grid](frontend/src/pages/Fixtures.tsx) for difficulty over the next five gameweeks. |
| Can I afford that squad? | Use the [optimizer](backend/models/optimizer.py) to select 15 players under £100m with team and position limits. |
| Why pick this player? | Open the optional [analysis view](frontend/src/pages/Analysis.tsx) for an Anthropic-generated assessment. |

## Quick start

Use Python 3.12+, Node.js and npm. On macOS, XGBoost may also need OpenMP (`brew install libomp`).

**1. Prepare the backend** in a terminal.

```sh
git clone https://github.com/itsmfz/fpl-analytics.git
cd fpl-analytics/backend
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

On Windows PowerShell, activate the environment with `.\.venv\Scripts\Activate.ps1` instead of the `source` command. For player analysis, copy [the environment template](backend/.env.example) to `backend/.env` and set `ANTHROPIC_API_KEY` locally.

**2. Collect data, fit the model and start the API** from the same backend directory.

```sh
python data/fpl_scraper.py
python models/train.py
uvicorn main:app --reload --port 8000
```

**3. Launch the dashboard** in a second terminal from the repository root.

```sh
cd frontend
npm install
npm run dev
```

Open [the dashboard](http://localhost:5173) or inspect the [interactive API docs](http://localhost:8000/docs).

## How it works

The [collector](backend/data/fpl_scraper.py) stores gameweek history in SQLite. The [training pipeline](backend/models/train.py) constructs rolling statistics and fits XGBoost. The [prediction service](backend/models/predict.py) uses the fitted model when available and falls back to FPL’s own estimate otherwise. PuLP turns those estimates into a constrained squad selection.

> **Evaluation note** · Opponent averages currently include the full dataset and current form is joined to historical rows. Treat the reported metrics as exploratory until those inputs are calculated using only information available at each forecast date.

## Tech Stack

| Layer | Tech |
|---|---|
| Language | Python 3.12+, TypeScript |
| Backend | FastAPI, SQLAlchemy 2, SQLite |
| ML | XGBoost, scikit-learn, pandas, PuLP |
| Frontend | React 19, Vite, Tailwind CSS v4, Recharts |
| HTTP | httpx (async FPL API calls) |
| AI | Anthropic API (player analysis) |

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

## License

MIT
