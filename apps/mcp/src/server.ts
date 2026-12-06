import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { deckLink, parseDeck, toImportJson } from "@flashcards/shared";
import { z } from "zod";

export const MAKE_URL = "https://flashcards.chidiorji.com/make";

const card = z.object({
  question: z.string().describe("The question, plain text or light markdown"),
  answer: z.string().describe("The answer"),
  hint: z.string().optional().describe("Optional hint shown before the answer"),
});

export const createServer = (makeUrl: string = MAKE_URL) => {
  const server = new McpServer({ name: "mobile-flashcards", version: "0.1.0" });

  server.registerTool(
    "create_deck",
    {
      title: "Create a flashcard deck",
      description:
        "Validate a flashcard deck for the Mobile Flashcards app and return a link that opens it, ready to send to the user's cloud storage. Nothing is saved by this tool.",
      inputSchema: {
        title: z.string().describe("Deck title"),
        passMark: z
          .number()
          .min(1)
          .max(100)
          .default(70)
          .describe("Percent needed to pass a quiz, 1 to 100"),
        cards: z.array(card).min(1).describe("The cards of the deck"),
      },
    },
    ({ title, passMark, cards }) => {
      const result = parseDeck(
        JSON.stringify({ title, passMark, questions: cards }),
      );
      if (!result.ok) {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: `The deck is not valid:\n- ${result.errors.join("\n- ")}`,
            },
          ],
        };
      }
      const { deck, warnings } = result;
      const json = toImportJson(deck);
      const notes = warnings.length ? `\nNotes: ${warnings.join(" ")}` : "";
      return {
        content: [
          {
            type: "text" as const,
            text: `Deck "${deck.title}" is valid (${deck.questions.length} cards, pass mark ${deck.passMark}%).${notes}\n\nOpen this link to review it and press "Send to my app":\n${deckLink(makeUrl, json)}\n\nDeck JSON (for pasting at ${makeUrl}):\n${json}`,
          },
        ],
      };
    },
  );

  return server;
};
