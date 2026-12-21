"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { shortKickoff } from "@/lib/format";
import { isCorrect, maxPossible, rankWeek, tiebreakerGame, weekIsComplete } from "@/lib/scoring";
import type { Game, Pick, Profile, Tiebreaker, WeekScore } from "@/lib/types";
import TeamLogo from "@/components/TeamLogo";

type Live = { id: string; status: Game["status"]; detail: string | null; home_score: number | null; away_score: number | null };

function winnerOf(g: Game): Game["winner"] {
  if (g.status !== "final" || g.home_score === null || g.away_score === null) return g.winner;
  return g.home_score > g.away_score ? "home" : g.away_score > g.home_score ? "away" : "tie";
}

export default function LiveWeek({
  season,
  week,
  me,
  initialGames,
  picks,
  tiebreakers,
  profiles,
}: {
  season: number;
  week: number;
  me: string;
  initialGames: Game[];
  picks: Pick[];
  tiebreakers: Tiebreaker[];
  profiles: Profile[];
}) {
  const router = useRouter();
  const [live, setLive] = useState<Record<string, Live>>({});
  const [now, setNow] = useState(() => Date.now());

  // Merge live ESPN data over saved data (commissioner corrections always win).
  const games = useMemo(
    () =>
      initialGames.map((g) => {
        const l = live[g.id];
        if (!l || g.result_overridden) return g;
        const merged = { ...g, status: l.status, status_detail: l.detail, home_score: l.home_score, away_score: l.away_score };
        return { ...merged, winner: winnerOf(merged) };
      }),
    [initialGames, live],
  );

  const anyLive = games.some(
    (g) => g.status === "in_progress" || (g.status === "scheduled" && new Date(g.kickoff).getTime() - now < 10 * 60_000 && new Date(g.kickoff).getTime() - now > -5 * 3600_000),
  );

  useEffect(() => {
    if (!anyLive) return;
    let stop = false;
    async function poll() {
      try {
        const res = await fetch(`/api/scoreboard?season=${season}&week=${week}`);
        if (res.ok) {
          const body = (await res.json()) as { games: Live[] };
          if (!stop) setLive(Object.fromEntries(body.games.map((g) => [g.id, g])));
        }
      } catch {}
      if (!stop) setNow(Date.now());
    }
    poll();
    const fast = setInterval(poll, 20_000);
    // Newly kicked-off games reveal picks: reload saved data every 2 minutes.
    const slow = setInterval(() => router.refresh(), 120_000);
    return () => {
      stop = true;
      clearInterval(fast);
      clearInterval(slow);
    };
  }, [anyLive, season, week, router]);

  const n = games.length;
  const gameById = new Map(games.map((g) => [g.id, g]));
  const pickKey = new Map(picks.map((p) => [`${p.user_id}:${p.game_id}`, p]));
  const tbGame = tiebreakerGame(games);
  const tbRevealed = tbGame ? new Date(tbGame.kickoff).getTime() <= now : false;
  const tbActual = tbGame && tbGame.home_score !== null && tbGame.away_score !== null ? tbGame.home_score + tbGame.away_score : null;

  const scores: WeekScore[] = profiles.map((p) => {
    let earned = 0, lost = 0, correct = 0;
    for (const pk of picks.filter((x) => x.user_id === p.id)) {
      const g = gameById.get(pk.game_id);
      if (!g) continue;
      if (isCorrect(pk, g)) {
        earned += pk.points;
        correct++;
      } else if (pk.is_missed || g.status === "canceled" || g.status === "final") {
        lost += pk.points;
      }
    }
    return { user_id: p.id, season, week, games_in_week: n, earned, lost, correct, decided: 0, missed: 0, missed_points: 0, top3_decided: 0, top3_correct: 0 };
  });
  const ranked = rankWeek(scores, tiebreakers, tbGame);
  const complete = weekIsComplete(games);
  const nameOf = new Map(profiles.map((p) => [p.id, p.display_name]));
  const tbOf = new Map(tiebreakers.map((t) => [t.user_id, t.total_points]));

  function cell(p: Pick | undefined, g: Game) {
    if (!p) {
      const locked = new Date(g.kickoff).getTime() <= now;
      return <span className="text-gray-300">{locked ? "–" : "?"}</span>;
    }
    if (p.is_missed) return <span className="text-red-600">✕{p.points}</span>;
    const team = p.pick === "home" ? g.home_abbr : g.away_abbr;
    let cls = "text-gray-700";
    if (g.status === "final") cls = isCorrect(p, g) ? "bg-emerald-100 text-emerald-900" : "bg-red-50 text-red-700 line-through";
    else if (g.status === "in_progress" && g.home_score !== null && g.away_score !== null && g.home_score !== g.away_score) {
      const leading = g.home_score > g.away_score ? "home" : "away";
      cls = leading === p.pick ? "text-emerald-700" : "text-red-600";
    } else if (g.status === "canceled") cls = "text-gray-400 line-through";
    return (
      <span className={`inline-flex items-center gap-1 rounded px-1 py-0.5 ${cls}`} title={team}>
        <TeamLogo abbr={team} size={18} />
        {p.points}
      </span>
    );
  }

  return (
    <div className="space-y-4">
      {anyLive && (
        <p className="flex items-center gap-2 text-xs font-semibold text-red-600">
          <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" /> LIVE · scores refresh every 20 seconds
        </p>
      )}

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-500">
            <tr>
              <th className="px-3 py-2">#</th>
              <th className="px-3 py-2">Player</th>
              <th className="px-3 py-2 text-right">Points</th>
              <th className="px-3 py-2 text-right">Max possible</th>
              <th className="px-3 py-2 text-right">Correct</th>
              <th className="px-3 py-2 text-right">Tiebreaker</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((s, i) => (
              <tr key={s.user_id} className={`border-t border-gray-100 ${s.user_id === me ? "bg-emerald-50/50" : ""}`}>
                <td className="px-3 py-2 text-gray-400">{i + 1}</td>
                <td className="px-3 py-2 font-medium">
                  <Link href={`/players/${s.user_id}`} className="hover:underline">
                    {nameOf.get(s.user_id)}
                  </Link>
                  {complete && i === 0 && <span className="ml-2 rounded bg-amber-100 px-1.5 text-xs text-amber-800">🏆 Week winner</span>}
                </td>
                <td className="px-3 py-2 text-right font-semibold">{s.earned}</td>
                <td className="px-3 py-2 text-right text-gray-500">{maxPossible(n, s.lost)}</td>
                <td className="px-3 py-2 text-right text-gray-500">{s.correct}</td>
                <td className="px-3 py-2 text-right text-gray-500">{tbRevealed || s.user_id === me ? tbOf.get(s.user_id) ?? "–" : "hidden"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {tbGame && (
          <p className="border-t border-gray-100 px-3 py-2 text-xs text-gray-500">
            Tiebreaker game: {tbGame.away_abbr} at {tbGame.home_abbr}
            {tbActual !== null ? `, ${tbActual} total points so far` : ""}.
          </p>
        )}
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="text-xs">
          <thead>
            <tr className="bg-gray-50 text-gray-600">
              <th className="sticky left-0 bg-gray-50 px-3 py-2 text-left">Player</th>
              {games.map((g) => (
                <th key={g.id} className="min-w-16 px-2 py-2 text-center font-normal">
                  <div className="flex items-center justify-center gap-1 font-semibold">
                    <TeamLogo abbr={g.away_abbr} size={20} />
                    <span className="text-gray-400">@</span>
                    <TeamLogo abbr={g.home_abbr} size={20} />
                  </div>
                  <div className="text-[10px] text-gray-500">
                    {g.away_abbr} @ {g.home_abbr}
                  </div>
                  <div className={g.status === "in_progress" ? "text-emerald-700" : "text-gray-400"}>
                    {g.status === "scheduled"
                      ? shortKickoff(g.kickoff)
                      : g.status === "canceled" || g.status === "postponed"
                        ? g.status
                        : `${g.away_score ?? 0}-${g.home_score ?? 0}${g.status === "final" ? " F" : ""}`}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ranked.map((s) => (
              <tr key={s.user_id} className="border-t border-gray-100">
                <td className="sticky left-0 whitespace-nowrap bg-white px-3 py-1.5 font-medium">{nameOf.get(s.user_id)}</td>
                {games.map((g) => (
                  <td key={g.id} className="px-2 py-1.5 text-center whitespace-nowrap">
                    {cell(pickKey.get(`${s.user_id}:${g.id}`), g)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-gray-100 px-3 py-2 text-xs text-gray-500">
          Picks appear when each game kicks off. ? = not revealed yet, ✕ = missed pick.
        </p>
      </div>
    </div>
  );
}
