import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseRemoteFile } from "../remote-file";

// The deck maker on the website (apps/web) writes this file into the person's Drive app folder. The same
// fixture is checked by apps/web/tests/deck.test.mjs against the website's own builder, so the two stay in step.
const fixture = readFileSync(
  join(__dirname, "fixtures", "web-deck-file.json"),
  "utf8",
);

describe("a deck file written by the website", () => {
  it("is read by the app as a deck", () => {
    const parsed = parseRemoteFile(fixture);

    expect(parsed.kind).toBe("deck");
    if (parsed.kind !== "deck") return;
    expect(parsed.deck.title).toBe("CSS Flexbox");
    expect(parsed.deck.passMark).toBe(70);
    expect(parsed.deck.questions.map((q) => q.id)).toEqual([
      "3d594650-3436-4c3b-8f0e-1a2b3c4d5e6f",
      "2c5ea4d4-9d54-4f8f-a1f5-5f3a1f6b6b11",
    ]);
    expect(parsed.deck.questions[0].hint).toBe("Think spacing.");
    expect(parsed.deck.scores).toEqual([]);
  });
});
