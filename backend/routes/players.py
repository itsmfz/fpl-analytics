from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional

from data.db import get_db, Player, PlayerGameweek

router = APIRouter()

POSITION_LABELS = {"GKP": 1, "DEF": 2, "MID": 3, "FWD": 4}


@router.get("/players")
def get_players(
    position: Optional[str] = Query(None, description="GKP|DEF|MID|FWD"),
    min_minutes: Optional[int] = Query(None),
    db: Session = Depends(get_db),
):
    q = db.query(Player)
    if position and position in POSITION_LABELS:
        q = q.filter(Player.position == POSITION_LABELS[position])
    if min_minutes is not None:
        q = q.filter(Player.minutes >= min_minutes)
    players = q.all()
    return [
        {
            "id": p.id,
            "code": p.code,
            "photo_url": (
                f"https://resources.premierleague.com/premierleague/photos/players/250x250/p{p.photo.replace('.jpg', '')}.png"
                if p.photo else None
            ),
            "web_name": p.web_name,
            "team": p.team,
            "team_name": p.team_name,
            "position": p.position,
            "now_cost": p.now_cost,
            "price": round(p.now_cost / 10, 1),
            "selected_by_percent": p.selected_by_percent,
            "total_points": p.total_points,
            "minutes": p.minutes,
            "goals_scored": p.goals_scored,
            "assists": p.assists,
            "clean_sheets": p.clean_sheets,
            "bonus": p.bonus,
            "form": p.form,
            "ict_index": p.ict_index,
            "ep_next": p.ep_next,
        }
        for p in players
    ]


@router.get("/players/{player_id}/history")
def get_player_history(player_id: int, db: Session = Depends(get_db)):
    gws = (
        db.query(PlayerGameweek)
        .filter(PlayerGameweek.player_id == player_id)
        .order_by(PlayerGameweek.round)
        .all()
    )
    return [
        {
            "round": g.round,
            "total_points": g.total_points,
            "minutes": g.minutes,
            "goals_scored": g.goals_scored,
            "assists": g.assists,
            "clean_sheets": g.clean_sheets,
            "bonus": g.bonus,
            "bps": g.bps,
            "expected_goals": g.expected_goals,
            "expected_assists": g.expected_assists,
            "was_home": g.was_home,
            "opponent_team": g.opponent_team,
            "value": g.value,
            "price": round(g.value / 10, 1) if g.value else None,
        }
        for g in gws
    ]
