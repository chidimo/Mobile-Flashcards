import {
  buildDeckFile,
  deckFileName,
  keepExistingState,
  type Deck,
} from "@flashcards/shared";

// Writes a deck into the Mobile Flashcards app's hidden Google Drive folder
// (appDataFolder). Browser only; the access token lives in memory.

const SCOPE = "https://www.googleapis.com/auth/drive.appdata";
const GIS_SRC = "https://accounts.google.com/gsi/client";
const FILES = "https://www.googleapis.com/drive/v3/files";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";

type TokenResponse = { access_token?: string; error?: string };
type TokenClient = { requestAccessToken: () => void };
type Google = {
  accounts: {
    oauth2: {
      initTokenClient: (config: {
        client_id: string;
        scope: string;
        callback: (r: TokenResponse) => void;
        error_callback: (e: { type?: string }) => void;
      }) => TokenClient;
      revoke: (token: string, done?: () => void) => void;
    };
  };
};

declare global {
  interface Window {
    google?: Google;
  }
}

export class DriveError extends Error {
  kind: "cancelled" | "denied" | "network" | "failed";
  constructor(kind: DriveError["kind"], message: string) {
    super(message);
    this.kind = kind;
  }
}

let token: string | null = null;

export const isSignedIn = () => token !== null;

const loadGis = (): Promise<Google> =>
  new Promise((resolve, reject) => {
    if (window.google) return resolve(window.google);
    const script = document.createElement("script");
    script.src = GIS_SRC;
    script.async = true;
    script.onload = () =>
      window.google
        ? resolve(window.google)
        : reject(new DriveError("network", "Google sign-in did not load."));
    script.onerror = () =>
      reject(new DriveError("network", "Could not reach Google sign-in."));
    document.head.appendChild(script);
  });

const requestToken = async (clientId: string): Promise<string> => {
  const google = await loadGis();
  return new Promise((resolve, reject) => {
    google.accounts.oauth2
      .initTokenClient({
        client_id: clientId,
        scope: SCOPE,
        callback: (r) =>
          r.access_token
            ? resolve(r.access_token)
            : reject(
                new DriveError(
                  "denied",
                  "Allow access to the app's hidden Drive folder and try again.",
                ),
              ),
        error_callback: (e) =>
          reject(
            e.type === "popup_closed"
              ? new DriveError("cancelled", "Sign-in was cancelled.")
              : new DriveError(
                  "denied",
                  "Allow access to the app's hidden Drive folder and try again.",
                ),
          ),
      })
      .requestAccessToken();
  });
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** fetch with a bearer token; retries 429/5xx up to 3 times with backoff. */
const api = async (url: string, init: RequestInit = {}): Promise<Response> => {
  for (let attempt = 0; ; attempt++) {
    let res: Response;
    try {
      res = await fetch(url, {
        ...init,
        headers: { ...init.headers, Authorization: `Bearer ${token}` },
      });
    } catch {
      throw new DriveError(
        "network",
        "Couldn't reach Google Drive. Check your connection and try again.",
      );
    }
    if ((res.status === 429 || res.status >= 500) && attempt < 3) {
      await wait(500 * 2 ** attempt);
      continue;
    }
    if (res.status === 401 || res.status === 403) {
      token = null;
      throw new DriveError(
        "denied",
        "Allow access to the app's hidden Drive folder and try again.",
      );
    }
    if (!res.ok) {
      throw new DriveError(
        "failed",
        `Google Drive returned an error (${res.status}). Try again in a moment.`,
      );
    }
    return res;
  }
};

const multipart = (metadata: object, content: object) => {
  const boundary = `deck${Math.random().toString(36).slice(2)}`;
  const body =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(content)}\r\n` +
    `--${boundary}--`;
  return {
    body,
    headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
  };
};

export type SendResult = { created: boolean };

/** Create `deck-<id>.json` in the app folder, or update it if it exists. */
export const sendDeck = async (
  clientId: string,
  deck: Deck,
): Promise<SendResult> => {
  if (!token) token = await requestToken(clientId);

  const name = deckFileName(deck);
  const query = encodeURIComponent(`name = '${name}'`);
  const found = await api(
    `${FILES}?spaces=appDataFolder&q=${query}&fields=files(id,name)`,
  );
  const existing: { files?: Array<{ id: string }> } = await found.json();
  const existingId = existing.files?.[0]?.id;

  const fresh = buildDeckFile(deck, new Date().toISOString());

  if (existingId) {
    // Keep the scores and archive state the app has added to the copy that is already there.
    let current: unknown = null;
    try {
      current = await (await api(`${FILES}/${existingId}?alt=media`)).json();
    } catch {
      current = null;
    }
    const file = keepExistingState(fresh, current);
    const { body, headers } = multipart({ name }, file);
    await api(`${UPLOAD}/${existingId}?uploadType=multipart&fields=id`, {
      method: "PATCH",
      headers,
      body,
    });
    return { created: false };
  }

  const { body, headers } = multipart(
    { name, parents: ["appDataFolder"] },
    fresh,
  );
  await api(`${UPLOAD}?uploadType=multipart&fields=id`, {
    method: "POST",
    headers,
    body,
  });
  return { created: true };
};

export type DriveDeck = { id: string; deck: Deck };

const toDeck = (raw: unknown): Deck | null => {
  if (typeof raw !== "object" || raw === null) return null;
  const f = raw as Record<string, unknown>;
  if (f.deletedAt || f.isArchived === true) return null;
  if (typeof f.id !== "string" || typeof f.title !== "string") return null;
  if (!Array.isArray(f.questions)) return null;
  const questions = f.questions.flatMap((q) => {
    const c = q as Record<string, unknown>;
    if (typeof c?.question !== "string" || typeof c?.answer !== "string")
      return [];
    return [
      {
        id: typeof c.id === "string" ? c.id : crypto.randomUUID(),
        question: c.question,
        answer: c.answer,
        ...(typeof c.hint === "string" && c.hint ? { hint: c.hint } : {}),
      },
    ];
  });
  if (questions.length === 0) return null;
  return {
    id: f.id,
    title: f.title,
    passMark: typeof f.passMark === "number" ? f.passMark : 70,
    questions,
  };
};

/** Read the decks in the app folder. Deleted, archived and unreadable files are skipped. */
export const listDecks = async (clientId: string): Promise<Deck[]> => {
  if (!token) token = await requestToken(clientId);
  const query = encodeURIComponent("name contains 'deck-'");
  const found = await api(
    `${FILES}?spaces=appDataFolder&q=${query}&pageSize=100&fields=files(id,name)`,
  );
  const { files = [] }: { files?: Array<{ id: string; name: string }> } =
    await found.json();
  const decks = await Promise.all(
    files
      .filter((f) => /^deck-.*\.json$/.test(f.name))
      .map(async (f) => {
        try {
          return toDeck(await (await api(`${FILES}/${f.id}?alt=media`)).json());
        } catch {
          return null;
        }
      }),
  );
  return decks
    .filter((d): d is Deck => d !== null)
    .sort((a, b) => a.title.localeCompare(b.title));
};

export const disconnect = () => {
  const current = token;
  token = null;
  if (current && window.google) window.google.accounts.oauth2.revoke(current);
};
