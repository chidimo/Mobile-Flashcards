import { summarize } from "../home-summary";

const deck = (id: string, passMark: number, cards: number) =>
  ({
    id,
    title: id,
    passMark,
    questions: Array.from({ length: cards }, () => ({})),
  }) as never;

describe("summarize", () => {
  const scores: Record<
    string,
    { actualScore: number; numberOfQuestions: number; date: string }[]
  > = {
    a: [
      { actualScore: 8, numberOfQuestions: 10, date: "2026-12-01" },
      { actualScore: 4, numberOfQuestions: 10, date: "2026-12-03" },
    ],
  };
  const library = {
    groups: [{ id: "g", name: "Read" }],
    items: [
      { id: "1", url: "https://a.com", text: "", title: "A", tags: ["x", "y"] },
      { id: "2", url: null, text: "a note", title: null, tags: ["x"] },
    ],
  } as never;

  it("counts decks, cards, attempts, average and pass rate", () => {
    const s = summarize(
      [deck("a", 70, 5), deck("b", 50, 3)],
      (id) => scores[id] ?? null,
      library,
    );
    expect(s).toMatchObject({
      deckCount: 2,
      cardCount: 8,
      notTried: 1,
      attemptCount: 2,
      average: 60,
      passRate: 50,
    });
    expect(s.recentAttempts[0]).toMatchObject({
      date: "2026-12-03",
      passed: false,
    });
  });

  it("counts links, notes, groups and distinct tags", () => {
    const s = summarize([], () => null, library);
    expect(s).toMatchObject({
      linkCount: 1,
      noteCount: 1,
      groupCount: 1,
      tagCount: 2,
      average: null,
    });
  });
});
