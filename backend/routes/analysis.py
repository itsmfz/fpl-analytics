import os

import anthropic
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from data.db import get_db, Player, PlayerGameweek

router = APIRouter()

_POSITION_LABEL = {1: "GKP", 2: "DEF", 3: "MID", 4: "FWD"}

_SYSTEM_PROMPT = (
    "You are an expert FPL analyst. Given a player's stats and upcoming fixtures, "
    "provide a concise 3-4 sentence analysis covering: current form, fixture outlook, "
    "and whether they're a buy/hold/sell. Be specific with numbers."
)


def _build_client() -> anthropic.Anthropic:
    return anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))


@router.get("/analysis/{player_id}")
def get_player_analysis(player_id: int, db: Session = Depends(get_db)):
    player = db.get(Player, player_id)
    if not player:
        return {"error": "Player not found"}

    gws = (
        db.query(PlayerGameweek)
        .filter(PlayerGameweek.player_id == player_id)
        .order_by(PlayerGameweek.round.desc())
        .limit(5)
        .all()
    )

    recent_pts = [g.total_points for g in gws]
    avg_recent = round(sum(recent_pts) / len(recent_pts), 2) if recent_pts else 0
    recent_gw_summary = ", ".join(
        f"GW{g.round}: {g.total_points}pts ({g.goals_scored}g {g.assists}a)"
        for g in reversed(gws)
    )

    predicted_pts = None
    try:
        from models.predict import get_predictions
        for p in get_predictions():
            if p["player_id"] == player_id:
                predicted_pts = p["predicted_pts"]
                break
    except Exception:
        pass

    context = (
        f"Player: {player.web_name}\n"
        f"Position: {_POSITION_LABEL.get(player.position, 'Unknown')}\n"
        f"Team: {player.team_name}\n"
        f"Price: £{round(player.now_cost / 10, 1)}m\n"
        f"Form (last 5 avg): {avg_recent} pts/GW\n"
        f"Season total points: {player.total_points}\n"
        f"Total minutes: {player.minutes}\n"
        f"Goals: {player.goals_scored}, Assists: {player.assists}\n"
        f"ICT Index: {player.ict_index}\n"
        f"Selected by: {player.selected_by_percent}%\n"
        f"Recent GW history: {recent_gw_summary}\n"
        f"XGBoost predicted next GW: {predicted_pts if predicted_pts is not None else 'N/A'}\n"
    )

    try:
        client = _build_client()
        msg = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=512,
            system=_SYSTEM_PROMPT,
            messages=[{"role": "user", "content": context}],
        )
        analysis_text = msg.content[0].text
    except Exception as exc:
        analysis_text = f"Analysis unavailable: {exc}"

    return {
        "player_id": player_id,
        "web_name":  player.web_name,
        "analysis":  analysis_text,
        "stats": {
            "total_points":         player.total_points,
            "form":                 player.form,
            "avg_last_5_gw_points": avg_recent,
            "ict_index":            player.ict_index,
            "predicted_pts":        predicted_pts,
            "price":                round(player.now_cost / 10, 1),
        },
    }
