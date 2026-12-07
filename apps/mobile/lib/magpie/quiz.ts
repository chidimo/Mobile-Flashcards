import { parseDeck, type Deck } from "@flashcards/shared";
import { randomUUID } from "expo-crypto";
import { askModel, LlmConfig, LlmError } from "./llm";

// The page text is cut here so a long article doesn't blow the model's limit.
const MAX_PAGE_CHARS = 24000;

const quizSystemPrompt = `You turn a web page into a flashcard deck. Reply with one JSON object only, no other text.

Shape: {"title": string, "passMark": number from 1 to 100 (use 70), "questions": [{"question": string, "answer": string, "hint": string (optional)}]}.

Make 15-25 cards that test understanding, not just recall. If the page is technical, about half should show code ("what does this do?", "spot the bug"). "question", "answer" and "hint" are Markdown; put code in fenced blocks that name the language. Use only what the page says.`;

const quizUserPrompt = (title: string | null, text: string) =>
  `Page title: ${title ?? "(unknown)"}\n\nPage text:\n${text.slice(0, MAX_PAGE_CHARS)}`;

export const makeDeckFromPage = async (
  config: LlmConfig,
  page: { title: string | null; text: string },
  fetcher: typeof fetch = fetch,
): Promise<Deck> => {
  if (!page.text.trim()) {
    throw new LlmError(
      "There's no readable text on this page to make cards from.",
    );
  }
  const answer = await askModel(
    config,
    quizSystemPrompt,
    quizUserPrompt(page.title, page.text),
    fetcher,
  );
  const result = parseDeck(answer, randomUUID);
  if (!result.ok) {
    throw new LlmError(
      `The answer wasn't a usable deck: ${result.errors.join(" ")}`,
    );
  }
  return result.deck;
};
