import { addBulk, hasCsvHeader, parseBulk } from "../bulk";
import { emptyStore } from "../types";

describe("parseBulk", () => {
  it("returns nothing for empty or blank text", () => {
    expect(parseBulk("")).toEqual([]);
    expect(parseBulk("  \n ")).toEqual([]);
  });

  it("reads a CSV with a header, quotes, group and tags", () => {
    const csv =
      'url,note,group,tags\nhttps://a.com/x,"Good, short read",Reading,"ai;web"\nhttps://b.com,,,\n';
    expect(parseBulk(csv)).toEqual([
      {
        url: "https://a.com/x",
        text: "Good, short read",
        group: "Reading",
        tags: ["ai", "web"],
      },
      { url: "https://b.com", text: "", group: "", tags: [] },
    ]);
  });

  it("takes every link from a WhatsApp export and skips chatter", () => {
    const chat = [
      "12/05/24, 10:30 - Ada: Great talk https://a.com/talk",
      "12/05/24, 10:31 - Bob: lol",
      "[13/05/2024, 09:00:01] Ada: https://b.com and https://c.com.",
    ].join("\n");
    expect(parseBulk(chat)).toEqual([
      { url: "https://a.com/talk", text: "Great talk", group: "", tags: [] },
      { url: "https://b.com", text: "", group: "", tags: [] },
      { url: "https://c.com", text: "", group: "", tags: [] },
    ]);
  });

  it("reads a plain list of links, one per line", () => {
    expect(parseBulk("https://a.com\nhttps://b.com").map((r) => r.url)).toEqual(
      ["https://a.com", "https://b.com"],
    );
  });
});

describe("hasCsvHeader", () => {
  it("spots a CSV with a url column, even with one row", () => {
    expect(hasCsvHeader("url,note\nhttps://a.com,hi")).toBe(true);
    expect(hasCsvHeader("https://a.com some note")).toBe(false);
    expect(hasCsvHeader("")).toBe(false);
  });
});

describe("addBulk", () => {
  it("skips known and repeated links and makes groups once", () => {
    let n = 0;
    const id = () => `id${++n}`;
    const start = addBulk(
      emptyStore,
      [{ url: "https://a.com", text: "", group: "", tags: [] }],
      id,
      "t",
    ).next;
    const { next, added, skipped } = addBulk(
      start,
      [
        { url: "https://a.com", text: "", group: "", tags: [] },
        { url: "https://b.com", text: "", group: "Read", tags: ["x"] },
        { url: "https://b.com", text: "", group: "Read", tags: [] },
        { url: "https://c.com", text: "", group: "read", tags: [] },
      ],
      id,
      "t",
    );
    expect(added).toHaveLength(2);
    expect(skipped).toBe(2);
    expect(next.groups).toHaveLength(1);
    expect(added[0].groupId).toBe(next.groups[0].id);
    expect(added[1].groupId).toBe(next.groups[0].id);
  });
});
