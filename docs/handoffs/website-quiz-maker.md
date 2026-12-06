# Plan: "Make a deck from what you read" on chidiorji.com

For the agent working in the **portfolio website's repository**. It builds on `website-flashcards-pages.md` (homepage and privacy policy at `/applications/flashcards`, already started). Read both. Where they disagree, this plan wins.

## The flow we are building

1. I finish reading a page on my PC.
2. On `/applications/flashcards/make` I copy a ready-made **prompt** and paste it, with the page's text or URL, into my LLM chat (ChatGPT, Claude, etc.).
3. The LLM answers with a **deck as JSON**.
4. I paste that JSON into the page. The page checks it and shows a preview (title, number of cards, first few questions).
5. I press **Send to my Mobile Flashcards app**. The page signs me in with Google and saves the deck into my **Google Drive app folder**.
6. Next time the app syncs on my phone (on open, or from the sync dot in the header) the deck appears.

Fallbacks when I don't want Drive, or Drive isn't connected in the app: **Download .json** and **Copy JSON** (the app can import both).

## Why Google Drive is the bridge

The app (1.5.0+) already syncs decks through a hidden folder in the person's own Google Drive (`appDataFolder`, scope `https://www.googleapis.com/auth/drive.appdata`). It watches that folder for files named `deck-<id>.json`. If the website writes a correctly formed file there, the app downloads it like a deck made on another device. No server, no accounts, no extra permissions.

**The one thing to prove first (Phase 0):** the app's Drive folder is tied to the Google Cloud project that owns the OAuth client. The website must use a Web OAuth client from the **same project** as the app's. Google's docs say app data is private to the app (project), not to one client, but this has not been tried with a browser plus a phone. The spike below settles it before anything else is built.

## Phases

### Phase 0: spike (do this first, one afternoon)

Goal: from a plain HTML page on `http://localhost:3000`, write one deck file into the app folder and see it on the phone.

1. The owner adds `http://localhost:3000` (and later `https://chidiorji.com`) under **Authorized JavaScript origins** of the existing **Web** OAuth client in the Mobile Flashcards Google Cloud project (project number `822989325095`). The client ID is in the app repo's `.env` as `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`; the owner will give it to you. It is public (it ships in the app), so it can live in the website's config.
2. Load Google Identity Services: `<script src="https://accounts.google.com/gsi/client" async></script>`.
3. On a button click: `google.accounts.oauth2.initTokenClient({ client_id, scope: "https://www.googleapis.com/auth/drive.appdata", callback })`, then `requestAccessToken()`. Keep the access token **in memory only**.
4. With the token, upload one file to the app folder (multipart upload, `parents: ["appDataFolder"]`, name `deck-<uuid>.json`, content as in "File format" below).
5. List the folder to confirm: `GET https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&fields=files(id,name)`.
6. Owner opens the app (signed into the same Google account with sync on) and checks the deck appears.

**Pass:** the deck shows up in the app after a sync. **Fail:** the file uploads but the app never sees it. If it fails, stop and report: the folder is per client, and the plan changes (see "If the spike fails").

### Phase 1: the page and the prompt

Route `/applications/flashcards/make`, linked from a prominent button on the homepage ("Make a deck from a page you read"). One page, four numbered steps in this order, each a card:

