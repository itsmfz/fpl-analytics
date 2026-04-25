"""
FPL data ingestion — pulls bootstrap-static and per-player GW history.
Usage:
    python fpl_scraper.py           # incremental (skip existing)
    python fpl_scraper.py --refresh # wipe and re-fetch everything
"""

import asyncio
import argparse
import os
import sys

import httpx
from dotenv import load_dotenv
from sqlalchemy.orm import Session

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from data.db import Player, PlayerGameweek, SessionLocal, engine, init_db, Base

load_dotenv()

FPL_API_BASE = os.getenv("FPL_API_BASE", "https://fantasy.premierleague.com/api")
MAX_CONCURRENT = int(os.getenv("MAX_CONCURRENT_REQUESTS", "3"))
REQUEST_DELAY = float(os.getenv("REQUEST_DELAY", "0.5"))

POSITION_MAP = {1: "GKP", 2: "DEF", 3: "MID", 4: "FWD"}

PLAYER_FIELDS = [
    "id", "code", "photo", "web_name", "team", "element_type", "now_cost",
    "selected_by_percent", "total_points", "minutes", "goals_scored",
    "assists", "clean_sheets", "bonus", "bps", "influence", "creativity",
    "threat", "ict_index", "form", "value_form", "value_season",
    "ep_next", "ep_this",
]


def _safe_float(val):
    try:
        return float(val)
    except (TypeError, ValueError):
        return None


async def fetch_bootstrap(client: httpx.AsyncClient) -> dict:
    print("Fetching bootstrap-static...")
    r = await client.get(f"{FPL_API_BASE}/bootstrap-static/")
    r.raise_for_status()
    return r.json()


async def fetch_player_summary(client: httpx.AsyncClient, player_id: int) -> list[dict]:
    r = await client.get(f"{FPL_API_BASE}/element-summary/{player_id}/")
    r.raise_for_status()
    return r.json().get("history", [])


def upsert_players(db: Session, elements: list[dict], teams: dict[int, str]) -> list[int]:
    """Insert/update players, return IDs of those with total_points > 20."""
    qualifying_ids = []
    for el in elements:
        if el.get("total_points", 0) <= 20:
            continue
        qualifying_ids.append(el["id"])

        existing = db.get(Player, el["id"])
        data = dict(
            id=el["id"],
            code=el.get("code"),
            photo=el.get("photo"),
            web_name=el["web_name"],
            team=el["team"],
            team_name=teams.get(el["team"], ""),
            position=el["element_type"],
            now_cost=el["now_cost"],
            selected_by_percent=_safe_float(el.get("selected_by_percent")),
            total_points=el["total_points"],
            minutes=el["minutes"],
            goals_scored=el["goals_scored"],
            assists=el["assists"],
            clean_sheets=el["clean_sheets"],
            bonus=el["bonus"],
            bps=el["bps"],
            influence=_safe_float(el.get("influence")),
            creativity=_safe_float(el.get("creativity")),
            threat=_safe_float(el.get("threat")),
            ict_index=_safe_float(el.get("ict_index")),
            form=_safe_float(el.get("form")),
            value_form=_safe_float(el.get("value_form")),
            value_season=_safe_float(el.get("value_season")),
            ep_next=_safe_float(el.get("ep_next")),
            ep_this=_safe_float(el.get("ep_this")),
        )
        if existing:
            for k, v in data.items():
                setattr(existing, k, v)
        else:
            db.add(Player(**data))

    db.commit()
    return qualifying_ids


def upsert_gameweeks(db: Session, player_id: int, history: list[dict]):
    for gw in history:
        existing = (
            db.query(PlayerGameweek)
            .filter_by(player_id=player_id, round=gw["round"])
            .first()
        )
        data = dict(
            player_id=player_id,
            round=gw["round"],
            total_points=gw["total_points"],
            minutes=gw["minutes"],
            goals_scored=gw["goals_scored"],
            assists=gw["assists"],
            clean_sheets=gw["clean_sheets"],
            bonus=gw["bonus"],
            bps=gw["bps"],
            expected_goals=_safe_float(gw.get("expected_goals")),
            expected_assists=_safe_float(gw.get("expected_assists")),
            expected_goal_involvements=_safe_float(gw.get("expected_goal_involvements")),
            was_home=bool(gw.get("was_home")),
            opponent_team=gw.get("opponent_team"),
            value=gw.get("value"),
        )
        if existing:
            for k, v in data.items():
                setattr(existing, k, v)
        else:
            db.add(PlayerGameweek(**data))
    db.commit()


async def fetch_all_histories(
    client: httpx.AsyncClient,
    db: Session,
    player_ids: list[int],
):
    sem = asyncio.Semaphore(MAX_CONCURRENT)
    total = len(player_ids)
    done = 0

    async def fetch_one(pid: int):
        nonlocal done
        async with sem:
            try:
                history = await fetch_player_summary(client, pid)
                upsert_gameweeks(db, pid, history)
            except Exception as e:
                print(f"  [!] player {pid} failed: {e}")
            finally:
                done += 1
                if done % 10 == 0 or done == total:
                    print(f"  Progress: {done}/{total} players fetched")
                await asyncio.sleep(REQUEST_DELAY)

    # Batch into groups of MAX_CONCURRENT to enforce delay between batches
    batch_size = MAX_CONCURRENT
    for i in range(0, len(player_ids), batch_size):
        batch = player_ids[i : i + batch_size]
        await asyncio.gather(*[fetch_one(pid) for pid in batch])


async def run(refresh: bool):
    init_db()
    db: Session = SessionLocal()

    if refresh:
        print("--refresh: clearing existing data...")
        db.query(PlayerGameweek).delete()
        db.query(Player).delete()
        db.commit()

    headers = {
        "User-Agent": "Mozilla/5.0 (compatible; FPL-Analytics/1.0)",
    }

    async with httpx.AsyncClient(
        headers=headers,
        timeout=30.0,
        follow_redirects=True,
    ) as client:
        bootstrap = await fetch_bootstrap(client)

        teams_raw = bootstrap.get("teams", [])
        teams = {t["id"]: t["name"] for t in teams_raw}

        elements = bootstrap.get("elements", [])
        print(f"Total players in bootstrap: {len(elements)}")

        qualifying_ids = upsert_players(db, elements, teams)
        print(f"Players with total_points > 20: {len(qualifying_ids)}")

        print("Fetching per-GW history for qualifying players...")
        await fetch_all_histories(client, db, qualifying_ids)

    total_players = db.query(Player).count()
    total_gws = db.query(PlayerGameweek).count()
    print(f"\nDone. DB: {total_players} players, {total_gws} GW records.")
    db.close()


def main():
    parser = argparse.ArgumentParser(description="FPL data scraper")
    parser.add_argument(
        "--refresh", action="store_true", help="Clear DB and re-fetch all data"
    )
    args = parser.parse_args()
    asyncio.run(run(refresh=args.refresh))


if __name__ == "__main__":
    main()
