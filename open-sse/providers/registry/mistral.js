export default {
  id: "mistral",
  priority: 80,
  alias: "mistral",
  display: {
    name: "Mistral",
    icon: "air",
    color: "#FF7000",
    textIcon: "MI",
    website: "https://mistral.ai",
    notice: {
      apiKeyUrl: "https://console.mistral.ai/api-keys",
    },
  },
  category: "apikey",
  transport: {
    baseUrl: "https://api.mistral.ai/v1/chat/completions",
    validateUrl: "https://api.mistral.ai/v1/models",
    quirks: {
      dropClientMetadata: true,
    },
  },
  models: [
    { id: "mistral-large-latest", name: "Mistral Large 4" },
    { id: "mistral-5-nano", name: "Mistral 5 Nano (Preview)" },
    { id: "mistral-5-flash", name: "Mistral 5 Flash (Preview)" },
    { id: "zai-glm-5-4", name: "GLM 5.4" },
    { id: "codestral-latest", name: "Codestral" },
    { id: "mistral-medium-latest", name: "Mistral Medium 3" },
    { id: "mistral-embed", name: "Mistral Embed", kind: "embedding" },
  ],
  serviceKinds: ["llm","imageToText","embedding"],
  embeddingConfig: { baseUrl: "https://api.mistral.ai/v1/embeddings", authType: "apikey", authHeader: "bearer" },
  zdr: {
    mode: "account",
    note: "API prompts and responses are kept for 30 days to check for abuse. Pay-as-you-go customers can ask Mistral support for zero retention (each request is reviewed); once approved it shows under Admin Panel → Vibe → Privacy and covers plain API calls like chat, but not Agents, Batch, Files or Conversations.",
    docs: "https://docs.mistral.ai/admin/monitor-comply/zero-data-retention",
  },
};
