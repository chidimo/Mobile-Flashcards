import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageTitle } from "@/components/ui/page-title";
import { Pill } from "@/components/ui/pill";
import { Screen } from "@/components/ui/screen";
import { Stat } from "@/components/ui/stat";
import { useFlash } from "@/context/app-context";
import { useMagpie } from "@/context/magpie-context";
import { summarize } from "@/lib/home-summary";
import { formatDate } from "@/utils/format-datetime";
import { Href, useRouter } from "expo-router";
import { Text, View } from "react-native";

const Heading = ({ title, action }: { title: string; action?: string }) => (
  <View className="flex-row items-center justify-between">
    <Text className="text-base font-bold text-neutral-900 dark:text-white">
      {title}
    </Text>
    {action ? (
      <Text className="text-sm font-medium text-primary-600 dark:text-primary-200">
        {action}
      </Text>
    ) : null}
  </View>
);

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The first screen: how learning is going and what is in the Library. */
export const HomeScreen = () => {
  const { deckOfCards, getScoresById } = useFlash();
  const { store } = useMagpie();
  const router = useRouter();
  const go = (href: string) => router.navigate(href as Href);

  const decks = deckOfCards ?? [];
  const s = summarize(decks, getScoresById, store);

  if (decks.length === 0 && store.items.length === 0) {
    return (
      <Screen>
        <EmptyState
          icon="layers"
          title="Welcome to Flashcards"
          message="Create a deck to start learning, or save a link to your Library."
          actionTitle="Make your first quiz"
          onAction={() => go("/add-deck")}
        />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <PageTitle title="Home" subtitle="How you are doing" />

      <Card className="gap-4" onPress={() => go("/quizzes")}>
        <Heading title="Quizzes" action="All quizzes" />
        <View className="flex-row">
          <Stat
            value={String(s.deckCount)}
            label={s.deckCount === 1 ? "deck" : "decks"}
          />
          <Stat value={String(s.cardCount)} label="cards" />
          <Stat
            value={String(s.attemptCount)}
            label={s.attemptCount === 1 ? "attempt" : "attempts"}
          />
        </View>
        {s.attemptCount > 0 ? (
          <View className="flex-row">
            <Stat value={`${s.average}%`} label="average score" />
            <Stat value={`${s.passRate}%`} label="attempts passed" />
          </View>
        ) : (
          <Text className="text-sm text-neutral-500 dark:text-neutral-400">
            Take a quiz to see your scores here.
          </Text>
        )}
        {s.notTried > 0 && s.attemptCount > 0 ? (
          <Text className="text-sm text-neutral-500 dark:text-neutral-400">
            {plural(s.notTried, "deck")} not tried yet.
          </Text>
        ) : null}
      </Card>

      {s.recentAttempts.length > 0 ? (
        <Card className="gap-3">
          <Heading title="Recent attempts" />
          {s.recentAttempts.map((a, i) => (
            <View
              key={`${a.deckId}-${a.date}-${i}`}
              className="flex-row items-center justify-between gap-3"
            >
              <View className="flex-1">
                <Text
                  numberOfLines={1}
                  className="text-sm font-semibold text-neutral-900 dark:text-white"
                >
                  {a.deckTitle}
                </Text>
                <Text className="text-xs text-neutral-500 dark:text-neutral-400">
                  {formatDate(a.date, true)}
                </Text>
              </View>
              <Text className="text-sm font-bold text-neutral-900 dark:text-white">
                {Math.round(a.percent)}%
              </Text>
              <Pill
                text={a.passed ? "Passed" : "Failed"}
                tone={a.passed ? "success" : "danger"}
              />
            </View>
          ))}
        </Card>
      ) : null}

      <Card className="gap-4" onPress={() => go("/magpie")}>
        <Heading title="Library" action="Open Library" />
        {store.items.length > 0 ? (
          <>
            <View className="flex-row">
              <Stat
                value={String(s.linkCount)}
                label={s.linkCount === 1 ? "link" : "links"}
              />
              <Stat
                value={String(s.noteCount)}
                label={s.noteCount === 1 ? "note" : "notes"}
              />
              <Stat
                value={String(s.groupCount)}
                label={s.groupCount === 1 ? "group" : "groups"}
              />
              <Stat
                value={String(s.tagCount)}
                label={s.tagCount === 1 ? "tag" : "tags"}
              />
            </View>
            <View className="gap-1">
              {s.recentItems.map((item) => (
                <Text
                  key={item.id}
                  numberOfLines={1}
                  className="text-sm text-neutral-700 dark:text-neutral-200"
                >
                  {item.title}
                </Text>
              ))}
            </View>
          </>
        ) : (
          <Text className="text-sm text-neutral-500 dark:text-neutral-400">
            Save links and notes to come back to, then turn them into quizzes.
          </Text>
        )}
      </Card>
    </Screen>
  );
};
