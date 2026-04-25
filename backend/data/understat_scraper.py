"""
Understat scraper — xG/xA enrichment (scaffold, not wired to DB yet).
Understat uses JSON embedded in HTML pages; this parses that pattern.
"""

import asyncio
import json
import re
import httpx


UNDERSTAT_BASE = "https://understat.com"


async def fetch_epl_players(season: str = "2024") -> list[dict]:
    url = f"{UNDERSTAT_BASE}/league/EPL/{season}"
    async with httpx.AsyncClient(follow_redirects=True) as client:
        r = await client.get(url)
        r.raise_for_status()
    # Understat embeds JSON in a JS var assignment
    match = re.search(r"var playersData\s*=\s*JSON\.parse\('(.+?)'\)", r.text)
    if not match:
        return []
    raw = match.group(1).encode().decode("unicode_escape")
    return json.loads(raw)


async def main():
    players = await fetch_epl_players()
    print(f"Fetched {len(players)} players from Understat")
    if players:
        print("Sample:", players[0])


if __name__ == "__main__":
    asyncio.run(main())
