import { LinkMeta } from "./types";

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

const decodeEntities = (text: string) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === "#") {
      const n =
        code[1].toLowerCase() === "x"
          ? parseInt(code.slice(2), 16)
          : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000
        ? String.fromCodePoint(n)
        : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });

const clean = (value: string | undefined) => {
  const text = value ? decodeEntities(value).replace(/\s+/g, " ").trim() : "";
  return text || null;
};

const metaTags = (html: string) => {
  const tags: Record<string, string> = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const attrs: Record<string, string> = {};
    for (const m of tag.matchAll(
      /([a-zA-Z:_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g,
    )) {
      attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? "";
    }
    const key = (attrs.property ?? attrs.name ?? "").toLowerCase();
    if (key && attrs.content !== undefined && !(key in tags)) {
      tags[key] = attrs.content;
    }
  }
  return tags;
};

const absolute = (value: string | null, base: string) => {
  if (!value) return null;
  try {
    return new URL(value, base).toString();
  } catch {
    return null;
  }
};

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
};

/** Title, description, picture and site name from a page's Open Graph / Twitter / title tags. */
export const parseMetadata = (html: string, url: string): LinkMeta => {
  const tags = metaTags(html);
  const pageTitle = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  return {
    title: clean(tags["og:title"] ?? tags["twitter:title"] ?? pageTitle),
    description: clean(
      tags["og:description"] ?? tags["twitter:description"] ?? tags.description,
    ),
    image: absolute(clean(tags["og:image"] ?? tags["twitter:image"]), url),
    siteName: clean(tags["og:site_name"]) ?? hostOf(url),
  };
};

/** The readable text of a page: scripts, styles and tags removed. */
export const htmlToText = (html: string, maxLength = 30000) => {
  const text = decodeEntities(
    html
      .replace(/<(script|style|noscript|svg|head)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<\/(p|div|li|h[1-6]|tr|section|article|br)>|<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  );
  return text
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n")
    .slice(0, maxLength);
};

type Fetcher = typeof fetch;

// Sent as a link-preview bot, the way WhatsApp does, so sites return their preview tags.
const PREVIEW_AGENT = "facebookexternalhit/1.1";

const fetchHtml = async (url: string, fetcher: Fetcher, agent?: string) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetcher(url, {
      signal: controller.signal,
      headers: agent ? { "User-Agent": agent } : undefined,
    });
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

export const fetchMetadata = async (
  url: string,
  fetcher: Fetcher = fetch,
): Promise<LinkMeta | null> => {
  const html = await fetchHtml(url, fetcher, PREVIEW_AGENT);
  return html ? parseMetadata(html, url) : null;
};

export const fetchPageText = async (
  url: string,
  fetcher: Fetcher = fetch,
): Promise<string | null> => {
  const html = await fetchHtml(url, fetcher);
  return html ? htmlToText(html) : null;
};
