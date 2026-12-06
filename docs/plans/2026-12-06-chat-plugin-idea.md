# Idea: a ChatGPT and Claude plugin that makes decks for you

Created: 2026-12-06

Status: **Idea, to build later.** Nothing is built. This note keeps what we already worked out so it is not lost.

Goal: in a normal chat, say "make a Mobile Flashcards deck from this page" and the deck lands in your connected storage (Google Drive, Dropbox or OneDrive), then shows up in the app on the next sync. No pasting JSON, no copying prompts.

## Where we are today (the manual version)

- **The deck maker on the website** (`https://flashcards.chidiorji.com/make`) does the same job by hand: copy a prompt, paste it into any AI chat with the page, paste the JSON the AI returns, press Send, and the page writes the deck into your Google Drive app folder.
- **The app already syncs** one file per deck, `deck-<id>.json`, from the connected storage. Anything that writes a correct file there appears in the app. The exact file format is in `apps/mobile/lib/sync/remote-file.ts` and `docs/plans/2026-11-13-cloud-sync.md`; the website's builder is `apps/web/src/lib/flashcards/deck.ts`, and a shared fixture (`apps/mobile/lib/sync/__tests__/fixtures/web-deck-file.json`) keeps the two in step.
- **The AI prompts** live once in `packages/shared`.

A plugin is the same flow with the copy-and-paste steps removed: the AI calls a tool that validates the deck and saves it.

## What the plugin would be

One small **MCP server** (the open protocol both products use for tools) with a few tools:

- `create_deck(title, passMark, cards[])`: validate, then write `deck-<id>.json` to the person's storage. Returns the deck title and card count.
- Later, maybe `list_decks`, `add_cards(deckId, cards[])`, `archive_deck(deckId)`.

How each side uses it:

- **Claude**: add it as a custom connector (remote MCP server), or run it locally for Claude Desktop and Claude Code.
- **ChatGPT**: an app built with the Apps SDK, which is also MCP based. Needs the server to be reachable on the internet.

The AI does the thinking (turning the page or chat into cards); the tool only validates and saves. The validation and file-building code already exists in TypeScript (`deck.ts`) and is a good candidate to move into `packages/shared`, so the website, the plugin and the app tests all use one copy.

## The hard part: getting access to the person's storage

The website does it in the browser, with the person's own sign-in and a token that never leaves the page. A plugin runs somewhere else, so it needs its own way in:

1. **Hosted server with OAuth (needed for ChatGPT, works for Claude).** The person signs in to Google, Dropbox or OneDrive once through the plugin. The server stores a refresh token and writes files for them. Costs: we must host something and store tokens, which breaks the "no server of ours" rule. It also means updating the privacy policy and the Google branding and verification (storing refresh tokens on a server is a different story from the browser-only sign-in), and being careful about security.
2. **Local server on the person's computer (Claude Desktop and Claude Code only).** Run with one command; tokens stay on their machine; nothing hosted. ChatGPT cannot use it.
3. **Hand the deck back instead of saving it.** The tool returns a link to the website's deck maker with the deck filled in (or the JSON), and the person presses Send there. Nothing is stored by us. Simplest and safest, one extra click.

Suggested order: start with option 3 (an MCP tool that returns a ready-to-send deck), then option 2 for Claude, and only take on option 1 if the hosted route is really wanted.

## Things to decide

- Hosted or local? Is it acceptable to run a small server and hold tokens?
- Which storage first? Drive is the one the website already writes to.
- Who can use it: only you, or published for others (a published ChatGPT app and a public Claude connector each have review steps)?
- Does the plugin also read decks (for example "quiz me on my CSS deck"), or only create them?
- Security: scope each connection to the app's own folder only, validate every deck before saving, cap the size and number of cards, and never write anything but `deck-<uuid>.json`.
- Privacy policy and store forms need a new section the day any server holds a token.

## First steps when we pick this up

1. Move `parseDeck` and `buildDeckFile` into `packages/shared` and use them from the website.
2. Build a tiny local MCP server with `create_deck` that returns the validated deck and a link to the website's deck maker (option 3). Try it in Claude Desktop.
3. Add real saving to Drive (option 2) behind a sign-in on the local machine.
4. Decide on hosting before attempting the ChatGPT app.
