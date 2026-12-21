import { currentSeason, defaultWeek, parseWeek, requireUser, seasonGames } from "@/lib/data";
import WeekNav from "@/components/WeekNav";
import PickSheet from "./PickSheet";
import type { Pick, Tiebreaker } from "@/lib/types";
import { tiebreakerGame } from "@/lib/scoring";

export const dynamic = "force-dynamic";

export default async function PicksPage({ searchParams }: PageProps<"/picks">) {
  const { supabase, userId } = await requireUser();
  const season = await currentSeason(supabase);
  const games = await seasonGames(supabase, season);
  const week = parseWeek((await searchParams).week, defaultWeek(games));
  const weekGames = games.filter((g) => g.week === week);

  const [{ data: picks }, { data: tb }] = await Promise.all([
    supabase.from("picks").select("*").eq("user_id", userId).eq("season", season).eq("week", week),
    supabase.from("tiebreakers").select("*").eq("user_id", userId).eq("season", season).eq("week", week).maybeSingle(),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">My picks</h1>
        <WeekNav base="/picks" week={week} season={season} />
      </div>
      {weekGames.length === 0 ? (
        <p className="card text-sm text-gray-600">The schedule for this week isn&apos;t available yet.</p>
      ) : (
        <PickSheet
          key={`${season}-${week}`}
          season={season}
          week={week}
          games={weekGames}
          initialPicks={(picks ?? []) as Pick[]}
          initialTiebreaker={(tb as Tiebreaker | null)?.total_points ?? null}
          tiebreakerGameId={tiebreakerGame(weekGames)?.id ?? null}
        />
      )}
    </div>
  );
}
