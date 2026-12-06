import { defineConfig } from "astro/config";

// Static output; clean URLs (/privacy) are served by Vercel's cleanUrls (see vercel.json).
export default defineConfig({
  site: "https://flashcards.chidiorji.com",
  trailingSlash: "never",
  build: { format: "file" },
});
