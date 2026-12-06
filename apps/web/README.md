# Mobile Flashcards website

The public home page and privacy policy for the app, at https://flashcards.chidiorji.com. Static Astro site, plain CSS, no client-side JavaScript.

```bash
yarn --cwd apps/web install
yarn web:dev        # http://localhost:4321
yarn web:build      # writes apps/web/dist
yarn web:test       # checks the built pages (run after web:build)
yarn web:typecheck
```

## Pages

- `src/pages/index.astro`: the home page.
- `src/pages/privacy.md`: the privacy policy (Markdown). Update the dates at the top when it changes.
- `src/pages/404.astro`: not found.
- `public/`: images, favicon, `robots.txt` and `sitemap.xml` (add a page to the sitemap by hand).

## Deploying on Vercel

1. Import the GitHub repo as a new project and set **Root Directory** to `apps/web` (framework: Astro, build `astro build`, output `dist`).
2. Production branch: `main`. Like olamma, `vercel.json` makes Vercel deploy only on `main` (`git.deploymentEnabled` plus an `ignoreCommand` that skips every other branch), so merging a PR into `dev` deploys nothing. Leave the dashboard's Ignored Build Step empty: `vercel.json` overrides it.
3. The repo must be connected under Settings → Git, and the Vercel GitHub app needs access to this repository (GitHub → Settings → Applications → Vercel → Repository access). A working connection shows as a "Vercel" status on commits to `main`.
4. Settings → Domains: add `flashcards.chidiorji.com`, then at the DNS provider add a `CNAME` for `flashcards` to the target Vercel shows (usually `cname.vercel-dns.com`).
5. `vercel.json` turns on clean URLs (`/privacy`) and basic security headers.

## Notes

- The "Make a deck" button on the home page links to the deck maker that still lives on the portfolio (`chidiorji.com/applications/flashcards/make`). Move it here when the tool is rebuilt.
- `package.json` pins `undici` with `resolutions` so installs work on Node 22.14 (the version the app builds use).
