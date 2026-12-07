import { LinkMeta, MagpieStore, SavedItem } from "./types";

const URL_PATTERN = /https?:\/\/[^\s<>"']+/i;

/** Splits pasted text into its first link and whatever else was written. */
export const parseCapture = (input: string) => {
  const trimmed = input.trim();
  const match = trimmed.match(URL_PATTERN);
  if (!match) return { url: null, text: trimmed };
  const url = match[0].replace(/[.,;:!?)]+$/, "");
  const text = trimmed
    .replace(match[0], "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
  return { url, text };
};

/** "#Cooking " and "cooking" are the same tag. */
export const normalizeTag = (tag: string) =>
  tag.trim().replace(/^#+/, "").trim().toLowerCase();

export const normalizeTags = (tags: string[]) => [
  ...new Set(tags.map(normalizeTag).filter(Boolean)),
];

export const addItem = (
  store: MagpieStore,
  input: string,
  id: string,
  now: string,
): MagpieStore => {
  const { url, text } = parseCapture(input);
  if (!url && !text) return store;
  const item: SavedItem = {
    id,
    url,
    text,
    title: null,
    description: null,
    image: null,
    siteName: null,
    groupId: null,
    tags: [],
    createdAt: now,
  };
  return { ...store, items: [item, ...store.items] };
};

const updateItem = (
  store: MagpieStore,
  id: string,
  change: Partial<SavedItem>,
): MagpieStore => ({
  ...store,
  items: store.items.map((item) =>
    item.id === id ? { ...item, ...change } : item,
  ),
});

export const applyMeta = (store: MagpieStore, id: string, meta: LinkMeta) =>
  updateItem(store, id, meta);

export const setItemGroup = (
  store: MagpieStore,
  id: string,
  groupId: string | null,
) => updateItem(store, id, { groupId });

export const setItemTags = (store: MagpieStore, id: string, tags: string[]) =>
  updateItem(store, id, { tags: normalizeTags(tags) });

export const removeItem = (store: MagpieStore, id: string): MagpieStore => ({
  ...store,
  items: store.items.filter((item) => item.id !== id),
});

/** Adds a group unless the name is empty or already used (ignoring case). */
export const addGroup = (
  store: MagpieStore,
  name: string,
  id: string,
): MagpieStore => {
  const clean = name.trim();
  const taken = store.groups.some(
    (g) => g.name.toLowerCase() === clean.toLowerCase(),
  );
  if (!clean || taken) return store;
  return { ...store, groups: [...store.groups, { id, name: clean }] };
};

/** Deleting a group keeps its items; they just have no group. */
export const deleteGroup = (store: MagpieStore, groupId: string) => ({
  groups: store.groups.filter((g) => g.id !== groupId),
  items: store.items.map((item) =>
    item.groupId === groupId ? { ...item, groupId: null } : item,
  ),
});

export type Filter = { groupId: string | null; tag: string | null };

export const filterItems = (items: SavedItem[], filter: Filter) =>
  items.filter(
    (item) =>
      (!filter.groupId || item.groupId === filter.groupId) &&
      (!filter.tag || item.tags.includes(filter.tag)),
  );

/** Every tag in use, most used first. */
export const tagCounts = (items: SavedItem[]) => {
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const tag of item.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
};

/** What to show for an item with no preview (yet). */
export const itemTitle = (item: SavedItem) =>
  item.title ?? (item.text ? item.text.split("\n")[0] : (item.url ?? ""));
