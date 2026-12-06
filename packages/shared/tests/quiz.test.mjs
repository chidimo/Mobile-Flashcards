import assert from "node:assert/strict";
import test from "node:test";
import {
  currentCard,
  isQuizDone,
  markCard,
  quizResult,
  retryMissed,
  revealAnswer,
  startQuiz,
} from "../src/quiz.ts";

const cards = ["a", "b", "c", "d"].map((x) => ({
  question: x,
  answer: x.toUpperCase(),
}));
const noShuffle = () => 0.999999; // keeps the order

test("a card must be revealed before it can be marked", () => {
  const s = startQuiz(cards, 70, noShuffle);
  assert.equal(markCard(s, true), s);
  assert.equal(markCard(revealAnswer(s), true).index, 1);
});

test("known and missed cards are counted and the quiz ends", () => {
  let s = startQuiz(cards, 70, noShuffle);
  for (const known of [true, false, true, true]) {
    s = markCard(revealAnswer(s), known);
  }
  assert.ok(isQuizDone(s));
  assert.equal(currentCard(s), null);
  assert.deepEqual(quizResult(s), {
    known: 3,
    total: 4,
    percent: 75,
    passed: true,
  });
  assert.deepEqual(
    s.missed.map((c) => c.question),
    ["b"],
  );
});

test("the pass mark decides passed", () => {
  let s = startQuiz(cards, 80, noShuffle);
  for (const known of [true, false, true, true])
    s = markCard(revealAnswer(s), known);
  assert.equal(quizResult(s).passed, false);
});

test("retry runs only the missed cards", () => {
  let s = startQuiz(cards, 70, noShuffle);
  for (const known of [false, true, false, true])
    s = markCard(revealAnswer(s), known);
  const again = retryMissed(s, noShuffle);
  assert.deepEqual(
    again.cards.map((c) => c.question),
    ["a", "c"],
  );
  assert.equal(again.known, 0);
  assert.equal(again.index, 0);
});

test("shuffling keeps every card and doesn't change the input", () => {
  const s = startQuiz(cards, 70, () => 0);
  assert.equal(s.cards.length, 4);
  assert.deepEqual(
    cards.map((c) => c.question),
    ["a", "b", "c", "d"],
  );
  assert.deepEqual(s.cards.map((c) => c.question).sort(), ["a", "b", "c", "d"]);
});

test("an empty quiz is done with 0%", () => {
  const s = startQuiz([], 70);
  assert.ok(isQuizDone(s));
  assert.equal(quizResult(s).percent, 0);
});
