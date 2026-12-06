import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

// Run after `astro build`: these check the files Google and the stores read.
const page = (name) => {
  const path = new URL(`../dist/${name}`, import.meta.url);
  assert.ok(existsSync(path), `${name} was not built; run the build first`);
  return readFileSync(path, "utf8");
};

test("the home page names the app, links to Play and to the privacy policy", () => {
  const html = page("index.html");
  assert.match(html, /<title>Mobile Flashcards<\/title>/);
  assert.match(
    html,
    /play\.google\.com\/store\/apps\/details\?id=com\.chidimo\.mobileflashcards/,
  );
  assert.match(html, /href="\/privacy"/);
  assert.match(
    html,
    /rel="canonical" href="https:\/\/flashcards\.chidiorji\.com\/?"/,
  );
});

test("the privacy policy covers sync, deleting data and Google's Limited Use statement", () => {
  const html = page("privacy.html");
  assert.match(html, /<title>Mobile Flashcards Privacy Policy<\/title>/);
  assert.match(html, /drive\.appdata/);
  assert.match(html, /Delete synced data/);
  assert.match(html, /Limited Use requirements/);
  assert.match(
    html,
    /rel="canonical" href="https:\/\/flashcards\.chidiorji\.com\/privacy"/,
  );
});

test("there is a 404 page, a sitemap and a robots file", () => {
  assert.match(page("404.html"), /Page not found/);
  assert.match(page("sitemap.xml"), /flashcards\.chidiorji\.com\/privacy/);
  assert.match(
    page("robots.txt"),
    /Sitemap: https:\/\/flashcards\.chidiorji\.com\/sitemap\.xml/,
  );
});

test("every image the pages use exists", () => {
  for (const name of ["index.html", "privacy.html"]) {
    const html = page(name);
    for (const [, src] of html.matchAll(
      /(?:src|href)="(\/[^"#?]+\.(?:png|jpg))"/g,
    )) {
      assert.ok(
        existsSync(new URL(`../dist${src}`, import.meta.url)),
        `${src} is missing`,
      );
    }
  }
});
