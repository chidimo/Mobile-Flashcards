import { z } from "zod";
import { MagpieStore, SavedItem } from "./types";

const text = z.string().nullable().optional();

/** Lenient on purpose: a file from an older or newer app still reads, and missing parts get defaults. */
export const SavedSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string(),
        url: text,
        text: z.string().optional(),
        title: text,
        description: text,
        image: text,
        siteName: text,
        groupId: text,
        tags: z.array(z.string()).optional(),
        createdAt: z.string().optional(),
      }),
    )
    .default([]),
  groups: z.array(z.object({ id: z.string(), name: z.string() })).default([]),
});

export const savedFromBackup = (
  saved: z.infer<typeof SavedSchema> | undefined,
  now: string,
): MagpieStore | null => {
  if (!saved) return null;
  return {
    groups: saved.groups,
    items: saved.items.map((item): SavedItem => ({
      id: item.id,
      url: item.url ?? null,
      text: item.text ?? "",
      title: item.title ?? null,
      description: item.description ?? null,
      image: item.image ?? null,
      siteName: item.siteName ?? null,
      groupId: item.groupId ?? null,
      tags: item.tags ?? [],
      createdAt: item.createdAt ?? now,
    })),
  };
};

/**
 * Adds backed-up items and groups. Anything whose id is already here is left alone; a group with the
 * same name as one here (ignoring case) is reused, so importing never duplicates or overwrites.
 */
export const mergeSaved = (store: MagpieStore, incoming: MagpieStore) => {
  const groups = [...store.groups];
  const groupFor = new Map<string, string>();
  let addedGroups = 0;
  for (const group of incoming.groups) {
    const same =
      groups.find((g) => g.id === group.id) ??
      groups.find((g) => g.name.toLowerCase() === group.name.toLowerCase());
    if (same) {
      groupFor.set(group.id, same.id);
    } else {
      groups.push(group);
      groupFor.set(group.id, group.id);
      addedGroups += 1;
    }
  }
  const known = new Set(store.items.map((item) => item.id));
  const fresh = incoming.items
    .filter((item) => !known.has(item.id))
    .map((item) => ({
      ...item,
      groupId: item.groupId ? (groupFor.get(item.groupId) ?? null) : null,
    }));
  return {
    next: { ...store, groups, items: [...store.items, ...fresh] },
    addedItems: fresh.length,
    addedGroups,
  };
};
