// [fork] Model listing for connections upstream's live catalog does not cover.
import { PROVIDERS } from "open-sse/config/providers.js";
import { getModelsByProviderId } from "open-sse/config/providerModels.js";
import { discoverConnectionModels, withModelCapabilities } from "./discovery.js";

// Some upstream /models endpoints hang instead of erroring, which would leave the request open forever.
const MODELS_FETCH_TIMEOUT_MS = 10_000;

export const modelsFetchSignal = () => AbortSignal.timeout(MODELS_FETCH_TIMEOUT_MS);

export const isTimeoutError = (error) => error?.name === "TimeoutError" || error?.name === "AbortError";

// Registry transports point at the chat endpoint; /models sits next to it.
const OPENAI_CHAT_SUFFIXES = ["/chat/completions", "/responses", "/completions"];

const resolveRegistryModelsUrl = (providerId) => {
  const transport = PROVIDERS[providerId];
  if (!transport || (transport.format || "openai") !== "openai") return null;
  const baseUrl = (transport.baseUrl || "").replace(/\/$/, "");
  if (!baseUrl) return null;
  const suffix = OPENAI_CHAT_SUFFIXES.find((candidate) => baseUrl.endsWith(candidate));
  return `${suffix ? baseUrl.slice(0, -suffix.length) : baseUrl}/models`;
};

const parseModels = (data) => {
  if (Array.isArray(data)) return data;
  return data?.data || data?.models || data?.results || [];
};

// Try the derived /models endpoint, then the static catalog.
const resolveRegistryProviderModels = async (connection) => {
  const { provider } = connection;
  const transport = PROVIDERS[provider] || {};
  const url = resolveRegistryModelsUrl(provider);
  const token = connection.accessToken || connection.apiKey;
  const staticModels = getModelsByProviderId(provider).map((model) => ({ ...model, name: model.name || model.id }));
  const fallback = () => (staticModels.length > 0
    ? { models: staticModels }
    : { error: `Provider ${provider} does not support models listing`, status: 400 });

  if (!url || !token) return fallback();

  const authHeader = transport.auth?.header || "Authorization";
  const authValue = (transport.auth?.scheme || "bearer") === "bearer" ? `Bearer ${token}` : token;

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { "Content-Type": "application/json", ...transport.headers, [authHeader]: authValue },
      signal: modelsFetchSignal(),
    });
    if (!response.ok) {
      console.warn(`Failed to fetch models from ${provider}: ${response.status}`);
      return fallback();
    }
    const models = parseModels(await response.json());
    return models.length > 0 ? { models } : fallback();
  } catch (error) {
    console.warn(`Failed to fetch models from ${provider}: ${error.name}`);
    return fallback();
  }
};

/** Upstream discovery first; providers it has no endpoint for (status 400) use the registry. */
export async function discoverWithRegistryFallback(connection) {
  const discovered = await discoverConnectionModels(connection);
  if (!discovered.error || discovered.status !== 400) return discovered;

  const result = await resolveRegistryProviderModels(connection);
  if (result.error) return result;
  return { ...result, models: withModelCapabilities(connection.provider, result.models) };
}
