import { inputFromShare } from "../shared-text";

describe("inputFromShare", () => {
  it("keeps text that already holds the link", () => {
    expect(
      inputFromShare({
        text: "Great read https://a.com/x",
        webUrl: "https://a.com/x",
      }),
    ).toBe("Great read https://a.com/x");
  });

  it("adds the link when the text lacks it", () => {
    expect(inputFromShare({ text: "Title", webUrl: "https://a.com" })).toBe(
      "Title\nhttps://a.com",
    );
  });

  it("uses whichever one there is", () => {
    expect(inputFromShare({ webUrl: " https://a.com " })).toBe("https://a.com");
    expect(inputFromShare({ text: " a note " })).toBe("a note");
    expect(inputFromShare({})).toBe("");
  });
});
