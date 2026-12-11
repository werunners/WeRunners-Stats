# CLAUDE.md — We Runners 2026 Stats

Yearly running stats from Strava for stats.w3runn3rs.com. Solo founder: Chaps.

- Repo: `github.com/werunners/…` (**public**, never commit secrets). Chaps commits as collaborator from `chapsMX`.
- Deploy: separate Vercel account (We Runners), not the one of www/app.w3runn3rs.com.
- Specs (local only, git-ignored): `specs/metricas-running-2026.md` is the source of truth for every number, brand and copy; `specs/fase-1-strava-datos-reales.md` is the current phase plan.

## How we work

- Talk to Chaps in Spanish (Mexican, informal, tú). Code, commits and comments in English.
- Confirm the approach before writing code. One change at a time.
- Never push to `main` without asking.

## Rules

- Product name is always "We Runners" + "2026 Stats". Never "Yearly", "Wrapped" or "W3Runn3rs" as visible copy (the domain stays stats.w3runn3rs.com).
- Strava data: tokens only in the encrypted cookie; no names, descriptions or coordinates in the aggregate; never send Strava data to an LLM (API agreement 5.3); fixed sentence templates.
- Units only change in `packages/core/src/format.ts` (ES = km/m/min·km, EN = mi/ft/min·mi). The aggregate is meters and seconds.
- Copy for runners: normal capitalization, full month and day names, no code-like notation.
- Brand tokens and Space Grotesk: spec §10.1 and `apps/web/lib/site.ts`.

## Commands

```bash
npm run dev        # http://localhost:3000, /debug in development only
npm test           # core tests, synthetic fixtures only (never real athlete data)
npm run typecheck
npm run strava:clear
```
