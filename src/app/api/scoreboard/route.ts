import { NextResponse, type NextRequest } from "next/server";

// Live scores straight from ESPN's public scoreboard, cached for 15 seconds so
// 50 open browsers make at most one ESPN request every 15 seconds.
export async function GET(request: NextRequest) {
  const season = Number(request.nextUrl.searchParams.get("season"));
  const week = Number(request.nextUrl.searchParams.get("week"));
  if (!Number.isInteger(season) || !Number.isInteger(week) || week < 1 || week > 18) {
    return NextResponse.json({ error: "bad week" }, { status: 400 });
  }
  const url = `https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?seasontype=2&dates=${season}&week=${week}`;
  try {
    const res = await fetch(url, { next: { revalidate: 15 } });
    if (!res.ok) throw new Error(String(res.status));
    const body = await res.json();
    type Competitor = { homeAway: string; score?: string };
    type Event = {
      id: string;
      status: { type: { name: string; state: string; shortDetail?: string } };
      competitions: { competitors: Competitor[] }[];
    };
    const games = (body.events as Event[]).map((e) => {
      const comp = e.competitions[0].competitors;
      const home = comp.find((c) => c.homeAway === "home");
      const away = comp.find((c) => c.homeAway === "away");
      const t = e.status.type;
      const status = /POSTPONED/i.test(t.name)
        ? "postponed"
        : /CANCEL/i.test(t.name)
          ? "canceled"
          : t.state === "in"
            ? "in_progress"
            : t.state === "post"
              ? "final"
              : "scheduled";
      const hs = home?.score ? Number(home.score) : null;
      const as = away?.score ? Number(away.score) : null;
      return { id: e.id, status, detail: t.shortDetail ?? null, home_score: hs, away_score: as };
    });
    return NextResponse.json({ games }, { headers: { "Cache-Control": "public, max-age=10" } });
  } catch {
    return NextResponse.json({ games: [] }, { status: 502 });
  }
}
