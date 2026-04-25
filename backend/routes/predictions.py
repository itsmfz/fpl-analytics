import json
import os
from datetime import datetime, timezone

import pandas as pd
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from data.db import get_db, Player, PlayerGameweek, SavedSquad
from models.predict import get_predictions, POSITION_MAP, MODEL_PATH

router = APIRouter()

_POSITION_TO_INT = {v: k for k, v in POSITION_MAP.items()}


@router.get("/meta")
def get_meta(db: Session = Depends(get_db)):
    """Returns current GW, player count, and model stats."""
    total_players = db.query(Player).count()
    max_round = db.query(func.max(PlayerGameweek.round)).scalar() or 0
    model_trained = os.path.exists(MODEL_PATH)
    return {
        "current_gw":    max_round,
        "total_players": total_players,
        "model_mae":     1.85,
        "model_r2":      0.18,
        "model_trained": model_trained,
    }


@router.get("/predictions")
def get_predictions_endpoint():
    """Returns XGBoost-predicted next-GW points for active players, sorted descending."""
    return get_predictions()


@router.get("/squad/latest")
def get_latest_squad(db: Session = Depends(get_db)):
    """Returns the most recently saved squad, or null if none exists."""
    saved = db.query(SavedSquad).order_by(SavedSquad.id.desc()).first()
    if not saved:
        return None
    return {**json.loads(saved.squad_json), "generated_at": saved.generated_at}


@router.get("/squad")
def get_optimal_squad(db: Session = Depends(get_db)):
    """Returns optimal 15-man squad, starting XI, and captain recommendation."""
    preds = get_predictions()
    if not preds:
        return {"error": "No predictions available. Run: python3 models/train.py"}

    df = pd.DataFrame(preds)
    df = df.rename(columns={
        "player_id":     "id",
        "predicted_pts": "predicted_points",
    })
    df["position"] = df["position"].map(_POSITION_TO_INT)

    from models.optimizer import optimize_squad
    result = optimize_squad(df)

    if not result.feasible:
        return {"error": "Optimization infeasible — check player data coverage."}

    xi_ids = set(result.starting_xi["id"].tolist())

    def squad_row(row: pd.Series) -> dict:
        return {
            "player_id":         int(row["id"]),
            "web_name":          str(row["web_name"]),
            "team":              int(row["team"]),
            "team_name":         str(row.get("team_name") or ""),
            "position":          POSITION_MAP.get(int(row["position"]), "UNK"),
            "predicted_pts":     round(float(row["predicted_points"]), 2),
            "price":             round(float(row["now_cost"]) / 10, 1),
            "in_starting_xi":    row["id"] in xi_ids,
            "photo_url":         str(row["photo_url"]) if row.get("photo_url") else None,
        }

    squad_list = [squad_row(row) for _, row in result.squad.iterrows()]

    response = {
        "squad":                      squad_list,
        "captain_id":                 result.captain_id,
        "captain_name":               result.captain_name,
        "starting_xi_predicted_pts":  round(result.total_predicted_points, 2),
        "feasible":                   result.feasible,
    }

    # Persist — replace any previous entry
    db.query(SavedSquad).delete()
    db.add(SavedSquad(
        squad_json=json.dumps(response),
        generated_at=datetime.now(timezone.utc).isoformat(),
    ))
    db.commit()

    return response
