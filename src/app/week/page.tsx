import { allProfiles, currentSeason, defaultWeek, parseWeek, requireUser, seasonGames, weekPicks, weekTiebreakers } from "@/lib/data";
import WeekNav from "@/components/WeekNav";
import LiveWeek from "./LiveWeek";

export const dynamic = "force-dynamic";

export default async function WeekPage({ searchParams }: PageProps<"/week">) {
  const { supabase, userId } = await requireUser();
  const season = await currentSeason(supabase);
  const games = await seasonGames(supabase, season);
  const week = parseWeek((await searchParams).week, defaultWeek(games));
  const weekGames = games.filter((g) => g.week === week);
  const [picks, tiebreakers, profiles] = await Promise.all([
    weekPicks(supabase, season, week),
    weekTiebreakers(supabase, season, week),
    allProfiles(supabase),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">This week</h1>
        <WeekNav base="/week" week={week} season={season} />
      </div>
      {weekGames.length === 0 ? (
        <p className="card text-sm text-gray-600">No games found for this week yet.</p>
      ) : (
        <LiveWeek
          key={`${season}-${week}`}
          season={season}
          week={week}
          me={userId}
          initialGames={weekGames}
          picks={picks}
          tiebreakers={tiebreakers}
          profiles={profiles.filter((p) => p.is_active || picks.some((x) => x.user_id === p.id))}
        />
      )}
    </div>
  );
}
