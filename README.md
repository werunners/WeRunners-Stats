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
- Cities: each run's start point is matched on the server against `apps/web/assets/geonames-cities15000.json` (GeoNames cities15000, CC BY 4.0, trimmed to name, country, position and population). The aggregate keeps only city name, country, run count and first month.
- No Strava data goes through an LLM. Sentences come from fixed templates.
- Raw responses are cached in `apps/web/.cache/strava/` for development only (Strava allows up to 7 days). Clear it when you are done.

## Analytics (GA4)

GA4 property We_Stats (`G-DVMBC7LE4W`), loaded with `gtag.js` in `apps/web/app/layout.tsx` with Google signals and ad personalization off. Components send events only through `track()` in `apps/web/lib/analytics.ts`, which holds the closed list of events, adds `ui_language` to every event and, outside production, `debug_mode` plus a `console.debug('[ga]', …)` line.

Never send athlete or activity ids, names, handles, emails, photos, tokens, coordinates, activity names or gear. No GA `user_id`. Numbers are aggregate and rounded.

| Event | When | Parameters |
|---|---|---|
| `strava_connect_click` | Click on "Connect with Strava" | `placement`: `hero`, `retry` (after an error), `header` |
| `strava_connect_success` | Back from Strava, connected (`?strava=connected`) | `first_time` (a `wr_connected_before` flag in localStorage) |
| `strava_connect_error` | Back from Strava with an error (`?strava=error&reason=…`) | `reason`: `access_denied`, `missing_scope`, `state_mismatch`, `token_error`, `unknown` |
| `capacity_full` | Strava refused the token because the app reached its athlete limit (`?strava=full`) | `athlete_limit` (`STRAVA_ATHLETE_LIMIT`, default 10) |
| `strava_disconnect` | Disconnect finished (`?strava=disconnected`) | `placement`: `home` |
| `data_loaded` | First stats response (activity list ready) | `activity_count`, `activity_bucket`, `load_time_ms` (100 ms), `from_cache`, `has_heatmap` |
| `data_load_error` | Loading failed | `stage`: `activities`, `rate_limit`, `unknown` |
| `best_efforts_ready` | Every long run checked for best times | `processed_count`, `efforts_found` (0–4), `wait_seconds` (10 s) |
| `cards_view` | Cards shown, once per page load | `card_count` |
| `card_view` | A card stays on screen 1 s, once per card | `card_id`: `total`, `versus`, `rutas`, `promo`, `constancia`, `curiosos` |
| `promo_card_view` | The promo card stays on screen 1 s | `promo_id`: `we_runners_clubs` |
| `promo_card_click` | Click on the promo button | `promo_id`, `destination`: `w3runn3rs`, `link_domain` |
| `language_change` | ES ↔ EN in the header or the cards | `from`, `to` |
| `card_download`, `share` | Typed, not wired yet: they arrive with the share image | see `lib/analytics.ts` |

The Strava routes pass their result in `?strava=…`; `components/StravaEvents.tsx` sends the event once and removes the parameter with `history.replaceState`. `code` and `state` never reach a page.

To verify: `npm run dev`, open GA4 → Admin → DebugView, walk the flow (connect, cancel once in Strava, connect, cards, language, promo, disconnect) and check each event and its parameters. In DevTools → Network, filter `collect?v=2` and make sure no payload or `page_location` has Strava ids, `code`, `state` or names. Standard reports take 24–48 h.

## Strava button

Put the official "Connect with Strava" asset (Strava Brand Guidelines) at `apps/web/public/strava/btn_strava_connect_with_orange.svg`. Until then, the page shows a plain fallback button.
