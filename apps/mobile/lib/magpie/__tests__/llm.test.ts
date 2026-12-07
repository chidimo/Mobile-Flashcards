jest.mock("expo-crypto", () => ({
  randomUUID: () => "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
}));

import { askModel, buildRequest, LlmConfig, readAnswer } from "../llm";
import { makeDeckFromPage } from "../quiz";

const cfg = (provider: LlmConfig["provider"]): LlmConfig => ({
  provider,
  model: "m",
  apiKey: "KEY",
});

const reply = (body: unknown, ok = true, status = 200) =>
  jest.fn().mockResolvedValue({ ok, status, json: async () => body });

describe("buildRequest", () => {
  it("puts the key where each provider wants it", () => {
    expect(
      (buildRequest(cfg("openai"), "s", "u").init.headers as any).Authorization,
    ).toBe("Bearer KEY");
    expect(
      (buildRequest(cfg("anthropic"), "s", "u").init.headers as any)[
        "x-api-key"
      ],
    ).toBe("KEY");
    const g = buildRequest(cfg("google"), "s", "u");
    expect((g.init.headers as any)["x-goog-api-key"]).toBe("KEY");
    expect(g.url).not.toContain("KEY");
  });
});

describe("OpenAI-compatible providers", () => {
  it("sends Groq and custom hosts to their own chat endpoint", () => {
    expect(buildRequest(cfg("groq"), "s", "u").url).toBe(
      "https://api.groq.com/openai/v1/chat/completions",
    );
    const custom = buildRequest(
      { ...cfg("custom"), baseUrl: "https://llm.example.com/v1/" },
      "s",
      "u",
    );
    expect(custom.url).toBe("https://llm.example.com/v1/chat/completions");
    expect((custom.init.headers as any).Authorization).toBe("Bearer KEY");
  });
});

describe("readAnswer", () => {
  it("reads each provider's shape", () => {
    expect(
      readAnswer("openai", { choices: [{ message: { content: "a" } }] }),
    ).toBe("a");
    expect(
      readAnswer("anthropic", { content: [{ type: "text", text: "b" }] }),
    ).toBe("b");
    expect(
      readAnswer("google", {
        candidates: [{ content: { parts: [{ text: "c" }] } }],
      }),
    ).toBe("c");
    expect(readAnswer("openai", {})).toBeNull();
  });
});

describe("askModel", () => {
  it("explains a rejected key", async () => {
    const f = reply({ error: { message: "bad" } }, false, 401);
    await expect(askModel(cfg("openai"), "s", "u", f)).rejects.toThrow(
      /API key/,
    );
  });
  it("explains an offline phone", async () => {
    const f = jest.fn().mockRejectedValue(new Error("x"));
    await expect(askModel(cfg("openai"), "s", "u", f)).rejects.toThrow(
      /connection/,
    );
  });
});

describe("makeDeckFromPage", () => {
  const deckJson = JSON.stringify({
    title: "Pasta",
    passMark: 70,
    questions: [{ question: "Q", answer: "A" }],
  });
  const answer = (text: string) =>
    reply({ choices: [{ message: { content: text } }] });

  it("returns a checked deck", async () => {
    const deck = await makeDeckFromPage(
      cfg("openai"),
      { title: "T", text: "body" },
      answer(deckJson),
    );
    expect(deck.title).toBe("Pasta");
    expect(deck.questions[0].id).toMatch(/^[0-9a-f-]{36}$/);
  });
  it("reports an unusable answer", async () => {
    await expect(
      makeDeckFromPage(
        cfg("openai"),
        { title: null, text: "body" },
        answer("sorry"),
      ),
    ).rejects.toThrow(/usable deck/);
  });
  it("refuses an empty page", async () => {
    await expect(
      makeDeckFromPage(
        cfg("openai"),
        { title: null, text: "  " },
        answer(deckJson),
      ),
    ).rejects.toThrow(/no readable text/);
  });
});
