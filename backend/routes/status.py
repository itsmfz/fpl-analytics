import os
from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from data.db import get_db, Player, PlayerGameweek

router = APIRouter()

_DB_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "fpl.db")


@router.get("/status")
def get_status(db: Session = Depends(get_db)):
    total_players = db.query(Player).count()
    total_gameweeks = db.query(PlayerGameweek).count()

    if os.path.exists(_DB_PATH):
        mtime = os.path.getmtime(_DB_PATH)
        last_scrape = datetime.fromtimestamp(mtime, tz=timezone.utc)
    else:
        last_scrape = None

    now = datetime.now(timezone.utc)

    if last_scrape:
        age_hours = (now - last_scrape).total_seconds() / 3600
        if age_hours < 24:
            staleness = "fresh"
        elif age_hours < 168:
            staleness = "stale"
        else:
            staleness = "very_stale"
    else:
        staleness = "very_stale"

    year = now.year
    season_start = year if now.month >= 8 else year - 1
    current_season = f"{season_start}/{str(season_start + 1)[2:]}"

    return {
        "last_scrape_time": last_scrape.isoformat() if last_scrape else None,
        "total_players": total_players,
        "total_gameweeks": total_gameweeks,
        "current_season": current_season,
        "data_staleness": staleness,
    }
