export type GameStatus = "scheduled" | "in_progress" | "final" | "postponed" | "canceled";
export type Side = "home" | "away";

export type Game = {
  id: string;
  season: number;
  week: number;
  kickoff: string;
  home_team: string;
  home_abbr: string;
  away_team: string;
  away_abbr: string;
  home_score: number | null;
  away_score: number | null;
  status: GameStatus;
  status_detail: string | null;
  winner: Side | "tie" | null;
  result_overridden: boolean;
};

export type Pick = {
  user_id: string;
  game_id: string;
  season: number;
  week: number;
  pick: Side | null;
  points: number;
  is_missed: boolean;
};

export type Profile = {
  id: string;
  display_name: string;
  is_commissioner: boolean;
  is_active: boolean;
  reminders_enabled: boolean;
  created_at: string;
};

export type Tiebreaker = {
  user_id: string;
  season: number;
  week: number;
  total_points: number;
};

export type WeekScore = {
  user_id: string;
  season: number;
  week: number;
  games_in_week: number;
  earned: number;
  lost: number;
  correct: number;
  decided: number;
  missed: number;
  missed_points: number;
  top3_decided: number;
  top3_correct: number;
};
