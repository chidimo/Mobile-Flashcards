import { normalizeTags, parseCapture } from "./items";
import { MagpieStore, SavedItem } from "./types";

export type BulkRow = {
  url: string | null;
  text: string;
  group: string;
  tags: string[];
};

const URL_GLOBAL = /https?:\/\/[^\s<>"',]+/gi;
// "12/05/24, 10:30 - Ada: " or "[12/05/2024, 10:30:15] Ada: " at the start of a WhatsApp export line.
const CHAT_PREFIX =
  /^\[?\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4},?\s[^\]\-–]*[\]\-–]\s*[^:]{1,60}:\s*/;

/** Splits CSV text into rows of cells; handles quotes, doubled quotes and commas or newlines inside quotes. */
const readCsv = (text: string) => {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  row.push(cell);
  rows.push(row);
  return rows.filter((r) => r.some((c) => c.trim()));
};

const COLUMNS: Record<string, "url" | "text" | "group" | "tags"> = {
  url: "url",
  link: "url",
  links: "url",
  note: "text",
  notes: "text",
  text: "text",
  title: "text",
  description: "text",
  message: "text",
  group: "group",
  folder: "group",
  tags: "tags",
  tag: "tags",
  labels: "tags",
};

const withColumns = (rows: string[][]): BulkRow[] | null => {
  if (rows.length === 0) return null;
  const names = rows[0].map((c) => COLUMNS[c.trim().toLowerCase()]);
  if (!names.includes("url")) return null;
  return rows.slice(1).flatMap((cells) => {
    const get = (name: string) =>
      cells
        .filter((_, i) => names[i] === name)
        .map((c) => c.trim())
        .filter(Boolean);
    const { url } = parseCapture(get("url")[0] ?? "");
    const text = get("text").join(" ");
    if (!url && !text) return [];
    return [
      {
        url,
        text,
        group: get("group")[0] ?? "",
        tags: normalizeTags(get("tags").flatMap((t) => t.split(/[;|,]/))),
      },
    ];
  });
};

/** One row per link found in free text; lines without a link (chat chatter) are skipped. */
const fromLines = (text: string): BulkRow[] =>
  text.split(/\r?\n/).flatMap((line) => {
    const urls = (line.match(URL_GLOBAL) ?? []).map((u) =>
      u.replace(/[.;:!?)]+$/, ""),
    );
    if (urls.length === 0) return [];
    const note = line
      .replace(CHAT_PREFIX, "")
      .replace(URL_GLOBAL, "")
      .replace(/^[\s,;"'-]+|[\s,;"'-]+$/g, "")
      .replace(/\s{2,}/g, " ");
    return urls.map((url) => ({
      url,
      text: urls.length === 1 ? note : "",
      group: "",
      tags: [],
    }));
  });

/** True when the text is a CSV with a url column, even if it has only one row. */
export const hasCsvHeader = (text: string) => {
  const rows = readCsv(text);
  return (
    rows.length > 0 &&
    rows[0].some((c) => COLUMNS[c.trim().toLowerCase()] === "url")
  );
};

/** Reads pasted text or a file as many links: a CSV with a url column (and optional note, group, tags), or any text with links in it. */
export const parseBulk = (text: string): BulkRow[] =>
  withColumns(readCsv(text)) ?? fromLines(text);

/** Adds rows as items, skipping links already in the library or repeated in the batch. */
export const addBulk = (
  store: MagpieStore,
  rows: BulkRow[],
  makeId: () => string,
  now: string,
) => {
  const seen = new Set(store.items.map((i) => i.url).filter(Boolean));
  const groups = [...store.groups];
  const added: SavedItem[] = [];
  let skipped = 0;
  for (const row of rows) {
    if (row.url && seen.has(row.url)) {
      skipped++;
      continue;
    }
    if (row.url) seen.add(row.url);
    let group = groups.find(
      (g) => g.name.toLowerCase() === row.group.toLowerCase(),
    );
    if (row.group && !group) {
      group = { id: makeId(), name: row.group };
      groups.push(group);
    }
    added.push({
      id: makeId(),
      url: row.url,
      text: row.text,
      title: null,
      description: null,
      image: null,
      siteName: null,
      groupId: group?.id ?? null,
      tags: row.tags,
      createdAt: now,
    });
  }
  return {
    next: { groups, items: [...added, ...store.items] },
    added,
    skipped,
  };
};
