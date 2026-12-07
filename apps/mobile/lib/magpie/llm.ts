export type ProviderId = "openai" | "anthropic" | "google" | "groq" | "custom";

export type LlmConfig = {
  provider: ProviderId;
  model: string;
  apiKey: string;
  /** Only for "custom": the root of an OpenAI-compatible API. */
  baseUrl?: string;
};

export const providers: {
  id: ProviderId;
  label: string;
  defaultModel: string;
  /** Suggestions for the dropdown; any other name can be typed. */
  models: string[];
}[] = [
  {
    id: "openai",
    label: "OpenAI",
    defaultModel: "gpt-4o-mini",
    models: ["gpt-4o-mini", "gpt-4o", "gpt-4.1-mini", "gpt-4.1"],
  },
  {
    id: "anthropic",
    label: "Anthropic",
    defaultModel: "claude-haiku-5-5",
    models: ["claude-haiku-5-5", "claude-sonnet-5-5", "claude-opus-5-5"],
  },
  {
    id: "google",
    label: "Google",
    defaultModel: "gemini-2.0-flash",
    models: ["gemini-2.0-flash", "gemini-2.5-flash", "gemini-2.5-pro"],
  },
  {
    id: "groq",
    label: "Groq",
    defaultModel: "llama-3.3-70b-versatile",
    models: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"],
  },
  {
    id: "custom",
    label: "Custom (OpenAI-compatible)",
    defaultModel: "",
    models: [],
  },
];

const openAiUrls: Partial<Record<ProviderId, string>> = {
  openai: "https://api.openai.com/v1",
  groq: "https://api.groq.com/openai/v1",
};

export const defaultModel = (provider: ProviderId) =>
  providers.find((p) => p.id === provider)?.defaultModel ?? "";

type Request = { url: string; init: RequestInit };

/** The HTTP request that asks one provider one question. */
export const buildRequest = (
  { provider, model, apiKey, baseUrl }: LlmConfig,
  system: string,
  user: string,
): Request => {
  const json = { "Content-Type": "application/json" };
  if (provider === "anthropic") {
    return {
      url: "https://api.anthropic.com/v1/messages",
      init: {
        method: "POST",
        headers: {
          ...json,
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: 8000,
          system,
          messages: [{ role: "user", content: user }],
        }),
      },
    };
  }
  if (provider === "google") {
    return {
      url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      init: {
        method: "POST",
        headers: { ...json, "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: user }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
      },
    };
  }
  return {
    url: `${(openAiUrls[provider] ?? baseUrl ?? "").replace(/\/+$/, "")}/chat/completions`,
    init: {
      method: "POST",
      headers: { ...json, Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    },
  };
};

/** The answer text inside a provider's response, or null if it isn't there. */
export const readAnswer = (provider: ProviderId, body: any): string | null => {
  const text =
    provider === "anthropic"
      ? body?.content?.find?.((part: any) => part?.type === "text")?.text
      : provider === "google"
        ? body?.candidates?.[0]?.content?.parts?.[0]?.text
        : body?.choices?.[0]?.message?.content;
  return typeof text === "string" && text.trim() ? text : null;
};

export class LlmError extends Error {}

const errorText = (body: any, status: number) => {
  const detail = body?.error?.message ?? body?.error ?? null;
  if (status === 401 || status === 403) {
    return "The provider rejected the API key. Check it in Settings.";
  }
  return typeof detail === "string"
    ? `The provider said: ${detail}`
    : `The provider returned an error (${status}).`;
};

export const askModel = async (
  config: LlmConfig,
  system: string,
  user: string,
  fetcher: typeof fetch = fetch,
): Promise<string> => {
  const { url, init } = buildRequest(config, system, user);
  let res: Response;
  try {
    res = await fetcher(url, init);
  } catch {
    throw new LlmError("Couldn't reach the provider. Check your connection.");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new LlmError(errorText(body, res.status));
  const answer = readAnswer(config.provider, body);
  if (!answer) throw new LlmError("The provider sent back an empty answer.");
  return answer;
};
