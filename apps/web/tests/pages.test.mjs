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

test("the Google Play link opens in a new tab, safely", () => {
  const tag = page("index.html").match(
    /<a[^>]*href="https:\/\/play\.google\.com[^"]*"[^>]*>/,
  );
  assert.ok(tag, "the Play link is missing");
  assert.match(tag[0], /target="_blank"/);
  assert.match(tag[0], /rel="noopener noreferrer"/);
});

test("the home page has the support links, opening safely, in neutral words", () => {
  const html = page("index.html");
  for (const url of [
    "https://buymeacoffee.com/chidimo",
    "https://buymeamalt.com/@chidimo",
  ]) {
    const tag = html.match(
      new RegExp(
        `<a[^>]*href="${url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^>]*>`,
      ),
    );
    assert.ok(tag, `${url} is missing`);
    assert.match(tag[0], /target="_blank"/);
    assert.match(tag[0], /rel="noopener noreferrer"/);
  }
  for (const logo of ["buymeacoffee.png", "buymeamalt.svg"]) {
    assert.match(
      html,
      new RegExp(`<img src="/images/support/${logo}" alt=""`),
      `${logo} is missing`,
    );
  }
  assert.match(html, /id="support"/);
  assert.match(html, /href="\/#support"/, "the footer links to the section");
  assert.doesNotMatch(html, /donat/i, "the page says support, not donate");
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

test("the deck maker is built, linked from the home page and the policy, and in the sitemap", () => {
  const make = page("make.html");
  assert.match(
    make,
    /<title>Make a Mobile Flashcards deck from a page you read<\/title>/,
  );
  assert.match(make, /id="deck-json"/);
  assert.match(make, /First ask me for the link to the page or its text/);
  assert.doesNotMatch(
    make,
    /paste the page text here/,
    "the prompt asks for the page; it has no placeholder to fill in",
  );
  assert.match(
    make,
    /rel="canonical" href="https:\/\/flashcards\.chidiorji\.com\/make"/,
  );
  assert.match(
    make,
    /<script type="module" src="\/_astro\//,
    "the page script is an external file",
  );
  assert.doesNotMatch(
    make,
    /<script>[^<]/,
    "no inline scripts, so the CSP can stay strict",
  );
  assert.match(page("index.html"), /href="\/make"/);
  assert.match(page("privacy.html"), /href="\/make"/);
  assert.match(page("sitemap.xml"), /flashcards\.chidiorji\.com\/make</);
});

test("the CSP for /make and /quiz allows exactly what Google sign-in and Drive need", () => {
  const config = JSON.parse(
    readFileSync(new URL("../vercel.json", import.meta.url), "utf8"),
  );
  const rule = config.headers.find((h) => h.source === "/(make|quiz)");
  const csp = rule.headers.find(
    (h) => h.key === "Content-Security-Policy",
  ).value;
  assert.match(csp, /script-src 'self' https:\/\/accounts\.google\.com/);
  assert.match(csp, /connect-src [^;]*https:\/\/www\.googleapis\.com/);
  assert.match(csp, /frame-src https:\/\/accounts\.google\.com/);
  assert.match(csp, /frame-ancestors 'none'/);
});

test("the home page has no screenshots section", () => {
  const html = page("index.html");
  assert.doesNotMatch(html, /Screenshots/);
  assert.doesNotMatch(html, /images\/flashcards\/(light|dark)/);
});

test("no page has a 'Back to' link: the header logo already goes home", () => {
  for (const name of ["index.html", "privacy.html", "make.html"]) {
    const html = page(name);
    assert.doesNotMatch(html, /Back to/, `${name} still has a Back to link`);
    assert.match(html, /class="brand" href="\/"/);
  }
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
  for (const name of ["index.html", "privacy.html", "make.html"]) {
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

test("the quiz page is built and says it stores nothing", () => {
  const html = page("quiz.html");
  assert.match(html, /<title>Take a Mobile Flashcards quiz/);
  assert.match(html, /Nothing is\s+uploaded or saved/);
  assert.match(
    page("index.html"),
    /href="\/quiz"/,
    "linked from the home page",
  );
});

test("the quiz page can load decks from Google Drive", () => {
  assert.match(page("quiz.html"), /id="drive-load"/);
  assert.match(page("quiz.html"), /Load from Google Drive/);
});

test("the quiz page has no deck input: decks come from the maker or Drive", () => {
  assert.doesNotMatch(page("quiz.html"), /<textarea/);
});
