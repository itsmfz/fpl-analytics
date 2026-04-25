"""
Inference layer — load trained model, compute features for active players, return predictions.
"""

import os
import sys

import joblib
import pandas as pd

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from data.db import SessionLocal, Player, PlayerGameweek

MODEL_PATH = os.path.join(os.path.dirname(__file__), "xgb_model.pkl")

FEATURE_COLS = [
    "rolling_pts_3gw", "rolling_pts_5gw",
    "rolling_minutes_3gw", "rolling_goals_3gw", "rolling_assists_3gw",
    "was_home", "value", "form", "opponent_strength",
    "clean_sheets_rolling_3gw", "bonus_rolling_3gw",
    "pos_GKP", "pos_DEF", "pos_MID", "pos_FWD",
]

POSITION_MAP = {1: "GKP", 2: "DEF", 3: "MID", 4: "FWD"}


def load_model():
    if not os.path.exists(MODEL_PATH):
        return None
    return joblib.load(MODEL_PATH)


def _rolling_shifted(series: pd.Series, window: int) -> pd.Series:
    return series.shift(1).rolling(window, min_periods=1).mean()


def get_predictions() -> list[dict]:
    """
    Returns predicted next-GW points for active players (rolling_minutes_3gw > 0).
    Falls back to ep_next if model not trained yet.
    """
    model = load_model()

    db = SessionLocal()
    players = pd.read_sql(db.query(Player).statement, db.bind)
    gws = pd.read_sql(db.query(PlayerGameweek).statement, db.bind)
    db.close()

    if gws.empty:
        return []

    gws = gws.sort_values(["player_id", "round"]).copy()
    gws["was_home"] = gws["was_home"].astype(int)

    opp_strength = gws.groupby("opponent_team")["total_points"].mean().to_dict()
    global_avg = float(gws["total_points"].mean())

    rolling_specs = [
        ("total_points",  "rolling_pts_3gw",          3),
        ("total_points",  "rolling_pts_5gw",          5),
        ("minutes",       "rolling_minutes_3gw",       3),
        ("goals_scored",  "rolling_goals_3gw",         3),
        ("assists",       "rolling_assists_3gw",       3),
        ("clean_sheets",  "clean_sheets_rolling_3gw",  3),
        ("bonus",         "bonus_rolling_3gw",         3),
    ]
    for src_col, alias, window in rolling_specs:
        gws[alias] = gws.groupby("player_id")[src_col].transform(
            lambda x, w=window: _rolling_shifted(x, w)
        )

    gws["opponent_strength"] = gws["opponent_team"].map(opp_strength).fillna(global_avg)

    latest = gws.groupby("player_id").last().reset_index()

    player_meta = players[["id", "web_name", "team", "team_name", "position", "form", "now_cost", "ep_next", "code", "photo"]].copy()
    player_meta = player_meta.rename(columns={"id": "player_id"})
    df = latest.merge(player_meta, on="player_id", how="inner")

    df["form"] = df["form"].fillna(0).astype(float)
    for pos_id, pos_name in POSITION_MAP.items():
        df[f"pos_{pos_name}"] = (df["position"] == pos_id).astype(int)

    active = df[df["rolling_minutes_3gw"] > 0].copy()

    if model is None:
        ep_map = players.set_index("id")["ep_next"].to_dict()
        active["predicted_pts"] = active["player_id"].map(ep_map).fillna(0)
    else:
        X = active[FEATURE_COLS].fillna(0)
        active["predicted_pts"] = model.predict(X)

    active = active.sort_values("predicted_pts", ascending=False)

    result = []
    for _, row in active.iterrows():
        code = row.get("code")
        code_int = int(code) if code and not pd.isna(code) else None
        photo = row.get("photo")
        photo_str = str(photo) if photo and not pd.isna(photo) else None
        photo_num = photo_str.replace(".jpg", "") if photo_str else None
        result.append({
            "player_id":     int(row["player_id"]),
            "web_name":      str(row["web_name"]),
            "team":          int(row["team"]),
            "team_name":     str(row.get("team_name") or ""),
            "position":      POSITION_MAP.get(int(row["position"]), "UNK"),
            "predicted_pts": round(float(row["predicted_pts"]), 2),
            "current_price": round(float(row["now_cost"]) / 10, 1),
            "now_cost":      int(row["now_cost"]),
            "form":          float(row["form"]),
            "code":          code_int,
            "photo_url":     (
                f"https://resources.premierleague.com/premierleague/photos/players/250x250/p{photo_num}.png"
                if photo_num else None
            ),
        })
    return result