1. **Copy the prompt** (button "Copy prompt", shows "Copied"). Two tabs:
   - **From a page I read** (default). Prompt below.
   - **From a conversation** (the app's built-in prompt).
2. **Paste it into your AI chat** with the page. Short instructions: "Paste the page's text, or its link if your AI can open links. Ask it to attach the result as a `.json` file or paste it in a code block."
3. **Paste the result here**: a large textarea plus a "Choose file" button (`.json`).
4. **Preview and send**: shows the deck's title, pass mark, number of cards and the first three questions (rendered as plain text). Buttons: **Send to my app** (primary), **Download .json**, **Copy JSON**.

#### Prompt: "From a page I read"

````text
I've just read the page below. Turn it into a flashcard deck and generate it as a downloadable file named [topic-name].json (lowercase, hyphens).

Make 25-30 cards that test understanding, not just recall. If the topic is technical, mix theory with code: about half the cards should show code ("what does this do?", "spot the bug", "which property or function?") and the rest should cover concepts and why things work.

File shape: {"id", "title", "passMark" (1-100), "questions": [{"id", "question", "answer", "hint" (optional)}]}. Valid JSON only. Every "id" is a unique UUID v4. "question", "answer" and "hint" are Markdown; put code in fenced blocks that name the language (```css, ```js).

The page:
[paste the page text here, or its link]
````

#### Prompt: "From a conversation" (copy exactly; it is the app's own prompt)

````text
Turn what we've discussed into a flashcard deck and generate it as a downloadable file named [topic-name].json (lowercase, hyphens).

Make 25-30 cards that test understanding, not just recall. If the topic is technical, mix theory with code: about half the cards should show code ("what does this do?", "spot the bug", "which property or function?") and the rest should cover concepts and why things work.

File shape: {"id", "title", "passMark" (1-100), "questions": [{"id", "question", "answer", "hint" (optional)}]}. Valid JSON only. Every "id" is a unique UUID v4. "question", "answer" and "hint" are Markdown; put code in fenced blocks that name the language (```css, ```js).
````

Keep both prompts in **one constants file** so they can be updated in one place. The "file shape" sentence must always match what the app accepts.

### Phase 2: read the LLM's answer safely

LLM answers are messy. Accept all of these and recover:

- JSON wrapped in a Markdown code fence (` ```json … ``` `), or with text before and after: take from the first `{` to the last `}`.
- A byte-order mark at the start.
- **Curly quotes** (`“ ” ‘ ’`) from chat apps: if parsing fails, replace them with straight quotes and try again.
- A `passMark` given as a string (`"70"`): convert to a number.

Validate (reject with a plain-language message that says what is wrong and where):

- `title`: non-empty string. `passMark`: number 1-100.
- `questions`: non-empty array; each item has non-empty string `question` and `answer`; `hint` optional string.
- Ids: `id` of the deck and of each question must be a UUID **v4**. If one is missing or not a valid v4, generate a fresh one with `crypto.randomUUID()` (do not reject).
- Show a warning, not an error, if there are fewer than 5 or more than 100 cards.

Everything runs in the browser. The pasted text is never sent anywhere except, at step 5, as a deck file to the person's own Drive.

### Phase 3: send to Drive

When "Send to my app" is pressed:

1. Build the file (format below) with `addedOn` and every `updatedAt` set to the current time (ISO 8601, e.g. `new Date().toISOString()`), `scores: []`.
2. Request a token (GIS token client, scope `drive.appdata`). If the person closes the popup, show "Sign-in was cancelled" and keep the pasted deck.
3. List the app folder; if `deck-<id>.json` already exists, **update** it (`PATCH` upload) instead of creating a second one. Otherwise create it (multipart upload with `parents: ["appDataFolder"]`).
4. Success message: "Sent. Open Mobile Flashcards on your phone; the deck appears after the next sync (it syncs when you open the app, or tap the dot at the top right)." Include the title and card count.
5. Errors: 401/403 (token or scope refused) → "Allow access to the app's hidden Drive folder and try again"; network → keep the deck and offer retry; 429/5xx → retry up to 3 times with backoff.
6. A small **Disconnect** link revokes the token (`google.accounts.oauth2.revoke(token)`) and clears it from memory.

No cookies, no local storage of the token, no analytics. Add a `Content-Security-Policy` that allows only the site itself and `accounts.google.com` / `apis.google.com` / `www.googleapis.com`, if the site supports setting headers.

### Phase 4: polish, privacy, release

- Update the privacy policy (see `website-flashcards-pages.md`): add a section "Web deck maker": signing in happens in your browser; the access token is kept in memory and never stored; the deck goes from your browser straight to your own Drive; nothing is sent to the developer; the pasted text never leaves your browser. Keep the Google "Limited Use" statement.
- Homepage: add the "Make a deck from a page you read" button and one sentence on the flow.
- Mobile layout: the page must work at 390 px, although the main use is on a PC.
- Keyboard and screen-reader basics: labelled textarea, real buttons, visible focus, status messages in an `aria-live` region.

## File format the page must write

One file per deck, named `deck-<deck id>.json`, UTF-8 JSON. This is exactly what the app reads (`schemaVersion` 1):

```json
{
  "schemaVersion": 1,
  "id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "title": "CSS Flexbox",
  "passMark": 70,
  "addedOn": "2026-12-06T10:00:00.000Z",
  "updatedAt": "2026-12-06T10:00:00.000Z",
  "questions": [
    {
      "id": "3d594650-3436-4c3b-8f0e-1a2b3c4d5e6f",
      "question": "What does `gap` do in a flex container?",
      "answer": "Adds space between flex items.",
      "hint": "Think spacing.",
      "updatedAt": "2026-12-06T10:00:00.000Z"
    }
  ],
  "scores": []
}
```

Rules the app enforces: `schemaVersion` must be exactly `1` (a file with a different version is ignored, never overwritten); every `updatedAt` and `addedOn` is an ISO date string; `hint` may be left out; `scores` is an array (empty for a new deck); ids are strings (use UUID v4). Do not add other fields to the deck or the questions.

## Color scheme

The make page, the homepage and the privacy page share **one scoped theme that is different from the rest of the portfolio**: the app's own look (violet on near-black). Put the colours in CSS variables under a wrapper (for example `[data-theme="flashcards"]`) on these pages only, so nothing leaks to the rest of the site. Support dark (default) and light via `prefers-color-scheme`.

| Token                        | Dark      | Light     |
| ---------------------------- | --------- | --------- |
| Page background              | `#0b0914` | `#f7f6fc` |
| Card / surface               | `#100e1d` | `#ffffff` |
| Raised surface               | `#1b1830` | `#f1edff` |
| Border                       | `#2c2848` | `#e7e4f3` |
| Primary (buttons, links)     | `#7c5cff` | `#6a45f5` |
| Primary hover / text on dark | `#9a7fff` | `#5632d6` |
| Text                         | `#f1edff` | `#17142b` |
| Muted text                   | `#a9a3c9` | `#6b6785` |
| Success                      | `#34d399` | `#059669` |
| Error                        | `#f87171` | `#dc2626` |

Check contrast (WCAG AA) for text on every surface; adjust the muted text colours if needed. Rounded cards (about 16 px radius), generous spacing, the app icon at the top of the homepage (`assets/images/icon.png` in the app repo; the owner will supply it).

## If the spike fails

The app folder is per client, so a browser client can't see the app's files. Fall back to these options, in order:

1. Ship the page with **Download .json** and **Copy JSON** only; the app already imports both (Settings or the menu → Import deck → "Choose file" or "Paste from clipboard"). Say clearly on the page how to import.
2. Report to the owner that a small app-side change is needed (for example a shareable import link) before Drive can be the bridge.

## How to work

1. Inspect the repo first (framework, routing, styling, how `/applications/flashcards` was built). Follow its conventions; add no libraries beyond what is needed (no Google SDK is needed: use the GIS script and `fetch`).
2. Do Phase 0 first and report the result before building the rest.
3. New branch. Run the site's formatter, linter, tests, build. Write tests for the pure parts: the tolerant JSON reader, the validator and the file builder (fenced JSON, curly quotes, string passMark, missing ids, empty questions, wrong `schemaVersion` never produced).
4. **Do not deploy and do not merge.** Open a PR or leave the branch, and report what you changed, how you checked it, and open questions.

## Acceptance tests (manual, owner runs them)

1. Prompt: copy "From a page I read", paste into an LLM with a real article, get a JSON file or code block back.
2. Paste the LLM's answer (with its code fence) into the page: preview shows title, count and first three questions.
3. Paste broken JSON, and JSON with an empty `questions` array: clear, specific error messages, nothing sent.
4. Press **Send to my app**, approve the Google popup: success message; the file exists in the app folder.
5. Open the phone app (sync on, same Google account): the deck appears after a sync; its cards render, code blocks included.
6. Send the **same deck again**: the existing deck is updated, not duplicated.
7. Cancel the Google popup: friendly message, the pasted deck is still there.
8. **Download .json** and **Copy JSON** each import into the app through its import screen.
9. The page looks right at 390 px and on desktop, in dark and light, and the colour scheme does not appear anywhere else on the site.

## Owner to-do before this works end to end

- Add `http://localhost:3000` and `https://chidiorji.com` as Authorized JavaScript origins on the **Web** OAuth client.
- Merge and release app 1.5.0 (sync) so the phone side exists; the release PR is open.
- Keep the Google consent screen in **Testing** with yourself as a test user while building; publish it before anyone else uses the page.
- Supply the client ID and the app icon to the agent.
