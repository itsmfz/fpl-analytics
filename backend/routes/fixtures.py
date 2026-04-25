"""
Fixtures endpoint — fetches upcoming fixtures from FPL API and enriches with team names.
"""

from collections import defaultdict

import httpx
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from data.db import get_db, Player

router = APIRouter()

FPL_FIXTURES_URL = "https://fantasy.premierleague.com/api/fixtures/"


def _team_name_map(db: Session) -> dict[int, str]:
    rows = db.query(Player.team, Player.team_name).distinct().all()
    return {r.team: r.team_name for r in rows}


@router.get("/fixtures")
async def get_fixtures(db: Session = Depends(get_db)):
    team_map = _team_name_map(db)

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(FPL_FIXTURES_URL)
            resp.raise_for_status()
            raw = resp.json()
    except httpx.HTTPError as exc:
        return {"gameweeks": [], "ticker": [], "error": str(exc)}

    # Only upcoming fixtures with an assigned gameweek
    upcoming = [
        f for f in raw
        if not f.get("finished", True) and f.get("event") is not None
    ]

    if not upcoming:
        return {"gameweeks": [], "ticker": []}

    gw_nums = sorted({f["event"] for f in upcoming})
    next5_gws = set(gw_nums[:5])
    next5 = [f for f in upcoming if f["event"] in next5_gws]

    # Group by GW
    by_gw: dict[int, list] = defaultdict(list)
    for f in next5:
        by_gw[f["event"]].append({
            "id":              f["id"],
            "home_team":       team_map.get(f["team_h"], f"Team {f['team_h']}"),
            "away_team":       team_map.get(f["team_a"], f"Team {f['team_a']}"),
            "kickoff_time":    f.get("kickoff_time"),
            "home_difficulty": f.get("team_h_difficulty", 3),
            "away_difficulty": f.get("team_a_difficulty", 3),
        })

    gameweeks = [
        {
            "gw": gw,
            "fixtures": sorted(
                by_gw[gw],
                key=lambda x: x["kickoff_time"] or "",
            ),
        }
        for gw in sorted(by_gw)
    ]

    # FDR ticker: average difficulty per team across next 5 GWs
    team_fdrs: dict[str, list[int]] = defaultdict(list)
    for f in next5:
        h = team_map.get(f["team_h"], f"Team {f['team_h']}")
        a = team_map.get(f["team_a"], f"Team {f['team_a']}")
        team_fdrs[h].append(f.get("team_h_difficulty", 3))
        team_fdrs[a].append(f.get("team_a_difficulty", 3))

    ticker = sorted(
        [
            {
                "team":          team,
                "avg_fdr":       round(sum(fdrs) / len(fdrs), 2),
                "fixture_count": len(fdrs),
            }
            for team, fdrs in team_fdrs.items()
        ],
        key=lambda x: x["avg_fdr"],
    )

    return {"gameweeks": gameweeks, "ticker": ticker}
