// Pure quiz state for the in-browser quiz. Every function returns a new state.

export type QuizCard = { question: string; answer: string; hint?: string };

export type QuizState = {
  cards: QuizCard[];
  index: number;
  revealed: boolean;
  known: number;
  missed: QuizCard[];
  passMark: number;
};

export type QuizResult = {
  known: number;
  total: number;
  percent: number;
  passed: boolean;
};

const shuffled = <T>(items: T[], random: () => number): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

export const startQuiz = (
  cards: QuizCard[],
  passMark: number,
  random: () => number = Math.random,
): QuizState => ({
  cards: shuffled(cards, random),
  index: 0,
  revealed: false,
  known: 0,
  missed: [],
  passMark,
});

export const isQuizDone = (s: QuizState) => s.index >= s.cards.length;

export const currentCard = (s: QuizState): QuizCard | null =>
  isQuizDone(s) ? null : s.cards[s.index];

export const revealAnswer = (s: QuizState): QuizState => ({
  ...s,
  revealed: true,
});

/** Record the current card as known or missed and move to the next one. */
export const markCard = (s: QuizState, wasKnown: boolean): QuizState => {
  const card = currentCard(s);
  if (!card || !s.revealed) return s;
  return {
    ...s,
    index: s.index + 1,
    revealed: false,
    known: s.known + (wasKnown ? 1 : 0),
    missed: wasKnown ? s.missed : [...s.missed, card],
  };
};

export const quizResult = (s: QuizState): QuizResult => {
  const total = s.cards.length;
  const percent = total === 0 ? 0 : Math.round((s.known / total) * 100);
  return { known: s.known, total, percent, passed: percent >= s.passMark };
};

/** A new round with only the missed cards. */
export const retryMissed = (
  s: QuizState,
  random: () => number = Math.random,
): QuizState => startQuiz(s.missed, s.passMark, random);
