# Mobile Flashcards website

The public home page and privacy policy for the app, at https://flashcards.chidiorji.com. Static Astro site, plain CSS, no client-side JavaScript.

```bash
yarn --cwd apps/web install
yarn web:dev        # http://localhost:4321
yarn web:build      # writes apps/web/dist
yarn web:test       # checks the built pages and the deck logic (run after web:build)
yarn web:typecheck
```

## Pages

- `src/pages/index.astro`: the home page.
- `src/pages/privacy.md`: the privacy policy (Markdown). Update the dates at the top when it changes.
- `src/pages/make.astro`: the deck maker.
- `src/pages/404.astro`: not found.
- `public/`: images, favicon, `robots.txt` and `sitemap.xml` (add a page to the sitemap by hand).

## Deploying on Vercel

1. Import the GitHub repo as a new project and set **Root Directory** to `apps/web` (framework: Astro, build `astro build`, output `dist`).
2. Production branch: `main`. Like olamma, `vercel.json` makes Vercel deploy only on `main` (`git.deploymentEnabled` plus an `ignoreCommand` that skips every other branch), so merging a PR into `dev` deploys nothing. Leave the dashboard's Ignored Build Step empty: `vercel.json` overrides it.
3. The repo must be connected under Settings → Git, and the Vercel GitHub app needs access to this repository (GitHub → Settings → Applications → Vercel → Repository access). A working connection shows as a "Vercel" status on commits to `main`.
4. Settings → Domains: add `flashcards.chidiorji.com`, then at the DNS provider add a `CNAME` for `flashcards` to the target Vercel shows (usually `cname.vercel-dns.com`).
5. `vercel.json` turns on clean URLs (`/privacy`) and basic security headers.

## Using `packages/shared`

The deck-maker prompts come from `packages/shared` (`@flashcards/shared`), which is outside `apps/web`. `astro.config.mjs` aliases it and lets Vite read it. Because Vercel's root directory is `apps/web`, the build can only see `packages/shared` while **Settings → General → Root Directory → "Include files outside the root directory in the Build Step"** is on (it is by default). Switch it off and the Vercel build fails with "cannot resolve @flashcards/shared". Nothing from the shared package is needed at run time: it is bundled into the page script at build.

## Notes

- `/make` is the deck maker: a prompt to copy, a box for the AI's JSON, and a button that signs in with Google (token in memory only) and saves the deck into the app's hidden Drive folder. The logic is in `src/lib/flashcards/` and the page script in `src/scripts/make.ts`. Add the site's origins (`https://flashcards.chidiorji.com`, and `http://localhost:4321` for development) as Authorized JavaScript origins on the Web OAuth client in Google Cloud. The Web client ID is public and set in `src/lib/flashcards/config.ts` (override with `PUBLIC_GOOGLE_WEB_CLIENT_ID`).
- `package.json` pins `undici` with `resolutions` so installs work on Node 22.14 (the version the app builds use).
