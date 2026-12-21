import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { allProfiles, currentSeason, defaultWeek, parseWeek, requireUser, seasonGames, weekPicks } from "@/lib/data";
import WeekNav from "@/components/WeekNav";
import AdminTools from "./AdminTools";

export const dynamic = "force-dynamic";

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const { supabase, profile } = await requireUser();
  if (!profile.is_commissioner) notFound();
  const season = await currentSeason(supabase);
  const games = await seasonGames(supabase, season);
  const week = parseWeek((await searchParams).week, defaultWeek(games));
  const weekGames = games.filter((g) => g.week === week);
  const [profiles, picks, { data: settings }, { data: log }] = await Promise.all([
    allProfiles(supabase),
    weekPicks(supabase, season, week),
    supabase.from("app_settings").select("invite_code").single(),
    supabase.from("audit_log").select("*").order("created_at", { ascending: false }).limit(25),
  ]);
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Commissioner</h1>
        <WeekNav base="/admin" week={week} season={season} />
      </div>
      <AdminTools
        inviteUrl={`${origin}/join?code=${settings?.invite_code ?? ""}`}
        profiles={profiles}
        games={weekGames}
        picks={picks}
        log={(log ?? []) as { id: number; action: string; details: Record<string, unknown>; created_at: string }[]}
      />
    </div>
  );
}
