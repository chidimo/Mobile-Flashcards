import {
  addGroup,
  addItem,
  deleteGroup,
  filterItems,
  itemTitle,
  normalizeTags,
  parseCapture,
  removeItem,
  setItemGroup,
  setItemTags,
  tagCounts,
} from "../items";
import { mergeSaved } from "../backup";
import { emptyStore } from "../types";

const NOW = "2026-12-07T10:00:00.000Z";

describe("parseCapture", () => {
  it("finds the link and keeps the words around it", () => {
    expect(parseCapture("Read this https://a.com/x?y=1. later")).toEqual({
      url: "https://a.com/x?y=1",
      text: "Read this later",
    });
  });
  it("treats text with no link as a note", () => {
    expect(parseCapture("  buy milk ")).toEqual({
      url: null,
      text: "buy milk",
    });
  });
});

describe("items", () => {
  it("adds newest first and ignores empty input", () => {
    let s = addItem(emptyStore, "https://a.com", "1", NOW);
    s = addItem(s, "a note", "2", NOW);
    expect(s.items.map((i) => i.id)).toEqual(["2", "1"]);
    expect(addItem(s, "   ", "3", NOW)).toBe(s);
  });

  it("normalises and de-duplicates tags", () => {
    expect(normalizeTags(["#Cooking", "cooking ", "", "  ##Food"])).toEqual([
      "cooking",
      "food",
    ]);
  });

  it("filters by group and tag together", () => {
    let s = addGroup(emptyStore, "Read later", "g1");
    s = addItem(
      addItem(s, "https://a.com", "1", NOW),
      "https://b.com",
      "2",
      NOW,
    );
    s = setItemGroup(setItemTags(s, "1", ["css"]), "1", "g1");
    s = setItemTags(s, "2", ["css"]);
    expect(
      filterItems(s.items, { groupId: "g1", tag: null }).map((i) => i.id),
    ).toEqual(["1"]);
    expect(filterItems(s.items, { groupId: null, tag: "css" })).toHaveLength(2);
    expect(filterItems(s.items, { groupId: "g1", tag: "js" })).toHaveLength(0);
  });

  it("rejects an empty or repeated group name", () => {
    const s = addGroup(emptyStore, "Recipes", "g1");
    expect(addGroup(s, " recipes ", "g2")).toBe(s);
    expect(addGroup(s, " ", "g2")).toBe(s);
  });

  it("deleting a group keeps its items", () => {
    let s = addGroup(emptyStore, "Recipes", "g1");
    s = setItemGroup(addItem(s, "https://a.com", "1", NOW), "1", "g1");
    const next = deleteGroup(s, "g1");
    expect(next.groups).toEqual([]);
    expect(next.items[0].groupId).toBeNull();
  });

  it("counts tags, most used first", () => {
    let s = addItem(addItem(emptyStore, "a", "1", NOW), "b", "2", NOW);
    s = setItemTags(setItemTags(s, "1", ["x", "y"]), "2", ["y"]);
    expect(tagCounts(s.items)).toEqual([
      { tag: "y", count: 2 },
      { tag: "x", count: 1 },
    ]);
  });

  it("removes an item and titles one without a preview", () => {
    const s = addItem(emptyStore, "https://a.com", "1", NOW);
    expect(itemTitle(s.items[0])).toBe("https://a.com");
    expect(removeItem(s, "1").items).toEqual([]);
  });
});

describe("mergeSaved", () => {
  const item = (id: string, groupId: string | null = null) => ({
    id,
    url: null,
    text: id,
    title: null,
    description: null,
    image: null,
    siteName: null,
    groupId,
    tags: [],
    createdAt: NOW,
  });

  it("adds new items, skips known ids and reuses a group with the same name", () => {
    const here = {
      groups: [{ id: "g-here", name: "Recipes" }],
      items: [item("a")],
    };
    const incoming = {
      groups: [
        { id: "g-file", name: "recipes" },
        { id: "g-new", name: "Work" },
      ],
      items: [item("a"), item("b", "g-file"), item("c", "g-new")],
    };
    const { next, addedItems, addedGroups } = mergeSaved(here, incoming);
    expect(addedItems).toBe(2);
    expect(addedGroups).toBe(1);
    expect(next.items.map((i) => [i.id, i.groupId])).toEqual([
      ["a", null],
      ["b", "g-here"],
      ["c", "g-new"],
    ]);
  });
});
