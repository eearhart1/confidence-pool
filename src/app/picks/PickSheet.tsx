"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { kickoffLabel } from "@/lib/format";
import type { Game, Pick, Side } from "@/lib/types";
import TeamLogo from "@/components/TeamLogo";

type Draft = { pick: Side | null; points: number | null };

export default function PickSheet({
  season,
  week,
  games,
  initialPicks,
  initialTiebreaker,
  tiebreakerGameId,
}: {
  season: number;
  week: number;
  games: Game[];
  initialPicks: Pick[];
  initialTiebreaker: number | null;
  tiebreakerGameId: string | null;
}) {
  const router = useRouter();
  const n = games.length;
  // Lock state is fixed at page load; the server re-checks on save.
  const [loadedAt] = useState(() => Date.now());
  const locked = (g: Game) => new Date(g.kickoff).getTime() <= loadedAt;
  const byGame = new Map(initialPicks.map((p) => [p.game_id, p]));

  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(
      games.map((g) => {
        const p = byGame.get(g.id);
        return [g.id, { pick: p?.pick ?? null, points: p?.points ?? null }];
      }),
    ),
  );
  const [tiebreaker, setTiebreaker] = useState<string>(initialTiebreaker?.toString() ?? "");
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const lockedPoints = useMemo(
    () => new Set(games.filter(locked).map((g) => byGame.get(g.id)?.points).filter((x): x is number => !!x)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const usedBy = useMemo(() => {
    const m = new Map<number, string>();
    for (const g of games) {
      const pts = locked(g) ? byGame.get(g.id)?.points : drafts[g.id]?.points;
      if (pts) m.set(pts, g.id);
    }
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drafts]);

  const freeValues = Array.from({ length: n }, (_, i) => n - i).filter((v) => !usedBy.has(v));
  const tbGame = games.find((g) => g.id === tiebreakerGameId);
  const tbLocked = tbGame ? locked(tbGame) : true;

  function update(gameId: string, change: Partial<Draft>) {
    setDirty(true);
    setStatus(null);
    setDrafts((prev) => {
      const next = { ...prev, [gameId]: { ...prev[gameId], ...change } };
      // Choosing a value another open game already has swaps the two.
      if (change.points) {
        const other = Object.keys(prev).find((id) => id !== gameId && prev[id].points === change.points);
        if (other) next[other] = { ...prev[other], points: prev[gameId].points };
      }
      return next;
    });
  }

  function fillRemaining() {
    setDirty(true);
    setDrafts((prev) => {
      const next = { ...prev };
      const free = [...freeValues];
      for (const g of games) {
        if (!locked(g) && !next[g.id].points && free.length) next[g.id] = { ...next[g.id], points: free.shift()! };
      }
      return next;
    });
  }

  async function save() {
    setSaving(true);
    setStatus(null);
    const open = games.filter((g) => !locked(g));
    const incomplete = open.filter((g) => (drafts[g.id].pick === null) !== (drafts[g.id].points === null));
    if (incomplete.length) {
      setSaving(false);
      setStatus({
        kind: "error",
        text: `Each pick needs both a team and points: ${incomplete.map((g) => `${g.away_abbr} at ${g.home_abbr}`).join(", ")}.`,
      });
      return;
    }
    const payload = open
      .filter((g) => drafts[g.id].pick && drafts[g.id].points)
      .map((g) => ({ game_id: g.id, pick: drafts[g.id].pick, points: drafts[g.id].points }));
    const tb = tiebreaker.trim() === "" || tbLocked ? null : Number(tiebreaker);
    const supabase = createClient();
    const { error } = await supabase.rpc("save_picks", {
      p_season: season,
      p_week: week,
      p_picks: payload,
      p_tiebreaker: tb,
    });
    setSaving(false);
    if (error) {
      setStatus({ kind: "error", text: error.message });
      return;
    }
    setDirty(false);
    const missing = open.length - payload.length;
    setStatus({
      kind: "ok",
      text: missing ? `Saved. ${missing} game${missing > 1 ? "s" : ""} still need a pick.` : "Saved. All picks are in.",
    });
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="card flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>
          {n} games: use each value from 1 to {n} once. Each game locks at kickoff (times are Central).
        </span>
        {freeValues.length > 0 && (
          <span className="text-gray-500">
            Unused: {freeValues.join(", ")}{" "}
            <button type="button" onClick={fillRemaining} className="ml-1 text-emerald-700 hover:underline">
              Fill in order
            </button>
          </span>
        )}
      </div>

      <ul className="space-y-2">
        {games.map((g) => {
          const isLocked = locked(g);
          const d = isLocked ? { pick: byGame.get(g.id)?.pick ?? null, points: byGame.get(g.id)?.points ?? null } : drafts[g.id];
          const missed = isLocked && byGame.get(g.id)?.is_missed;
          return (
            <li key={g.id} className={`card flex flex-wrap items-center gap-3 ${isLocked ? "bg-gray-50" : ""}`}>
              <div className="w-full text-xs text-gray-500 sm:w-36">
                {kickoffLabel(g.kickoff)}
                {g.status === "canceled" && <span className="ml-1 text-red-700">Canceled</span>}
                {g.status === "postponed" && <span className="ml-1 text-amber-700">Postponed</span>}
                {isLocked && <span className="ml-1">🔒</span>}
              </div>
              <div className="flex flex-1 gap-2">
                {(["away", "home"] as const).map((side) => {
                  const selected = d.pick === side;
                  return (
                    <button
                      key={side}
                      type="button"
                      disabled={isLocked}
                      onClick={() => update(g.id, { pick: side })}
                      className={`flex flex-1 items-center gap-3 rounded-lg border-2 px-3 py-2 text-left text-sm transition ${
                        selected
                          ? "border-emerald-600 bg-emerald-50 font-semibold text-emerald-900 shadow-sm"
                          : "border-gray-200 bg-white"
                      } ${isLocked ? "cursor-default" : "hover:-translate-y-0.5 hover:border-emerald-500 hover:shadow"}`}
                    >
                      <TeamLogo abbr={side === "home" ? g.home_abbr : g.away_abbr} size={36} />
                      <span>
                        <span className="block text-xs font-normal text-gray-500">{side === "home" ? "Home" : "Away"}</span>
                        {side === "home" ? g.home_team : g.away_team}
                      </span>
                      {selected && <span className="ml-auto text-emerald-600">✓</span>}
                    </button>
                  );
                })}
              </div>
              <div className="w-24">
                {isLocked ? (
                  <div className="text-center text-sm">
                    {missed ? <span className="text-red-700">Missed ({d.points})</span> : d.points ? `${d.points} pts` : "—"}
                  </div>
                ) : (
                  <select
                    aria-label={`Points for ${g.away_abbr} at ${g.home_abbr}`}
                    className="input"
                    value={d.points ?? ""}
                    onChange={(e) => update(g.id, { points: e.target.value ? Number(e.target.value) : null })}
                  >
                    <option value="">Pts</option>
                    {Array.from({ length: n }, (_, i) => n - i).map((v) => (
                      <option key={v} value={v} disabled={lockedPoints.has(v)}>
                        {v}
                        {usedBy.has(v) && usedBy.get(v) !== g.id && !lockedPoints.has(v) ? " (swap)" : ""}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {tbGame && (
        <div className="card flex flex-wrap items-center gap-3 text-sm">
          <label htmlFor="tb" className="flex-1">
            Tiebreaker: total points in {tbGame.away_team} at {tbGame.home_team}
          </label>
          <input
            id="tb"
            type="number"
            min={0}
            max={200}
            disabled={tbLocked}
            className="input w-24"
            value={tiebreaker}
            onChange={(e) => {
              setTiebreaker(e.target.value);
              setDirty(true);
            }}
          />
        </div>
      )}

      <div className="sticky bottom-0 flex items-center gap-3 border-t border-gray-200 bg-[var(--background)] py-3">
        <button className="btn" onClick={save} disabled={saving || !dirty}>
          {saving ? "Saving…" : "Save picks"}
        </button>
        {status && <span className={`text-sm ${status.kind === "ok" ? "text-emerald-800" : "text-red-700"}`}>{status.text}</span>}
        {!status && dirty && <span className="text-sm text-gray-500">Unsaved changes</span>}
      </div>
    </div>
  );
}
