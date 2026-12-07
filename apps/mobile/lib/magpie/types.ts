export type SavedItem = {
  id: string;
  /** The first link in what was pasted, if any. */
  url: string | null;
  /** The note, or the pasted text around the link. */
  text: string;
  title: string | null;
  description: string | null;
  image: string | null;
  siteName: string | null;
  groupId: string | null;
  tags: string[];
  createdAt: string;
};

type Group = { id: string; name: string };

export type MagpieStore = { items: SavedItem[]; groups: Group[] };

export type LinkMeta = {
  title: string | null;
  description: string | null;
  image: string | null;
  siteName: string | null;
};

export const emptyStore: MagpieStore = { items: [], groups: [] };
