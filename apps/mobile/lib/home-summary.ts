import { itemTitle } from "@/lib/magpie/items";
import { MagpieStore, SavedItem } from "@/lib/magpie/types";
import { Deck, ScoreSaver } from "@/types/generic";

type Attempt = {
  deckId: string;
  deckTitle: string;
  percent: number;
  passed: boolean;
  date: string;
};

const percentOf = (s: ScoreSaver) =>
  s.numberOfQuestions > 0 ? (s.actualScore / s.numberOfQuestions) * 100 : 0;

/** The numbers shown on the home screen. */
export const summarize = (
  decks: Deck[],
  scoresOf: (deckId: string) => ScoreSaver[] | null,
  library: MagpieStore,
) => {
  const attempts: Attempt[] = decks.flatMap((deck) =>
    (scoresOf(deck.id) ?? []).map((s) => ({
      deckId: deck.id,
      deckTitle: deck.title,
      percent: percentOf(s),
      passed: percentOf(s) >= deck.passMark,
      date: s.date,
    })),
  );
  attempts.sort((a, b) => b.date.localeCompare(a.date));
  const passed = attempts.filter((a) => a.passed).length;
  const links = library.items.filter((i) => i.url).length;
  const recent: SavedItem[] = library.items.slice(0, 3);
  return {
    deckCount: decks.length,
    cardCount: decks.reduce((n, d) => n + d.questions.length, 0),
    notTried: decks.filter((d) => !(scoresOf(d.id)?.length ?? 0)).length,
    attemptCount: attempts.length,
    average: attempts.length
      ? Math.round(
          attempts.reduce((n, a) => n + a.percent, 0) / attempts.length,
        )
      : null,
    passRate: attempts.length
      ? Math.round((passed / attempts.length) * 100)
      : null,
    recentAttempts: attempts.slice(0, 5),
    linkCount: links,
    noteCount: library.items.length - links,
    groupCount: library.groups.length,
    tagCount: new Set(library.items.flatMap((i) => i.tags)).size,
    recentItems: recent.map((item) => ({
      id: item.id,
      title: itemTitle(item),
    })),
  };
};
