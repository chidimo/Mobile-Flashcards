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
const setupStatus = byId("setup-status");
const titleEl = byId("quiz-title");
const bar = byId("quiz-bar");
const barFill = byId("quiz-bar-fill");
const progress = byId("quiz-progress");
const question = byId("quiz-question");
const hint = byId("quiz-hint");
const answer = byId("quiz-answer");
const revealBtn = byId<HTMLButtonElement>("reveal");
const knownBtn = byId<HTMLButtonElement>("known");
const missedBtn = byId<HTMLButtonElement>("missed");
const quitBtn = byId<HTMLButtonElement>("quit");
const headline = byId("result-headline");
const detail = byId("result-detail");
const missedBox = byId("result-missed");
const missedList = byId("missed-list");
const retryBtn = byId<HTMLButtonElement>("retry");
const restartBtn = byId<HTMLButtonElement>("restart");
const backBtn = byId<HTMLButtonElement>("back");
const driveBtn = byId<HTMLButtonElement>("drive-load");
const driveDecks = byId("drive-decks");

let deck: Deck | null = null;
let state: QuizState | null = null;

const show = (section: "setup" | "quiz" | "result") => {
  setup.hidden = section !== "setup";
  quiz.hidden = section !== "quiz";
  resultBox.hidden = section !== "result";
};

/** Everything is set with textContent, so nothing in a deck can run as markup. */
const say = (text: string, kind: "info" | "error") => {
  setupStatus.className = `status status-${kind}`;
  setupStatus.textContent = text;
};

const renderMissed = () => {
  missedList.replaceChildren();
  const cards = state?.missed ?? [];
  for (const card of cards) {
    const item = document.createElement("li");
    const q = document.createElement("span");
    q.className = "strong";
    q.textContent = card.question;
    const a = document.createElement("span");
    a.className = "muted";
    a.textContent = card.answer;
    item.append(q, a);
    missedList.append(item);
  }
  missedBox.hidden = cards.length === 0;
};

const render = () => {
  if (!deck || !state) return;
  if (isQuizDone(state)) {
    const r = quizResult(state);
    headline.textContent = r.passed ? "Passed" : "Not yet";
    detail.textContent = `${r.known} of ${r.total} known (${r.percent}%). Pass mark ${state.passMark}%.`;
    retryBtn.hidden = state.missed.length === 0;
    renderMissed();
    show("result");
    (retryBtn.hidden ? restartBtn : retryBtn).focus();
    return;
  }
  const card = currentCard(state);
  if (!card) return;
  const done = Math.round((state.index / state.cards.length) * 100);
  titleEl.textContent = deck.title;
  bar.setAttribute("aria-valuenow", String(done));
  barFill.style.width = `${done}%`;
  progress.textContent = `Card ${state.index + 1} of ${state.cards.length} · ${state.known} known`;
  question.textContent = card.question;
  hint.textContent = card.hint ? `Hint: ${card.hint}` : "";
  hint.hidden = !card.hint || state.revealed;
  answer.textContent = card.answer;
  answer.hidden = !state.revealed;
  revealBtn.hidden = state.revealed;
  knownBtn.hidden = !state.revealed;
  missedBtn.hidden = !state.revealed;
  show("quiz");
  (state.revealed ? knownBtn : revealBtn).focus();
};

const begin = () => {
  if (!deck) return;
  state = startQuiz(deck.questions, deck.passMark);
  render();
};

const toSetup = () => {
  state = null;
  show("setup");
  driveBtn.focus();
};

const addDeckRow = (d: Deck) => {
  const row = document.createElement("li");
  row.className = "drive-deck";
  const label = document.createElement("span");
  const name = document.createElement("span");
  name.className = "deck-title";
  name.textContent = d.title;
  const count = document.createElement("span");
  count.className = "muted small";
  count.textContent = ` ${d.questions.length} ${d.questions.length === 1 ? "card" : "cards"}`;
  label.append(name, count);
  const take = document.createElement("button");
  take.type = "button";
  take.className = "button";
  take.textContent = "Take quiz";
  take.addEventListener("click", () => {
    deck = d;
    begin();
  });
  row.append(label, take);
  driveDecks.append(row);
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
    decks.forEach(addDeckRow);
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

const know = (wasKnown: boolean) => {
  if (state?.revealed) {
    state = markCard(state, wasKnown);
    render();
  }
};

revealBtn.addEventListener("click", () => {
  if (state) state = revealAnswer(state);
  render();
});
knownBtn.addEventListener("click", () => know(true));
missedBtn.addEventListener("click", () => know(false));
retryBtn.addEventListener("click", () => {
  if (state) state = retryMissed(state);
  render();
});
restartBtn.addEventListener("click", begin);
backBtn.addEventListener("click", toSetup);
quitBtn.addEventListener("click", toSetup);

document.addEventListener("keydown", (e) => {
  if (quiz.hidden || !state || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === " " && !state.revealed) {
    e.preventDefault();
    state = revealAnswer(state);
    render();
  } else if (e.key === "ArrowRight") know(true);
  else if (e.key === "ArrowLeft") know(false);
});

const linked = readDeckFromHash(location.hash);
if (linked) {
  history.replaceState(null, "", location.pathname);
  const parsed = parseDeck(linked);
  if (parsed.ok) {
    deck = parsed.deck;
    begin();
  } else {
    say(parsed.errors.join(" "), "error");
  }
}
