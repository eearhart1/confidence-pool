# Confidence Pool

A private NFL confidence pool. Each week players pick every game's winner and rank the picks 1 to N by confidence.

- **Website:** Next.js on Vercel (`src/`)
- **Database, sign-in, score checker:** Supabase (`supabase/migrations/`)
- **Live data:** ESPN's public scoreboard feed

## How scores get in

A database job (`ingest.run`, scheduled every minute with pg_cron) asks ESPN for the current week's
scoreboard, saves scores and finals into `games`, and fills in missed picks once a game kicks off.
Open pages also refresh live scores every 20 seconds through `/api/scoreboard`.

## Local development

```bash
cp .env.example .env.local
npm install
npm run dev
```
