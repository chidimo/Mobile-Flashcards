# Magpie: proposal for where it lives and how it is built

Created: 2026-12-07

Status: **Proposal, waiting for your go-ahead.** No code yet. This answers the first prompt in `CAPTURE_APP_PLAN.md` (repo structure and stack changes first), with one extra question: you asked for Magpie as a tab in this app.

## The one thing to decide first: "a tab in this app"

Magpie needs a server (Postgres, file storage, a job queue, AI calls). Mobile Flashcards has none: it stores on the phone and syncs through the person's own Drive, Dropbox or OneDrive, and its privacy policy, Play data-safety form and Google verification all say so. A tab cannot remove the server; it can only be the front of it.

Three ways to do it:

|                                                     | What it is                                                                                                                                                   | Capture in 2 taps                              | Cost to this app                                                                                                           |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **A. PWA only** (the plan as written)               | Separate web app, installed from Chrome                                                                                                                      | Yes, on Android Chrome                         | None. Not in this app at all                                                                                               |
| **B. Tab in the app, off by default (recommended)** | A Magpie screen in `apps/mobile`, hidden until you enter your server address and token in settings. Android share sheet goes to the app. Same API as the PWA | Yes, and more reliable than a PWA share target | Native share-intent module, a new release, a privacy-policy line                                                           |
| **C. Tab in the app, always on**                    | Every user of the store app gets Magpie                                                                                                                      | Yes                                            | Breaks the "no server of ours" promise for everyone; new Play data-safety answers; Google re-verification. Not recommended |

**Recommendation: B, built in two steps.** First the API and a PWA inbox (so the data model, enrichment and search are proven on a real phone), then the in-app tab as a thin client over the same API. This also gives you the desktop and tablet inbox the plan asks for, which an Expo tab alone would not.

Why B is safe for the store app: with no server address entered, the tab does nothing and sends nothing, so the privacy policy and data-safety answers stay true. Switching it on is your own choice for your own server; the policy gets one sentence saying so.

## Repo structure

Same monorepo, same yarn-per-project pattern as today (no pnpm, no Nx):

```
apps/mobile        existing Expo app (later: Magpie tab)
apps/web           existing Astro site (unchanged)
apps/mcp           existing MCP server
apps/magpie-api    Node + TypeScript API, worker, migrations
apps/magpie-web    React + Vite PWA (inbox, search, share target)
packages/shared    existing; gains the Magpie request/response types
```

Root scripts follow the existing naming: `magpie-api:dev`, `magpie-web:dev`, `magpie:test`. CI, knip and prettier extend to the new folders the way `apps/mcp` did. `docker-compose.yml` for local Postgres sits in `apps/magpie-api`.

## Changes to the suggested stack

Everything in the plan stands except:

- **Package manager: yarn, not pnpm**, to match the repo. `pnpm dev` in the plan's "done when" becomes `yarn magpie:dev`.
- **Types shared through `@flashcards/shared`**, the existing no-build alias, so the API, the PWA and the Expo tab use one set of request types.
- **Hono** for the API (small, typed, runs on Node and on Fly).
- **Hosting: Fly.io plus a managed Postgres with pgvector** (or Supabase, which also gives the bucket). A single VPS is cheaper but you maintain backups. Your call; see questions.
- **Share-sheet capture in the app tab** uses `expo-share-intent` (config plugin, needs a dev build, not Expo Go). The PWA keeps `share_target` for the tablet and desktop.
- **Auth: a long random token** for v1 (stored in the PWA and in the app's secure storage). Passkeys later if wanted.
- Everything else (Kysely, pg-boss, R2, vision model for screenshots, hybrid search with reciprocal rank fusion) as in the plan.

## What gets built, in order

Phases as in `CAPTURE_APP_PLAN.md`; the first two, unchanged in content:

1. **Phase 0, skeleton:** `apps/magpie-api` and `apps/magpie-web`, Postgres in docker-compose, migration for `items`, health check, `.env.example`, CI job. Done when a test inserts and reads an item.
2. **Phase 1, capture:** token auth, `POST /items`, presigned uploads, PWA manifest with `share_target`, service-worker queue that retries offline, inbox list. Done when a YouTube link, a screenshot and a video shared from another Android app each land in the inbox, including after sharing in airplane mode.
3. **Then, only after Phase 1 works on your phone:** the Magpie tab in `apps/mobile` (settings: server address and token; share intent; inbox screen). It ships behind the "off until configured" rule above.
4. Phases 2 to 5 (enrichment, search, resurfacing, Google Keep and WhatsApp import) follow the plan.

I would stop after Phase 1 and the on-device test before starting enrichment, as the plan says.

## Risks specific to putting it beside this app

- **Release coupling:** the Expo tab ships with the store app's release train (version bump, Play review). The API and PWA do not, so most Magpie work can move faster than the app.
- **Play review:** an app that can send content to a user-entered server is fine, but the store listing and privacy policy need the one-sentence disclosure. I would write it when the tab is built, not before.
- **Personal data in a public repo:** Magpie holds your own links and screenshots. The repo stays code only; the data lives on your server and bucket, with the private-bucket, signed-URL and backup rules from the plan.
- **Scope creep on the app:** the mobile tab stays a thin client. Search, enrichment and ranking live in the API only.

## Questions for you

1. **A, B or C above?** I recommend B.
2. **Hosting:** Fly.io with managed Postgres and R2 (my pick), or Supabase for database and bucket, or a VPS you run?
3. **Is it OK to put the Magpie code in this repo** (public, as the other apps are), or should the API live in a private repo with only the Expo tab here?
4. **AI provider** for screenshots and embeddings: which one should I plan for, and is a daily cost cap of a few dollars fine?

Until you answer, I will not generate Magpie code.
