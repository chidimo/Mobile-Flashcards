import { showNotification } from "@/components/notifier";
import { useFlash } from "@/context/app-context";
import { useMagpie } from "@/context/magpie-context";
import { fetchPageText } from "@/lib/magpie/metadata";
import { makeDeckFromPage } from "@/lib/magpie/quiz";
import { SavedItem } from "@/lib/magpie/types";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert } from "react-native";

/** Turns a page into a deck with the person's own AI provider. */
export const useMakeQuiz = () => {
  const { llm } = useMagpie();
  const { importDeck } = useFlash();
  const router = useRouter();
  const [isMaking, setIsMaking] = useState(false);

  const makeQuiz = async (
    page:
      | { title: string | null; text: string | null }
      | (() => Promise<{ title: string | null; text: string | null }>),
  ) => {
    if (!llm) {
      Alert.alert(
        "Add an AI provider first",
        "Making a quiz uses your own AI provider and key. Add them in Settings.",
        [
          { text: "Not now", style: "cancel" },
          {
            text: "Open settings",
            onPress: () => router.navigate("/settings"),
          },
        ],
      );
      return;
    }
    setIsMaking(true);
    try {
      const { title, text } = typeof page === "function" ? await page() : page;
      const deck = await makeDeckFromPage(llm, { title, text: text ?? "" });
      importDeck(null, deck.title, deck.passMark, deck.questions);
      showNotification(
        "Quiz ready",
        `"${deck.title}" was added to your decks.`,
      );
      router.navigate("/quizzes");
    } catch (e) {
      Alert.alert(
        "Couldn't make the quiz",
        e instanceof Error ? e.message : "Something went wrong.",
      );
    } finally {
      setIsMaking(false);
    }
  };

  /** From the list no page is loaded, so the text is fetched (or the note is used). */
  const makeQuizFromItem = (item: SavedItem) =>
    makeQuiz(async () => ({
      title: item.title,
      text: item.url
        ? ((await fetchPageText(item.url)) ?? item.text)
        : item.text,
    }));

  return { makeQuiz, makeQuizFromItem, isMaking };
};
