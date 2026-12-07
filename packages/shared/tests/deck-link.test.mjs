import assert from "node:assert/strict";
import test from "node:test";
import { deckLink, readDeckFromHash } from "../src/deck-link.ts";

const PAGE = "https://flashcards.chidiorji.com/make";
const hashOf = (link) => link.slice(link.indexOf("#"));

test("a deck survives the trip through a link", () => {
  const json = JSON.stringify({
    title: "CSS Flexbox",
    passMark: 70,
    questions: [{ question: "q?", answer: "a" }],
  });
  const link = deckLink(PAGE, json);

  assert.ok(link.startsWith(`${PAGE}#deck=`));
  assert.equal(readDeckFromHash(hashOf(link)), json);
});

test("accents, emoji and code blocks come back unchanged", () => {
  const json = JSON.stringify({
    title: "Français ✓ 🧠",
    questions: [{ question: "```js\nconsole.log('é')\n```", answer: "日本語" }],
  });

  assert.equal(readDeckFromHash(hashOf(deckLink(PAGE, json))), json);
});

test("the link text is safe in a web address", () => {
  const link = deckLink(PAGE, "x".repeat(500) + "???>>>");
  assert.match(hashOf(link), /^#deck=[A-Za-z0-9_-]+$/);
});

test("a hash with no deck, a wrong prefix or damage gives null", () => {
  assert.equal(readDeckFromHash(""), null);
  assert.equal(readDeckFromHash("#other=abc"), null);
  assert.equal(readDeckFromHash("#deck=%%%not-base64"), null);
  assert.equal(
    readDeckFromHash("#deck=_w"),
    null,
    "bytes that are not valid text",
  );
});
