import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Game, Pick, Profile, Tiebreaker, WeekScore } from "./types";

type Supa = Awaited<ReturnType<typeof createClient>>;

/** Signed-in user + profile, or redirect to login. */
export async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).single<Profile>();
  if (!profile) redirect("/login");
  return { supabase, userId, profile };
}

/** PostgREST returns at most 1000 rows per request; page through larger results. */
async function fetchAll<T>(build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const out: T[] = [];
  const size = 1000;
  for (let from = 0; ; from += size) {
    const { data, error } = await build(from, from + size - 1);
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < size) break;
  }
  return out;
}

export async function currentSeason(supabase: Supa) {
  const { data } = await supabase.from("games").select("season").order("season", { ascending: false }).limit(1);
  return data?.[0]?.season ?? new Date().getFullYear();
}

export async function seasonGames(supabase: Supa, season: number) {
  return fetchAll<Game>((a, b) =>
    supabase.from("games").select("*").eq("season", season).order("kickoff").order("id").range(a, b),
  );
}

/** The week to show by default: the first week with a game not yet over. */
export function defaultWeek(games: Game[]) {
  const open = games.find((g) => g.status !== "final" && g.status !== "canceled");
  if (open) return open.week;
  return games.length ? Math.max(...games.map((g) => g.week)) : 1;
}

export function parseWeek(raw: string | string[] | undefined, fallback: number) {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(n) && n >= 1 && n <= 18 ? n : fallback;
}

export async function weekPicks(supabase: Supa, season: number, week: number) {
  return fetchAll<Pick>((a, b) =>
    supabase.from("picks").select("*").eq("season", season).eq("week", week).range(a, b),
  );
}

export async function weekTiebreakers(supabase: Supa, season: number, week: number) {
  const { data } = await supabase.from("tiebreakers").select("*").eq("season", season).eq("week", week);
  return (data ?? []) as Tiebreaker[];
}

export async function seasonTiebreakers(supabase: Supa, season: number) {
  return fetchAll<Tiebreaker>((a, b) => supabase.from("tiebreakers").select("*").eq("season", season).range(a, b));
}

export async function seasonScores(supabase: Supa, season: number) {
  return fetchAll<WeekScore>((a, b) =>
    supabase.from("user_week_scores").select("*").eq("season", season).range(a, b),
  );
}

export async function allProfiles(supabase: Supa) {
  const { data } = await supabase.from("profiles").select("*").order("display_name");
  return (data ?? []) as Profile[];
}
