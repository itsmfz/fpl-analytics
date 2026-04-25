export interface Player {
  id: number
  code?: number | null
  photo_url?: string | null
  web_name: string
  team: number
  team_name: string
  position: number
  now_cost: number
  price: number
  selected_by_percent: number | null
  total_points: number
  minutes: number
  goals_scored: number
  assists: number
  clean_sheets: number
  bonus: number
  form: number | null
  ict_index: number | null
  ep_next: number | null
}

export interface Prediction {
  player_id: number
  web_name: string
  team: number
  team_name: string
  position: string
  predicted_pts: number
  current_price: number
  form: number
  photo_url?: string | null
}

export interface SquadPlayer {
  player_id: number
  web_name: string
  team: number
  team_name: string
  position: string
  predicted_pts: number
  price: number
  in_starting_xi: boolean
  photo_url?: string | null
}

export interface SquadResult {
  squad: SquadPlayer[]
  captain_id: number
  captain_name: string
  starting_xi_predicted_pts: number
  feasible: boolean
  generated_at?: string | null
}

export interface PlayerHistory {
  round: number
  total_points: number
  minutes: number
  goals_scored: number
  assists: number
  clean_sheets: number
  bonus: number
  bps: number
  was_home: boolean
  opponent_team: number
  price: number | null
}

export interface AnalysisResult {
  player_id: number
  web_name: string
  analysis: string
  stats: {
    total_points: number
    form: number
    avg_last_5_gw_points: number
    ict_index: number
    predicted_pts: number | null
    price: number
  }
}

export interface MetaInfo {
  current_gw: number
  total_players: number
  model_mae: number
  model_r2: number
  model_trained: boolean
}

export interface StatusInfo {
  last_scrape_time: string | null
  total_players: number
  total_gameweeks: number
  current_season: string
  data_staleness: 'fresh' | 'stale' | 'very_stale'
}

export interface Fixture {
  id: number
  home_team: string
  away_team: string
  kickoff_time: string | null
  home_difficulty: number
  away_difficulty: number
}

export interface FixtureGameweek {
  gw: number
  fixtures: Fixture[]
}

export interface TickerEntry {
  team: string
  avg_fdr: number
  fixture_count: number
}

export interface FixturesData {
  gameweeks: FixtureGameweek[]
  ticker: TickerEntry[]
  error?: string
}

export type Position = 'All' | 'GKP' | 'DEF' | 'MID' | 'FWD'

export const POSITION_LABELS: Record<number, string> = {
  1: 'GKP',
  2: 'DEF',
  3: 'MID',
  4: 'FWD',
}

export const POSITION_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  GKP: { bg: 'bg-yellow-500/15', text: 'text-yellow-400', dot: '#eab308' },
  DEF: { bg: 'bg-blue-500/15',   text: 'text-blue-400',   dot: '#3b82f6' },
  MID: { bg: 'bg-green-500/15',  text: 'text-green-400',  dot: '#22c55e' },
  FWD: { bg: 'bg-red-500/15',    text: 'text-red-400',    dot: '#ef4444' },
}
