import { allProfiles, currentSeason, seasonGames, seasonScores, seasonTiebreakers, requireUser } from "./data";
import { seasonStandings, weekWinner } from "./scoring";

/** Everything the standings and stats pages need for the season. */
export async function loadSeason() {
  const { supabase, userId, profile } = await requireUser();
  const season = await currentSeason(supabase);
  const [games, scores, tiebreakers, profiles] = await Promise.all([
    seasonGames(supabase, season),
    seasonScores(supabase, season),
    seasonTiebreakers(supabase, season),
    allProfiles(supabase),
  ]);
  const weeks = [...new Set(games.map((g) => g.week))].sort((a, b) => a - b);
  const winners = new Map<number, string | null>();
  for (const w of weeks) {
    winners.set(
      w,
      weekWinner(
        games.filter((g) => g.week === w),
        scores.filter((s) => s.week === w),
        tiebreakers.filter((t) => t.week === w),
      ),
    );
  }
  const players = profiles.filter((p) => p.is_active || scores.some((s) => s.user_id === p.id));
  const standings = seasonStandings(scores, winners, players.map((p) => p.id));
  return { supabase, userId, profile, season, games, scores, tiebreakers, profiles: players, weeks, winners, standings };
}
