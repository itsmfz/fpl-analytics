"""
Training pipeline — builds features, trains XGBoost, saves model + feature importance.
Usage: python3 models/train.py  (run from backend/ directory)
"""

import json
import os
import sys

import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import mean_absolute_error, r2_score
from xgboost import XGBRegressor

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from data.db import SessionLocal, Player, PlayerGameweek

MODEL_PATH = os.path.join(os.path.dirname(__file__), "xgb_model.pkl")
FEATURE_IMPORTANCE_PATH = os.path.join(os.path.dirname(__file__), "feature_importance.json")
RAW_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data", "raw"
)

FEATURE_COLS = [
    "rolling_pts_3gw", "rolling_pts_5gw",
    "rolling_minutes_3gw", "rolling_goals_3gw", "rolling_assists_3gw",
    "was_home", "value", "form", "opponent_strength",
    "clean_sheets_rolling_3gw", "bonus_rolling_3gw",
    "pos_GKP", "pos_DEF", "pos_MID", "pos_FWD",
]

POSITION_MAP = {1: "GKP", 2: "DEF", 3: "MID", 4: "FWD"}


def load_data() -> tuple[pd.DataFrame, pd.DataFrame]:
    db = SessionLocal()
    players = pd.read_sql(db.query(Player).statement, db.bind)
    gws = pd.read_sql(db.query(PlayerGameweek).statement, db.bind)
    db.close()
    return players, gws


def build_opponent_strength(gws_df: pd.DataFrame) -> dict[int, float]:
    """Higher = weaker defense = easier fixture for attackers."""
    avg_pts = gws_df.groupby("opponent_team")["total_points"].mean()
    return {int(k): float(v) for k, v in avg_pts.items()}


def _rolling_shifted(series: pd.Series, window: int) -> pd.Series:
    return series.shift(1).rolling(window, min_periods=1).mean()


def engineer_features(players: pd.DataFrame, gws: pd.DataFrame) -> pd.DataFrame:
    opp_strength = build_opponent_strength(gws)
    global_avg = float(gws["total_points"].mean())

    gws = gws.sort_values(["player_id", "round"]).copy()
    gws["was_home"] = gws["was_home"].astype(int)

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

    # Target: points in next GW
    gws["next_gw_points"] = gws.groupby("player_id")["total_points"].shift(-1)

    player_meta = players[["id", "form", "position"]].rename(columns={"id": "player_id"})
    df = gws.merge(player_meta, on="player_id", how="left")

    df["form"] = df["form"].fillna(0).astype(float)
    for pos_id, pos_name in POSITION_MAP.items():
        df[f"pos_{pos_name}"] = (df["position"] == pos_id).astype(int)

    return df.dropna(subset=["rolling_pts_3gw", "next_gw_points"])


def main():
    print("Loading data from DB...")
    players, gws = load_data()
    print(f"  Players: {len(players)},  GW records: {len(gws)}")

    print("Engineering features...")
    df = engineer_features(players, gws)
    print(f"  Feature matrix: {df.shape}")

    train = df[df["round"] <= 30]
    test  = df[df["round"] > 30]
    print(f"  Train rows: {len(train)},  Test rows: {len(test)}")

    if len(test) == 0:
        print("  No test rows (all rounds <= 30). Using last 10% of training data as test.")
        split = int(len(train) * 0.9)
        test  = train.iloc[split:]
        train = train.iloc[:split]

    X_train = train[FEATURE_COLS].fillna(0)
    y_train = train["next_gw_points"]
    X_test  = test[FEATURE_COLS].fillna(0)
    y_test  = test["next_gw_points"]

    print("Training XGBoost...")
    model = XGBRegressor(
        n_estimators=400,
        max_depth=5,
        learning_rate=0.05,
        subsample=0.8,
        colsample_bytree=0.8,
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train, y_train, eval_set=[(X_test, y_test)], verbose=False)

    y_pred = model.predict(X_test)
    mae = mean_absolute_error(y_test, y_pred)
    r2  = r2_score(y_test, y_pred)
    print(f"  MAE : {mae:.4f}")
    print(f"  R²  : {r2:.4f}")

    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    joblib.dump(model, MODEL_PATH)
    print(f"  Model saved → {MODEL_PATH}")

    importance = dict(zip(FEATURE_COLS, model.feature_importances_.tolist()))
    importance = dict(sorted(importance.items(), key=lambda kv: kv[1], reverse=True))
    with open(FEATURE_IMPORTANCE_PATH, "w") as fh:
        json.dump(importance, fh, indent=2)
    print(f"  Feature importance saved → {FEATURE_IMPORTANCE_PATH}")

    os.makedirs(RAW_DIR, exist_ok=True)
    df.to_parquet(os.path.join(RAW_DIR, "feature_matrix.parquet"), index=False)
    print("Done.")


if __name__ == "__main__":
    main()
