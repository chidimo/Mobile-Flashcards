import {
  currentCard,
  isQuizDone,
  markCard,
  parseDeck,
  quizResult,
  readDeckFromHash,
  retryMissed,
  revealAnswer,
  startQuiz,
  type Deck,
  type QuizState,
} from "@flashcards/shared";

import { googleClientId } from "../lib/flashcards/config";
import { DriveError, listDecks } from "../lib/flashcards/drive";

const byId = <T extends HTMLElement>(id: string) => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el as T;
};

const setup = byId("setup");
const quiz = byId("quiz");
const resultBox = byId("result");
const textarea = byId<HTMLTextAreaElement>("deck-json");
const startBtn = byId<HTMLButtonElement>("start");
const setupStatus = byId("setup-status");
const titleEl = byId("quiz-title");
const progress = byId("quiz-progress");
const question = byId("quiz-question");
const hint = byId("quiz-hint");
const answer = byId("quiz-answer");
const revealBtn = byId<HTMLButtonElement>("reveal");
const knownBtn = byId<HTMLButtonElement>("known");
const missedBtn = byId<HTMLButtonElement>("missed");
const headline = byId("result-headline");
const detail = byId("result-detail");
const retryBtn = byId<HTMLButtonElement>("retry");
const restartBtn = byId<HTMLButtonElement>("restart");

const driveBtn = byId<HTMLButtonElement>("drive-load");
const driveDecks = byId("drive-decks");

let deck: Deck | null = null;
let state: QuizState | null = null;

const show = (section: "setup" | "quiz" | "result") => {
  setup.hidden = section !== "setup";
  quiz.hidden = section !== "quiz";
  resultBox.hidden = section !== "result";
};

/** Text only (textContent), so nothing in a deck can run as markup. */
const readText = () => {
  setupStatus.replaceChildren();
  deck = null;
  if (textarea.value.trim()) {
    const parsed = parseDeck(textarea.value);
    if (parsed.ok) {
      deck = parsed.deck;
    } else {
      setupStatus.className = "status status-error";
      setupStatus.textContent = parsed.errors.join(" ");
    }
  }
  startBtn.disabled = deck === null;
};

const render = () => {
  if (!deck || !state) return;
  if (isQuizDone(state)) {
    const r = quizResult(state);
    headline.textContent = r.passed ? "Passed" : "Not yet";
    detail.textContent = `${r.known} of ${r.total} known (${r.percent}%). Pass mark ${state.passMark}%.`;
    retryBtn.hidden = state.missed.length === 0;
    show("result");
    return;
  }
  const card = currentCard(state);
  if (!card) return;
  titleEl.textContent = deck.title;
  progress.textContent = `Card ${state.index + 1} of ${state.cards.length}`;
  question.textContent = card.question;
  hint.textContent = card.hint ? `Hint: ${card.hint}` : "";
  hint.hidden = !card.hint || state.revealed;
  answer.textContent = card.answer;
  answer.hidden = !state.revealed;
  revealBtn.hidden = state.revealed;
  knownBtn.hidden = !state.revealed;
  missedBtn.hidden = !state.revealed;
  show("quiz");
};

const begin = () => {
  if (!deck) return;
  state = startQuiz(deck.questions, deck.passMark);
  render();
};

const say = (text: string, kind: "info" | "error") => {
  setupStatus.className = `status status-${kind}`;
  setupStatus.textContent = text;
};

driveBtn.addEventListener("click", async () => {
  driveBtn.disabled = true;
  driveDecks.replaceChildren();
  driveDecks.hidden = true;
  setupStatus.replaceChildren();
  try {
    const decks = await listDecks(googleClientId);
    if (decks.length === 0) {
      say("No quizzes found in your Drive folder yet.", "info");
      return;
    }
    for (const d of decks) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "button button-line";
      b.textContent = `${d.title} (${d.questions.length})`;
      b.addEventListener("click", () => {
        deck = d;
        driveDecks.hidden = true;
        begin();
      });
      driveDecks.append(b);
    }
    driveDecks.hidden = false;
  } catch (e) {
    if (e instanceof DriveError && e.kind === "cancelled") return;
    say(
      e instanceof DriveError ? e.message : "Couldn't load from Drive.",
      "error",
    );
  } finally {
    driveBtn.disabled = false;
  }
});

textarea.addEventListener("input", readText);
startBtn.addEventListener("click", begin);
revealBtn.addEventListener("click", () => {
  if (state) state = revealAnswer(state);
  render();
});
knownBtn.addEventListener("click", () => {
  if (state) state = markCard(state, true);
  render();
});
missedBtn.addEventListener("click", () => {
  if (state) state = markCard(state, false);
  render();
});
retryBtn.addEventListener("click", () => {
  if (state) state = retryMissed(state);
  render();
});
restartBtn.addEventListener("click", () => {
  state = null;
  show("setup");
});

const linked = readDeckFromHash(location.hash);
if (linked) {
  textarea.value = linked;
  history.replaceState(null, "", location.pathname);
}
readText();
if (linked && deck) begin();
