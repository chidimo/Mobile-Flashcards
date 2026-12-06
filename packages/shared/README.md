# @flashcards/shared

Code the app (`apps/mobile`) and the website (`apps/web`) both use. Plain TypeScript, no build step and no installed dependencies: each app imports it through a path alias (`@flashcards/shared` → `packages/shared/src/index.ts`), as olamma does.

- `src/prompts.ts`: the AI prompts for making a deck.

Add a file here only when both apps need it. Each app wires the alias itself: `apps/mobile` in `tsconfig.json`, `metro.config.js` and the Jest config; `apps/web` in `astro.config.mjs` and `tsconfig.json`.
