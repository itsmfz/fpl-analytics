"""
Squad optimizer — linear programming via PuLP.
Given predicted points per player, return optimal 15-man squad under FPL constraints.
"""

from dataclasses import dataclass

import pandas as pd
import pulp


@dataclass
class OptimizationResult:
    squad: pd.DataFrame
    starting_xi: pd.DataFrame
    captain_id: int
    captain_name: str
    total_predicted_points: float
    feasible: bool


POSITION_MAP = {1: "GKP", 2: "DEF", 3: "MID", 4: "FWD"}
SQUAD_CONSTRAINTS = {
    "GKP": (2, 2),
    "DEF": (5, 5),
    "MID": (5, 5),
    "FWD": (3, 3),
}
BUDGET = 1000  # 100.0M in 0.1M units
MAX_PER_TEAM = 3

# Valid (DEF, MID, FWD) formations summing to 10 outfield players
VALID_FORMATIONS = [
    (d, m, f)
    for d in range(3, 6)
    for m in range(2, 6)
    for f in range(1, 4)
    if d + m + f == 10
]


def pick_starting_xi(squad_df: pd.DataFrame) -> tuple[pd.DataFrame, int, str]:
    """
    Pick best 11 from 15-man squad using highest-scoring valid formation.
    Returns (starting_xi, captain_id, captain_name).
    """
    by_pos = {
        pos: squad_df[squad_df["pos_name"] == pos].sort_values(
            "predicted_points", ascending=False
        )
        for pos in ["GKP", "DEF", "MID", "FWD"]
    }

    best_xi: pd.DataFrame | None = None
    best_pts = -1.0

    for d, m, f in VALID_FORMATIONS:
        counts = {"GKP": 1, "DEF": d, "MID": m, "FWD": f}
        if any(len(by_pos.get(p, pd.DataFrame())) < n for p, n in counts.items()):
            continue
        xi = pd.concat([by_pos[p].head(n) for p, n in counts.items()])
        pts = float(xi["predicted_points"].sum())
        if pts > best_pts:
            best_pts = pts
            best_xi = xi

    if best_xi is None:
        best_xi = squad_df.nlargest(11, "predicted_points")

    captain_row = best_xi.nlargest(1, "predicted_points").iloc[0]
    return best_xi, int(captain_row["id"]), str(captain_row["web_name"])


def optimize_squad(players_df: pd.DataFrame, budget: int = BUDGET) -> OptimizationResult:
    """
    players_df must have: id, web_name, position (int), now_cost (0.1M units), predicted_points, team
    """
    df = players_df.dropna(subset=["predicted_points"]).copy()
    df["pos_name"] = df["position"].map(POSITION_MAP)

    prob = pulp.LpProblem("FPL_Squad", pulp.LpMaximize)
    x = {row.id: pulp.LpVariable(f"x_{row.id}", cat="Binary") for row in df.itertuples()}

    # Objective: maximise predicted points
    prob += pulp.lpSum(x[row.id] * row.predicted_points for row in df.itertuples())

    # Budget constraint
    prob += pulp.lpSum(x[row.id] * row.now_cost for row in df.itertuples()) <= budget

    # Position constraints
    for pos, (mn, mx) in SQUAD_CONSTRAINTS.items():
        pos_players = df[df["pos_name"] == pos]
        prob += pulp.lpSum(x[row.id] for row in pos_players.itertuples()) >= mn
        prob += pulp.lpSum(x[row.id] for row in pos_players.itertuples()) <= mx

    # Max 3 per team
    for team_id in df["team"].unique():
        team_players = df[df["team"] == team_id]
        prob += pulp.lpSum(x[row.id] for row in team_players.itertuples()) <= MAX_PER_TEAM

    prob.solve(pulp.PULP_CBC_CMD(msg=0))
    feasible = pulp.LpStatus[prob.status] == "Optimal"

    selected_ids = {pid for pid, var in x.items() if pulp.value(var) == 1}
    squad = df[df["id"].isin(selected_ids)].copy()

    starting_xi, captain_id, captain_name = pick_starting_xi(squad)

    return OptimizationResult(
        squad=squad,
        starting_xi=starting_xi,
        captain_id=captain_id,
        captain_name=captain_name,
        total_predicted_points=float(starting_xi["predicted_points"].sum()),
        feasible=feasible,
    )
