import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";

// packages/shared holds code the app and the site both use. It sits outside this project, so Vite is told where
// it is and allowed to read it. On Vercel that needs "Include files outside the root directory" (on by default).
const shared = fileURLToPath(new URL("../../packages/shared", import.meta.url));

// Static output; clean URLs (/privacy) are served by Vercel's cleanUrls (see vercel.json).
export default defineConfig({
  site: "https://flashcards.chidiorji.com",
  trailingSlash: "never",
  build: { format: "file" },
  vite: {
    resolve: { alias: { "@flashcards/shared": `${shared}/src/index.ts` } },
    server: { fs: { allow: ["../.."] } },
  },
});
