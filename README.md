# We Runners · 2026 Stats

Your 2026 running year from your Strava runs: distance, best times, streaks, a day-by-day grid and a heatmap of your routes. Lives at stats.w3runn3rs.com.

Phase 1 (this repo today): connect Strava locally, fetch every 2026 run and compute the stats on a development page (`/debug`).

## Structure

- `packages/core`: pure functions, no network or dependencies. Builds the `RunAggregate` from Strava activities, derives the stats, formats them in ES (km) and EN (mi), builds the heatmap grid, encodes the payload.
- `apps/web`: Next.js 16 (App Router) + React 19. Strava OAuth, data fetching with rate limits and a local cache, and `/debug`.

## Run locally

Requires Node 26 (`.nvmrc`).

```bash
npm install
cp apps/web/.env.example apps/web/.env.local   # then fill in the values
npm run dev                                    # http://localhost:3000
```

In the Strava app settings (https://www.strava.com/settings/api), the Authorization Callback Domain must be `localhost`.

## Environment variables

See `apps/web/.env.example`. `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET` and `SESSION_SECRET` (32+ random characters, e.g. `openssl rand -base64 48`) are required. The API and OAuth bases are configurable because Strava moves to new hosts in 2027.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port 3000 |
| `npm test` | Core tests (`node --test`, synthetic fixtures only) |
| `npm run typecheck` | TypeScript for core and web |
| `npm run build` | Production build of the web app |
| `npm run strava:clear` | Deletes the local Strava cache (`apps/web/.cache/strava`) |

## Data rules

- Strava tokens live only in an encrypted, httpOnly cookie. Never in the repo, logs or the client.
- The aggregate has no names, descriptions or coordinates; the heatmap is cell intensities only.
- No Strava data goes through an LLM. Sentences come from fixed templates.
- Raw responses are cached in `apps/web/.cache/strava/` for development only (Strava allows up to 7 days). Clear it when you are done.

## Strava button

Put the official "Connect with Strava" asset (Strava Brand Guidelines) at `apps/web/public/strava/btn_strava_connect_with_orange.svg`. Until then, the page shows a plain fallback button.
