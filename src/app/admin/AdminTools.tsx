"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { kickoffLabel } from "@/lib/format";
import type { Game, Pick, Profile } from "@/lib/types";

export default function AdminTools({
  inviteUrl,
  profiles,
  games,
  picks,
  log,
}: {
  inviteUrl: string;
  profiles: Profile[];
  games: Game[];
  picks: Pick[];
  log: { id: number; action: string; details: Record<string, unknown>; created_at: string }[];
}) {
  const router = useRouter();
  const supabase = createClient();
  const [msg, setMsg] = useState("");
  const name = new Map(profiles.map((p) => [p.id, p.display_name]));
  const gameLabel = (g: Game) => `${g.away_abbr} at ${g.home_abbr}`;

  async function run(fn: () => PromiseLike<{ error: { message: string } | null }>, ok: string) {
    setMsg("");
    const { error } = await fn();
    setMsg(error ? `Error: ${error.message}` : ok);
    router.refresh();
  }

  // Enter a pick
  const [pUser, setPUser] = useState(profiles[0]?.id ?? "");
  const [pGame, setPGame] = useState(games[0]?.id ?? "");
  const [pSide, setPSide] = useState<"home" | "away">("home");
  const [pPoints, setPPoints] = useState(games.length);

  // Correct a result
  const [rGame, setRGame] = useState(games[0]?.id ?? "");
  const [rStatus, setRStatus] = useState<Game["status"]>("final");
  const [rHome, setRHome] = useState(0);
  const [rAway, setRAway] = useState(0);

  const [loadedAt] = useState(() => Date.now());
  const active = profiles.filter((p) => p.is_active);
  const unlocked = games.filter((g) => new Date(g.kickoff).getTime() > loadedAt);
  const missingPicks = active
    .map((p) => ({ p, missing: unlocked.filter((g) => !picks.some((x) => x.user_id === p.id && x.game_id === g.id)).length }))
    .filter((x) => x.missing > 0);

  return (
    <div className="space-y-4">
      {msg && <p className="card text-sm">{msg}</p>}

      <section className="card space-y-2">
        <h2 className="font-semibold">Invite link</h2>
        <p className="text-sm text-gray-600">Send this link to new players. Making a new link turns off the old one.</p>
        <div className="flex flex-wrap gap-2">
          <input readOnly className="input flex-1" value={inviteUrl} onFocus={(e) => e.target.select()} />
          <button className="btn-quiet" onClick={() => navigator.clipboard.writeText(inviteUrl).then(() => setMsg("Invite link copied."))}>
            Copy
          </button>
          <button className="btn-quiet" onClick={() => run(() => supabase.rpc("admin_new_invite_code"), "New invite link made.")}>
            New link
          </button>
        </div>
      </section>

      <section className="card space-y-2">
        <h2 className="font-semibold">Still need picks this week</h2>
        {unlocked.length === 0 ? (
          <p className="text-sm text-gray-600">Every game this week has kicked off.</p>
        ) : missingPicks.length === 0 ? (
          <p className="text-sm text-gray-600">Everyone has picked every remaining game.</p>
        ) : (
          <ul className="text-sm">
            {missingPicks.map(({ p, missing }) => (
              <li key={p.id}>
                {p.display_name}: {missing} of {unlocked.length} open games
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">Enter or change a pick</h2>
        <p className="text-sm text-gray-600">Works even after kickoff. Every change is logged.</p>
        <div className="grid gap-2 sm:grid-cols-4">
          <select className="input" value={pUser} onChange={(e) => setPUser(e.target.value)}>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>{p.display_name}</option>
            ))}
          </select>
          <select className="input" value={pGame} onChange={(e) => setPGame(e.target.value)}>
            {games.map((g) => (
              <option key={g.id} value={g.id}>{gameLabel(g)}</option>
            ))}
          </select>
          <select className="input" value={pSide} onChange={(e) => setPSide(e.target.value as "home" | "away")}>
            <option value="away">{games.find((g) => g.id === pGame)?.away_abbr ?? "Away"} (away)</option>
            <option value="home">{games.find((g) => g.id === pGame)?.home_abbr ?? "Home"} (home)</option>
          </select>
          <select className="input" value={pPoints} onChange={(e) => setPPoints(Number(e.target.value))}>
            {Array.from({ length: games.length }, (_, i) => games.length - i).map((v) => (
              <option key={v} value={v}>{v} points</option>
            ))}
          </select>
        </div>
        <button
          className="btn"
          onClick={() =>
            run(
              () => supabase.rpc("admin_set_pick", { p_user: pUser, p_game: pGame, p_pick: pSide, p_points: pPoints }),
              "Pick saved.",
            )
          }
        >
          Save pick
        </button>
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">Correct a game result</h2>
        <p className="text-sm text-gray-600">Once you correct a game, live data no longer changes its result.</p>
        <div className="grid gap-2 sm:grid-cols-4">
          <select className="input" value={rGame} onChange={(e) => setRGame(e.target.value)}>
            {games.map((g) => (
              <option key={g.id} value={g.id}>{gameLabel(g)}</option>
            ))}
          </select>
          <select className="input" value={rStatus} onChange={(e) => setRStatus(e.target.value as Game["status"])}>
            <option value="final">Final</option>
            <option value="canceled">Canceled (0 for everyone)</option>
            <option value="postponed">Postponed</option>
            <option value="scheduled">Scheduled</option>
          </select>
          <input className="input" type="number" min={0} value={rAway} onChange={(e) => setRAway(Number(e.target.value))} aria-label="Away score" placeholder="Away score" />
          <input className="input" type="number" min={0} value={rHome} onChange={(e) => setRHome(Number(e.target.value))} aria-label="Home score" placeholder="Home score" />
        </div>
        <button
          className="btn"
          onClick={() =>
            run(
              () => supabase.rpc("admin_set_result", { p_game: rGame, p_status: rStatus, p_home_score: rHome, p_away_score: rAway }),
              "Result saved.",
            )
          }
        >
          Save result
        </button>
      </section>

      <section className="card space-y-2">
        <h2 className="font-semibold">Players ({active.length} active)</h2>
        <ul className="divide-y divide-gray-100 text-sm">
          {profiles.map((p) => (
            <li key={p.id} className="flex items-center justify-between py-1.5">
              <span className={p.is_active ? "" : "text-gray-400"}>
                {p.display_name} {p.is_commissioner && <span className="text-xs text-gray-500">(commissioner)</span>}
              </span>
              {!p.is_commissioner && (
                <button
                  className="btn-quiet"
                  onClick={() => run(() => supabase.rpc("admin_set_active", { p_user: p.id, p_active: !p.is_active }), "Player updated.")}
                >
                  {p.is_active ? "Remove from pool" : "Add back"}
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="card space-y-2">
        <h2 className="font-semibold">Change log</h2>
        {log.length === 0 ? (
          <p className="text-sm text-gray-600">No changes yet.</p>
        ) : (
          <ul className="space-y-1 text-xs text-gray-600">
            {log.map((l) => (
              <li key={l.id}>
                {kickoffLabel(l.created_at)}: {l.action.replace("_", " ")}{" "}
                {typeof l.details.user === "string" ? `for ${name.get(l.details.user) ?? "a player"} ` : ""}
                {JSON.stringify(Object.fromEntries(Object.entries(l.details).filter(([k]) => k !== "user")))}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
