import { googleClientId } from "../lib/flashcards/config";
import {
  disconnect,
  DriveError,
  isSignedIn,
  sendDeck,
} from "../lib/flashcards/drive";
import {
  conversationPrompt,
  deckLink,
  downloadName,
  pagePrompt,
  parseDeck,
  readDeckFromHash,
  toImportJson,
  type ParseResult,
} from "@flashcards/shared";

const prompts = { page: pagePrompt, chat: conversationPrompt } as const;
type PromptId = keyof typeof prompts;

const byId = <T extends HTMLElement>(id: string) => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el as T;
};

const promptBox = byId<HTMLPreElement>("prompt");
const panel = byId<HTMLElement>("prompt-panel");
const copyPromptBtn = byId<HTMLButtonElement>("copy-prompt");
const textarea = byId<HTMLTextAreaElement>("deck-json");
const quizLink = byId<HTMLAnchorElement>("take-quiz");
const fileInput = byId<HTMLInputElement>("deck-file");
const preview = byId<HTMLElement>("preview");
const sendBtn = byId<HTMLButtonElement>("send");
const downloadBtn = byId<HTMLButtonElement>("download");
const copyJsonBtn = byId<HTMLButtonElement>("copy-json");
const statusBox = byId<HTMLElement>("status");
const disconnectBtn = byId<HTMLButtonElement>("disconnect");
const tabs = [...document.querySelectorAll<HTMLButtonElement>("[data-tab]")];

let active: PromptId = "page";
let result: ParseResult | null = null;
let busy = false;

const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

/** Shows "Copied" on a button for two seconds. */
const flash = (button: HTMLButtonElement, label: string) => {
  button.textContent = "Copied";
  setTimeout(() => (button.textContent = label), 2000);
};

const say = (tone: "info" | "success" | "error", text: string) => {
  statusBox.replaceChildren();
  if (!text) return;
  const p = document.createElement("p");
  p.className = `status-${tone}`;
  p.textContent = text;
  statusBox.append(p);
};

const selectTab = (id: PromptId) => {
  active = id;
  promptBox.textContent = prompts[id];
  panel.setAttribute("aria-labelledby", `tab-${id}`);
  for (const tab of tabs) {
    tab.setAttribute("aria-selected", String(tab.dataset.tab === id));
  }
};

const deck = () => (result?.ok ? result.deck : null);

const li = (text: string) => {
  const item = document.createElement("li");
  item.textContent = text;
  return item;
};

/** Text only (textContent), so nothing the AI wrote can run as markup. */
const renderPreview = () => {
  preview.replaceChildren();
  if (!result) {
    const p = document.createElement("p");
    p.textContent = "Your deck will show up here once you paste it.";
    preview.append(p);
    return;
  }
  if (!result.ok) {
    preview.setAttribute("role", "alert");
    const head = document.createElement("p");
    head.className = "status-error strong";
    head.textContent = "This deck can't be used yet:";
    const list = document.createElement("ul");
    list.className = "status-error";
    list.append(...result.errors.map(li));
    preview.append(head, list);
    return;
  }
  preview.removeAttribute("role");
  const { deck: d, warnings } = result;
  const title = document.createElement("p");
  title.className = "deck-title";
  title.textContent = d.title;
  const meta = document.createElement("p");
  const n = d.questions.length;
  meta.textContent = `${n} card${n === 1 ? "" : "s"} · pass mark ${d.passMark}%`;
  const list = document.createElement("ol");
  list.className = "preview-list";
  list.append(...d.questions.slice(0, 3).map((q) => li(q.question)));
  preview.append(title, meta, list);
  for (const w of warnings) {
    const p = document.createElement("p");
    p.className = "ink";
    p.textContent = `Heads up: ${w}`;
    preview.append(p);
  }
};

const refresh = () => {
  const ready = deck() !== null;
  sendBtn.disabled = !ready || busy || !googleClientId;
  sendBtn.textContent = busy ? "Sending…" : "Send to my app";
  downloadBtn.disabled = !ready;
  copyJsonBtn.disabled = !ready;
  disconnectBtn.hidden = !isSignedIn();
  const current = deck();
  quizLink.hidden = current === null;
  if (current) quizLink.href = deckLink("/quiz", toImportJson(current));
};

const readText = (text: string) => {
  result = text.trim() ? parseDeck(text) : null;
  say("info", "");
  renderPreview();
  refresh();
};

for (const tab of tabs) {
  tab.addEventListener("click", () => selectTab(tab.dataset.tab as PromptId));
}

copyPromptBtn.addEventListener("click", async () => {
  if (await copyText(prompts[active])) flash(copyPromptBtn, "Copy prompt");
});

textarea.addEventListener("input", () => readText(textarea.value));

fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  textarea.value = await file.text();
  readText(textarea.value);
  fileInput.value = "";
});

sendBtn.addEventListener("click", async () => {
  const d = deck();
  if (!d) return;
  busy = true;
  refresh();
  say("info", "Waiting for Google…");
  try {
    const { created } = await sendDeck(googleClientId, d);
    const n = d.questions.length;
    say(
      "success",
      `Sent "${d.title}" (${n} card${n === 1 ? "" : "s"})${
        created ? "" : ", updating the copy already in your Drive"
      }. Open Mobile Flashcards on your phone; the deck appears after the next sync (it syncs when you open the app, or tap the dot at the top right).`,
    );
  } catch (e) {
    say(
      e instanceof DriveError && e.kind === "cancelled" ? "info" : "error",
      e instanceof Error ? e.message : "Something went wrong. Try again.",
    );
  } finally {
    busy = false;
    refresh();
  }
});

downloadBtn.addEventListener("click", () => {
  const d = deck();
  if (!d) return;
  const url = URL.createObjectURL(
    new Blob([toImportJson(d)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = downloadName(d.title);
  a.click();
  URL.revokeObjectURL(url);
});

copyJsonBtn.addEventListener("click", async () => {
  const d = deck();
  if (!d) return;
  if (await copyText(toImportJson(d))) flash(copyJsonBtn, "Copy JSON");
  else say("error", "Couldn't copy. Use Download instead.");
});

disconnectBtn.addEventListener("click", () => {
  disconnect();
  say("info", "Disconnected from Google.");
  refresh();
});

// A link from the plugin carries a deck after the "#": fill the box with it, then drop it from the address.
const linked = readDeckFromHash(location.hash);
if (linked !== null) {
  textarea.value = linked;
  readText(linked);
  history.replaceState(null, "", location.pathname);
  if (deck())
    say(
      "info",
      "Loaded the deck from the link. Check it, then press Send to my app.",
    );
}

selectTab("page");
refresh();
