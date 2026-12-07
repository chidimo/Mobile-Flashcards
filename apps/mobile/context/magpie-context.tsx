import { llmSettingsKey, magpieStoreKey } from "@/constants";
import { mergeSaved } from "@/lib/magpie/backup";
import { addBulk, BulkRow } from "@/lib/magpie/bulk";
import {
  addGroup,
  addItem,
  applyMeta,
  deleteGroup,
  removeItem,
  setItemGroup,
  setItemTags,
} from "@/lib/magpie/items";
import { defaultModel, LlmConfig, ProviderId } from "@/lib/magpie/llm";
import { fetchMetadata } from "@/lib/magpie/metadata";
import { emptyStore, MagpieStore } from "@/lib/magpie/types";
import { readFromStorage, setItemToStorage } from "@/lib/work-with-storage";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import {
  createContext,
  PropsWithChildren,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const API_KEY = "llmApiKey";

type LlmSettings = {
  provider: ProviderId;
  model: string;
  baseUrl?: string;
};

type MagpieContext = {
  store: MagpieStore;
  isLoaded: boolean;
  /** Saves a link or note, then fetches the link's preview in the background. */
  save: (input: string) => void;
  /** Saves many links at once (from a CSV or a chat export); returns how many were new. */
  saveMany: (rows: BulkRow[]) => { added: number; skipped: number };
  setGroup: (itemId: string, groupId: string | null) => void;
  setTags: (itemId: string, tags: string[]) => void;
  remove: (itemId: string) => void;
  /** Adds a group and returns its id (null when the name is empty or taken). */
  createGroup: (name: string) => string | null;
  removeGroup: (groupId: string) => void;
  /** Adds backed-up items and groups, leaving what is already here as it is. */
  importSaved: (incoming: MagpieStore) => {
    addedItems: number;
    addedGroups: number;
  };
  /** The provider, model and key for quiz making, or null until all are set. */
  llm: LlmConfig | null;
  llmSettings: LlmSettings;
  saveLlm: (settings: LlmSettings & { apiKey: string }) => void;
  /** Forgets the provider, model, URL and key. */
  clearLlm: () => void;
};

const Ctx = createContext<MagpieContext | null>(null);

const defaultSettings: LlmSettings = {
  provider: "openai",
  model: defaultModel("openai"),
};

export function MagpieProvider({ children }: Readonly<PropsWithChildren>) {
  const [apiKey, setApiKey] = useState("");
  const [isLoaded, setIsLoaded] = useState(false);
  const [store, setStore] = useState<MagpieStore>(emptyStore);
  const [llmSettings, setLlmSettings] = useState(defaultSettings);
  // The latest store for async work, so a preview that arrives later never overwrites newer edits.
  const storeRef = useRef(store);

  useEffect(() => {
    void (async () => {
      const saved = await readFromStorage<MagpieStore>(magpieStoreKey);
      if (saved) {
        // Defaults first, so a store saved before a key existed still has it.
        const loaded = { ...emptyStore, ...saved };
        storeRef.current = loaded;
        setStore(loaded);
      }
      const settings = await readFromStorage<LlmSettings>(llmSettingsKey);
      if (settings) setLlmSettings(settings);
      setApiKey((await SecureStore.getItemAsync(API_KEY)) ?? "");
      setIsLoaded(true);
    })();
  }, []);

  const commit = (next: MagpieStore) => {
    storeRef.current = next;
    setStore(next);
    void setItemToStorage(next, magpieStoreKey);
  };

  // Previews load a few at a time so a big import doesn't open hundreds of requests at once.
  const loadPreviews = async (links: { id: string; url: string }[]) => {
    const queue = [...links];
    const worker = async () => {
      for (let link = queue.shift(); link; link = queue.shift()) {
        const meta = await fetchMetadata(link.url);
        if (meta) commit(applyMeta(storeRef.current, link.id, meta));
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  };

  const value = useMemo<MagpieContext>(
    () => ({
      store,
      isLoaded,
      save(input) {
        const id = Crypto.randomUUID();
        const next = addItem(
          storeRef.current,
          input,
          id,
          new Date().toISOString(),
        );
        if (next === storeRef.current) return;
        commit(next);
        const url = next.items.find((item) => item.id === id)?.url;
        if (!url) return;
        void fetchMetadata(url).then((meta) => {
          if (meta) commit(applyMeta(storeRef.current, id, meta));
        });
      },
      saveMany(rows) {
        const { next, added, skipped } = addBulk(
          storeRef.current,
          rows,
          Crypto.randomUUID,
          new Date().toISOString(),
        );
        if (added.length === 0) return { added: 0, skipped };
        commit(next);
        void loadPreviews(
          added.flatMap((item) =>
            item.url ? [{ id: item.id, url: item.url }] : [],
          ),
        );
        return { added: added.length, skipped };
      },
      setGroup: (itemId, groupId) =>
        commit(setItemGroup(storeRef.current, itemId, groupId)),
      setTags: (itemId, tags) =>
        commit(setItemTags(storeRef.current, itemId, tags)),
      remove: (itemId) => commit(removeItem(storeRef.current, itemId)),
      createGroup(name) {
        const id = Crypto.randomUUID();
        const next = addGroup(storeRef.current, name, id);
        if (next === storeRef.current) return null;
        commit(next);
        return id;
      },
      removeGroup: (groupId) => commit(deleteGroup(storeRef.current, groupId)),
      importSaved(incoming) {
        const { next, addedItems, addedGroups } = mergeSaved(
          storeRef.current,
          incoming,
        );
        if (addedItems > 0 || addedGroups > 0) commit(next);
        return { addedItems, addedGroups };
      },
      llm:
        apiKey && (llmSettings.provider !== "custom" || llmSettings.baseUrl)
          ? { ...llmSettings, apiKey }
          : null,
      llmSettings,
      saveLlm({ provider, model, baseUrl, apiKey: key }) {
        const settings: LlmSettings = {
          provider,
          model: model.trim() || defaultModel(provider),
          baseUrl: provider === "custom" ? baseUrl?.trim() : undefined,
        };
        setLlmSettings(settings);
        void setItemToStorage(settings, llmSettingsKey);
        const trimmed = key.trim();
        // A new key replaces the old one; there is no editing in place.
        if (trimmed) {
          setApiKey(trimmed);
          void SecureStore.setItemAsync(API_KEY, trimmed);
        }
      },
      clearLlm() {
        setLlmSettings(defaultSettings);
        void setItemToStorage(defaultSettings, llmSettingsKey);
        setApiKey("");
        void SecureStore.deleteItemAsync(API_KEY);
      },
    }),
    // commit only uses a ref and setters
    [store, isLoaded, llmSettings, apiKey],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useMagpie = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useMagpie must be used inside MagpieProvider");
  return ctx;
};
