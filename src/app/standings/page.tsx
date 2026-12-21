import Link from "next/link";
import { loadSeason } from "@/lib/season";

export const dynamic = "force-dynamic";

export default async function StandingsPage() {
  const { season, standings, profiles, weeks, winners, scores, userId } = await loadSeason();
  const name = new Map(profiles.map((p) => [p.id, p.display_name]));
  const scoreOf = (u: string, w: number) => scores.find((s) => s.user_id === u && s.week === w)?.earned;
  const playedWeeks = weeks.filter((w) => scores.some((s) => s.week === w));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Standings · {season}</h1>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-500">
            <tr>
              <th className="px-3 py-2">#</th>
              <th className="px-3 py-2">Player</th>
              <th className="px-3 py-2 text-right">Total</th>
              <th className="px-3 py-2 text-right">Behind</th>
              <th className="px-3 py-2 text-right">Correct</th>
              <th className="px-3 py-2 text-right">Weeks won</th>
              {playedWeeks.map((w) => (
                <th key={w} className="px-2 py-2 text-right">
                  <Link href={`/week?week=${w}`} className="hover:underline">W{w}</Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {standings.map((r, i) => (
              <tr key={r.user_id} className={`border-t border-gray-100 ${r.user_id === userId ? "bg-emerald-50/50" : ""}`}>
                <td className="px-3 py-2 text-gray-400">{["🥇", "🥈", "🥉"][i] ?? i + 1}</td>
                <td className="px-3 py-2 font-medium whitespace-nowrap">
                  <Link href={`/players/${r.user_id}`} className="hover:underline">{name.get(r.user_id)}</Link>
                </td>
                <td className="px-3 py-2 text-right font-semibold">{r.total}</td>
                <td className="px-3 py-2 text-right text-gray-500">{i === 0 ? "–" : standings[0].total - r.total}</td>
                <td className="px-3 py-2 text-right text-gray-500">{r.correct}</td>
                <td className="px-3 py-2 text-right text-gray-500">{r.weeksWon}</td>
                {playedWeeks.map((w) => (
                  <td key={w} className={`px-2 py-2 text-right ${winners.get(w) === r.user_id ? "font-semibold text-amber-700" : "text-gray-500"}`}>
                    {scoreOf(r.user_id, w) ?? "–"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-gray-100 px-3 py-2 text-xs text-gray-500">
          Season ties go to the most correct picks. Gold numbers are weekly wins.
        </p>
      </div>

      <div className="card">
        <h2 className="mb-2 font-semibold">🏆 Weekly winners</h2>
        <ul className="grid grid-cols-2 gap-1 text-sm sm:grid-cols-3">
          {weeks.map((w) => (
            <li key={w}>
              <span className="text-gray-500">Week {w}:</span> {winners.get(w) ? name.get(winners.get(w)!) : "—"}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
