import Link from "next/link";
import { notFound } from "next/navigation";
import { loadSeason } from "@/lib/season";

export const dynamic = "force-dynamic";

function pct(a: number, b: number) {
  return b ? `${Math.round((a / b) * 100)}%` : "–";
}

export default async function PlayerPage({ params }: PageProps<"/players/[id]">) {
  const { id } = await params;
  const { season, standings, profiles, weeks, winners, scores } = await loadSeason();
  const player = profiles.find((p) => p.id === id);
  if (!player) notFound();

  const mine = scores.filter((s) => s.user_id === id).sort((a, b) => a.week - b.week);
  const row = standings.find((r) => r.user_id === id);
  const rank = standings.findIndex((r) => r.user_id === id) + 1;
  const decided = mine.reduce((a, s) => a + s.decided, 0);
  const correct = mine.reduce((a, s) => a + s.correct, 0);
  const top3d = mine.reduce((a, s) => a + s.top3_decided, 0);
  const top3c = mine.reduce((a, s) => a + s.top3_correct, 0);
  const best = Math.max(0, ...mine.map((s) => s.earned));

  const weekRank = (w: number) => {
    const sorted = scores.filter((s) => s.week === w).map((s) => s.earned).sort((a, b) => b - a);
    const me = mine.find((s) => s.week === w)?.earned;
    return me === undefined ? null : sorted.indexOf(me) + 1;
  };

  const stats = [
    { label: "Season points", value: row?.total ?? 0 },
    { label: "Rank", value: rank ? `${rank} of ${standings.length}` : "–" },
    { label: "Weeks won", value: row?.weeksWon ?? 0 },
    { label: "Correct picks", value: `${correct} of ${decided} (${pct(correct, decided)})` },
    { label: "Top-3 confidence picks hit", value: `${top3c} of ${top3d} (${pct(top3c, top3d)})` },
    { label: "Best week", value: best },
    { label: "Missed picks", value: `${row?.missed ?? 0} (${row?.missedPoints ?? 0} pts lost)` },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">
        {player.display_name} · {season}
      </h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card">
            <div className="text-xs text-gray-500">{s.label}</div>
            <div className="mt-1 text-lg font-semibold">{s.value}</div>
          </div>
        ))}
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-500">
            <tr>
              <th className="px-3 py-2">Week</th>
              <th className="px-3 py-2 text-right">Points</th>
              <th className="px-3 py-2">&nbsp;</th>
              <th className="px-3 py-2 text-right">Correct</th>
              <th className="px-3 py-2 text-right">Week rank</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => {
              const s = mine.find((x) => x.week === w);
              const max = s ? (s.games_in_week * (s.games_in_week + 1)) / 2 : 1;
              return (
                <tr key={w} className="border-t border-gray-100">
                  <td className="px-3 py-2">
                    <Link href={`/week?week=${w}`} className="hover:underline">Week {w}</Link>
                    {winners.get(w) === id && <span className="ml-2 rounded bg-amber-100 px-1.5 text-xs text-amber-800">Won</span>}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold">{s?.earned ?? "–"}</td>
                  <td className="w-1/3 px-3 py-2">
                    {s && (
                      <div className="h-2 rounded bg-gray-100">
                        <div className="h-2 rounded bg-emerald-600" style={{ width: `${(s.earned / max) * 100}%` }} />
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right text-gray-500">{s ? `${s.correct}/${s.decided}` : "–"}</td>
                  <td className="px-3 py-2 text-right text-gray-500">{weekRank(w) ?? "–"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
