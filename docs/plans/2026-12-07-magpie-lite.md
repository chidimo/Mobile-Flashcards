# Magpie lite: the Library, links and notes inside the app

Created: 2026-12-07

Status: **Being built, one PR to dev, iterating.** This replaces the server-based design in `2026-12-07-magpie-proposal.md` for now: no database, no API, no hosting. Everything stays on the phone.

## What it does

1. **Save** a pasted link or a note. A link fetches its preview (title, description, picture, site) the way WhatsApp does, and is saved with it.
2. **Organise**: long-press an item to put it in a **group** and add **tags**. The list can be filtered by one group and/or one tag.
3. **Read** a link in an in-app web view.
4. **Make a quiz** from a page (long-press menu, or the button in the reader). An LLM turns the page text into a deck, which lands in the person's decks like any imported deck.

## Choices

- **Storage:** on the phone through `lib/work-with-storage.ts`, in its own key (`magpieStore`), separate from decks so backup and sync are untouched. Syncing saved items is a later question.
- **Preview fetch:** a plain `fetch` of the page, reading Open Graph and Twitter tags, sent as a link-preview bot (as WhatsApp does) so sites return them. Failure leaves the bare link; nothing blocks saving.
- **Reader:** `react-native-webview`. The page text for the quiz comes from the loaded page, so pages that need JavaScript still work. From the list (no page loaded) the text comes from a plain fetch with tags stripped.
- **LLM:** bring your own provider and key (OpenAI, Anthropic or Google). The key is kept in secure storage on the device and sent only to the chosen provider. The model name is editable. The reply is checked with the same `parseDeck` the website uses, so a bad answer gives a readable error, not a broken deck.
- **Off until set up:** with no key, "Make a quiz" says where to add one. Saving, grouping, tags and reading need no key.

## Not in this PR (next iterations)

- Long-press inside the reader page (a floating button opens the same menu for now).
- Screenshots, video, share-sheet capture from other apps, search by content, resurfacing (the full Magpie plan).
- Syncing saved items across devices.
- Privacy policy and Play data-safety wording for the new network use: links are fetched from the person's phone, and page text goes to the provider they choose. Needs a line before release.

## Files

- `apps/mobile/lib/magpie/` pure logic with tests: `items.ts`, `metadata.ts`, `llm.ts`, `quiz.ts`.
- `apps/mobile/context/magpie-context.tsx` storage and actions.
- `apps/mobile/components/magpie/` inbox, item sheet; `app/(tabs)/magpie.tsx`, `app/reader.tsx`; settings section for the AI provider.
