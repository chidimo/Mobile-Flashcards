import { conversationPrompt, pagePrompt } from "@flashcards/shared";

describe("conversationPrompt", () => {
  it("asks for a downloadable file named after the topic", () => {
    expect(conversationPrompt).toContain("downloadable file");
    expect(conversationPrompt).toContain("[topic-name].json");
  });

  it("asks for 25-30 cards", () => {
    expect(conversationPrompt).toContain("25-30 cards");
  });

  it("asks for a mix of theory and code on technical topics", () => {
    expect(conversationPrompt).toContain("technical");
    expect(conversationPrompt).toContain("mix theory with code");
  });

  it("tells the AI to name code languages", () => {
    expect(conversationPrompt).toContain("name the language");
  });

  it("stays short enough to paste without flooding the chat", () => {
    expect(conversationPrompt.length).toBeLessThan(900);
  });
});

describe("pagePrompt", () => {
  it("makes the AI ask for the page's link or text, with nothing to fill in", () => {
    expect(pagePrompt).toContain(
      "First ask me for the link to the page or its text",
    );
    expect(pagePrompt).not.toMatch(/\[paste/i);
  });

  it("asks for the same file, cards and shape as the conversation prompt", () => {
    const rules = conversationPrompt.slice(
      conversationPrompt.indexOf("Make 25-30"),
    );
    expect(pagePrompt).toContain(rules);
    expect(pagePrompt).toContain("[topic-name].json");
  });

  it("stays short enough to paste without flooding the chat", () => {
    expect(pagePrompt.length).toBeLessThan(1000);
  });
});
