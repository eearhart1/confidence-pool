import type { Game, Pick, Tiebreaker, WeekScore } from "./types";

export function isCorrect(pick: Pick, game: Game) {
  return game.status === "final" && pick.pick !== null && (game.winner === "tie" || game.winner === pick.pick);
}

export function isLocked(game: Game, now = Date.now()) {
  return new Date(game.kickoff).getTime() <= now;
}

/** Highest total a player can still reach this week. */
export function maxPossible(gamesInWeek: number, lost: number) {
  return (gamesInWeek * (gamesInWeek + 1)) / 2 - lost;
}

export function weekIsComplete(games: Game[]) {
  return games.length > 0 && games.every((g) => g.status === "final" || g.status === "canceled");
}

/** The tiebreaker game: last game of the week by kickoff. */
export function tiebreakerGame(games: Game[]) {
  return [...games]
    .filter((g) => g.status !== "canceled")
    .sort((a, b) => b.kickoff.localeCompare(a.kickoff) || b.id.localeCompare(a.id))[0];
}

/** Ranks players for a week: points, then closest Monday-night total guess. */
export function rankWeek(
  scores: WeekScore[],
  tiebreakers: Tiebreaker[],
  tbGame: Game | undefined,
) {
  const actual =
    tbGame && tbGame.home_score !== null && tbGame.away_score !== null
      ? tbGame.home_score + tbGame.away_score
      : null;
  const guess = new Map(tiebreakers.map((t) => [t.user_id, t.total_points]));
  const diff = (u: string) => {
    const g = guess.get(u);
    return actual === null || g === undefined ? Infinity : Math.abs(g - actual);
  };
  return [...scores].sort((a, b) => b.earned - a.earned || diff(a.user_id) - diff(b.user_id));
}

/** Weekly winner, only once every game that week is over. */
export function weekWinner(
  games: Game[],
  scores: WeekScore[],
  tiebreakers: Tiebreaker[],
): string | null {
  if (!weekIsComplete(games) || scores.length === 0) return null;
  return rankWeek(scores, tiebreakers, tiebreakerGame(games))[0]?.user_id ?? null;
}

export type SeasonRow = {
  user_id: string;
  total: number;
  correct: number;
  weeksWon: number;
  missed: number;
  missedPoints: number;
};

export function seasonStandings(
  allScores: WeekScore[],
  winners: Map<number, string | null>,
  userIds: string[],
): SeasonRow[] {
  const rows = new Map<string, SeasonRow>(
    userIds.map((u) => [u, { user_id: u, total: 0, correct: 0, weeksWon: 0, missed: 0, missedPoints: 0 }]),
  );
  for (const s of allScores) {
    const r = rows.get(s.user_id);
    if (!r) continue;
    r.total += s.earned;
    r.correct += s.correct;
    r.missed += s.missed;
    r.missedPoints += s.missed_points;
  }
  for (const w of winners.values()) {
    if (w && rows.has(w)) rows.get(w)!.weeksWon += 1;
  }
  return [...rows.values()].sort((a, b) => b.total - a.total || b.correct - a.correct);
}
