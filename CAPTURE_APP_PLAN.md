# Magpie — a personal capture inbox

Magpie collects shiny things: links, screenshots, videos and notes, saved from any device in two taps, then findable by what they _contain_, not by when you saved them.

## Problem

Capture is currently split across WhatsApp-to-self (mobile links, screenshots, videos) and Google Keep (YouTube links from the tablet). Capture is fast but retrieval is bad: nothing is searchable by content, nothing resurfaces, and it's spread over two apps.

## Goals

1. **Capture in ≤2 taps** from the Android share sheet (links, images, video, text). This is the make-or-break requirement.
2. **Search by meaning and content**: OCR/caption screenshots, unfurl links, embed everything.
3. **One inbox** for all devices (phone, tablet, desktop).
4. **Resurface**: a gentle daily or weekly "remember this?" so the inbox isn't a graveyard.

## Non-goals (v1)

- Multi-user, sharing, collaboration.
- Native iOS app (PWAs can't be share targets on iOS; add a Shortcut later if needed).
- Rich-text editing. Notes are plain text/markdown only.

## Stack (suggested; change freely)

| Layer    | Choice                                                         | Why                                                         |
| -------- | -------------------------------------------------------------- | ----------------------------------------------------------- |
| Frontend | React + Vite, installable PWA                                  | Web Share Target works for installed PWAs on Android Chrome |
| API      | Node + TypeScript (Hono or Fastify)                            | Typed end to end                                            |
| DB       | Postgres + pgvector, Kysely for queries                        | One store for metadata, full-text search and vectors        |
| Files    | S3-compatible bucket (Cloudflare R2 or Supabase Storage)       | Cheap, presigned uploads                                    |
| Jobs     | pg-boss (Postgres-backed queue)                                | No extra infra                                              |
| AI       | Vision-capable LLM for screenshots; embedding model for search | OCR + caption + tags in one call                            |
| Auth     | Single-user: passkey, or a long random token in the PWA        | No user system needed                                       |
| Hosting  | One small VPS or Fly.io                                        | Simple                                                      |

## Data model (v1)

```
items
  id uuid pk
  kind text            -- 'link' | 'image' | 'video' | 'text'
  url text null
  title text null
  note text null       -- text body or user note
  file_key text null   -- object storage key
  thumb_key text null
  source text          -- 'share-target' | 'manual' | 'import'
  status text          -- 'pending' | 'enriched' | 'failed'
  extracted_text text null   -- OCR / transcript / page text
  summary text null
  tags text[] default '{}'
  embedding vector(1536) null
  search tsvector      -- generated from title, note, extracted_text, summary, tags
  created_at timestamptz
  last_surfaced_at timestamptz null
  archived_at timestamptz null
```

Indexes: GIN on `search`, HNSW on `embedding`, btree on `created_at`.

## Phases

### Phase 0 — Skeleton (half a day)

- Monorepo (`apps/web`, `apps/api`, `packages/shared`), TypeScript, lint, formatting.
- Postgres via docker-compose, migrations, `items` table.
- Health-check endpoint, env config, a CI workflow that runs typecheck and tests.

**Done when:** `pnpm dev` starts web, API and DB, and a test inserts and reads an item.

### Phase 1 — Capture (the core; 1–2 days)

- Auth: single-user token or passkey.
- `POST /items` for link/text, and presigned-upload flow for image/video.
- PWA manifest with `share_target` (POST, multipart, accepts `text`, `url`, `title`, `files`).
- Service worker handles the share POST, shows an instant "Saved" confirmation, and queues the upload. It must **retry offline** and never lose a capture.
- Inbox view: reverse-chronological list, thumbnails, tap to open.
- Large video: chunked/resumable upload and a size limit with a clear error.

**Done when:** from Android Chrome with the PWA installed, sharing a YouTube link, a screenshot and a video from other apps each lands in the inbox, including after being shared with airplane mode on and then reconnecting.

### Phase 2 — Enrichment (1–2 days)

- pg-boss worker picks up `pending` items.
- **Links:** fetch OpenGraph/oEmbed for title, thumbnail and description (YouTube via oEmbed). Extract readable page text where possible. Handle failures and paywalls gracefully.
- **Images/screenshots:** send to a vision model for OCR text, a one-line caption and 3–6 tags.
- **Video:** thumbnail via ffmpeg. Transcripts are deferred; optional later.
- Generate the embedding from title + summary + extracted text + tags.
- Idempotent jobs, retries with backoff, `status` and error captured.

**Done when:** a saved screenshot of a recipe becomes searchable by words that appear inside the image, and a saved link shows a real title and thumbnail within about 30 seconds.

### Phase 3 — Search (1 day)

- Hybrid search: Postgres full-text rank plus vector similarity, combined (e.g. reciprocal rank fusion).
- Single search box, instant results, filters for kind and date.
- Small eval set: 20 saved items and queries, with expected hits, run as a test so ranking changes can be checked.

**Done when:** natural-language queries like "that pasta thing with the lemon" find the right item in the top 3 on the eval set.

### Phase 4 — Resurfacing and polish (1 day)

- Daily or weekly digest: N random unsurfaced items shown in the app (and optionally a push notification). Update `last_surfaced_at`.
- Archive, delete, edit note and tags.
- "Related items" on an item page via vector neighbours.

**Done when:** the digest shows older items and you can dismiss or archive them in one tap.

### Phase 5 — Migration (optional)

- Import Google Keep via Google Takeout (JSON).
- Import WhatsApp "export chat" (text file plus media) for the self-chat.
- Dedupe by URL and content hash.

## Key risks and decisions

- **Share-target reliability** is the main risk. Test early on a real device, since emulators hide problems. Tell the user to "Install app", not just bookmark.
- **iOS** can't be a share target as a PWA. If it matters later, build a Shortcut that posts to the API.
- **Video size and cost:** keep originals, but enrich only the thumbnail in v1.
- **AI cost:** one vision call per screenshot and one embedding per item is cheap at personal scale, but add a daily cap and cache by content hash.
- **Privacy:** this is personal data. Private bucket, signed URLs, token-protected API, encrypted backups, no third-party analytics. Review what is sent to AI providers.
- **Backups:** nightly `pg_dump` and bucket versioning, so the inbox doesn't become something you're afraid to trust.

## Working agreements for Claude Code

- Work phase by phase. Finish and verify each phase's "Done when" before starting the next.
- Write tests for API endpoints, enrichment jobs and the search eval set. Keep typecheck and tests green.
- Prefer small, boring dependencies. Ask before adding anything heavy.
- Keep a `docs/decisions.md` with short notes on any non-obvious choice.
- Do not commit secrets. Provide `.env.example`.
- Ask me when a decision is about product behaviour; decide yourself on implementation detail.

## First prompt to give Claude Code

> Read PLAN.md. Start with Phase 0 and Phase 1 only. Propose the repo structure and any changes to the suggested stack first, then wait for my go-ahead before generating code. When Phase 1 is done, give me exact steps to install the PWA on my Android phone and test the share sheet.
