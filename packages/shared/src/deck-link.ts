// A deck carried in a web address, after the "#": `https://flashcards.chidiorji.com/make#deck=<base64url of the JSON>`.
// The part after "#" is never sent to a server, so the deck stays between the person and their browser.

const PREFIX = "#deck=";

const toBase64Url = (text: string) => {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
};

const fromBase64Url = (value: string) => {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  return new TextDecoder("utf-8", { fatal: true }).decode(
    Uint8Array.from(binary, (c) => c.charCodeAt(0)),
  );
};

/** `page` is a full address such as "https://flashcards.chidiorji.com/make". */
export const deckLink = (page: string, deckJson: string) =>
  `${page}${PREFIX}${toBase64Url(deckJson)}`;

/** The deck JSON carried in a location hash, or null when there isn't one (or it is damaged). */
export const readDeckFromHash = (hash: string): string | null => {
  if (!hash.startsWith(PREFIX)) return null;
  try {
    return fromBase64Url(hash.slice(PREFIX.length));
  } catch {
    return null;
  }
};
