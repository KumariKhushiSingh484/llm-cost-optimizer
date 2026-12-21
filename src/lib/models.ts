
export type ModelTier = "flagship" | "mid-tier" | "smallest";

export type ProviderModel = {
  id: string;
  name: string;
  provider: string;
  tier: ModelTier;

  // USD per 1 million tokens
  inputPricePerMillion: number;
  outputPricePerMillion: number;

  cachedInputPricePerMillion: number | null;
  cacheWritePricePerMillion: number | null;

  batchInputPricePerMillion: number | null;
  batchOutputPricePerMillion: number | null;

  pricingVerified: boolean;
  source: string;
  checkedOn: string;
  pricingNote?: string;
  availability: "production" | "preview";
};

export const PRICING_CHECKED_ON = "2026-12-21";

const SOURCES = {
  openai: "https://developers.openai.com/api/docs/pricing",
  anthropic:
    "https://platform.claude.com/docs/en/about-claude/pricing",
  gemini:
    "https://ai.google.dev/gemini-api/docs/pricing",
  googleCloud:
    "https://cloud.google.com/model-garden/pricing",
  mistral: "https://docs.mistral.ai/inference/pricing",
  deepseek:
    "https://api-docs.deepseek.com/quick_start/pricing/",
  groq: "https://console.groq.com/docs/models",
};

export const MODEL_CATALOGUE: ProviderModel[] = [
  // --------------------------------------------------
  // OPENAI
  // --------------------------------------------------

  {
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    provider: "OpenAI",
    tier: "flagship",
    inputPricePerMillion: 8,
    outputPricePerMillion: 40,
    cachedInputPricePerMillion: 0.4,
    cacheWritePricePerMillion: 10,
    batchInputPricePerMillion: 4,
    batchOutputPricePerMillion: 20,
    pricingVerified: true,
    source: SOURCES.openai,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Standard short-context pricing. Cache write rate shown for 30-minute retention. Batch rates use the published 50% discount assumption.",
  },

  {
    id: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    provider: "OpenAI",
    tier: "mid-tier",
    inputPricePerMillion: 2,
    outputPricePerMillion: 10,
    cachedInputPricePerMillion: 0.1,
    cacheWritePricePerMillion: 2.5,
    batchInputPricePerMillion: 1,
    batchOutputPricePerMillion: 5,
    pricingVerified: true,
    source: SOURCES.openai,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote: "30-minute cache-write rate. Short-context standard pricing.",
  },

  {
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    provider: "OpenAI",
    tier: "smallest",
    inputPricePerMillion: 0.1,
    outputPricePerMillion: 0.5,
    cachedInputPricePerMillion: 0.01,
    cacheWritePricePerMillion: 0.125,
    batchInputPricePerMillion: 0.05,
    batchOutputPricePerMillion: 0.25,
    pricingVerified: true,
    source: SOURCES.openai,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote: "30-minute cache-write rate. Short-context standard pricing.",
  },

  // --------------------------------------------------
  // ANTHROPIC
  // --------------------------------------------------

  {
    id: "claude-fable-5-2",
    name: "Claude Fable 5.2",
    provider: "Anthropic",
    tier: "flagship",
    inputPricePerMillion: 8,
    outputPricePerMillion: 40,
    cachedInputPricePerMillion: 0.2,
    cacheWritePricePerMillion: 10,
    batchInputPricePerMillion: 4,
    batchOutputPricePerMillion: 20,
    pricingVerified: true,
    source: SOURCES.anthropic,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Five-minute cache write. One-hour cache write is $16/M. Batch rates are 50% of standard.",
  },

  {
    id: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    provider: "Anthropic",
    tier: "mid-tier",
    inputPricePerMillion: 2,
    outputPricePerMillion: 10,
    cachedInputPricePerMillion: 0.1,
    cacheWritePricePerMillion: 2.5,
    batchInputPricePerMillion: 1,
    batchOutputPricePerMillion: 5,
    pricingVerified: true,
    source: SOURCES.anthropic,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Five-minute cache write. One-hour cache write is $4/M. Batch rates are 50% of standard.",
  },

  {
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    provider: "Anthropic",
    tier: "smallest",
    inputPricePerMillion: 0.1,
    outputPricePerMillion: 0.5,
    cachedInputPricePerMillion: 0.01,
    cacheWritePricePerMillion: 0.125,
    batchInputPricePerMillion: 0.05,
    batchOutputPricePerMillion: 0.25,
    pricingVerified: true,
    source: SOURCES.anthropic,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Base rates are from the published starting price. Verify prompt-length pricing before estimating long-context workloads.",
  },

  // --------------------------------------------------
  // GOOGLE GEMINI
  // --------------------------------------------------

  {
    id: "gemini-3.1-pro-preview",
    name: "Gemini 3.1 Pro Preview",
    provider: "Google Gemini",
    tier: "flagship",
    inputPricePerMillion: 0,
    outputPricePerMillion: 0,
    cachedInputPricePerMillion: null,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingVerified: false,
    source: SOURCES.gemini,
    checkedOn: PRICING_CHECKED_ON,
    availability: "preview",
    pricingNote:
      "Excluded from calculations until the exact Gemini Developer API pricing row is verified. Do not substitute Vertex AI pricing.",
  },

  {
    id: "gemini-3.8-flash",
    name: "Gemini 3.8 Flash",
    provider: "Google Gemini",
    tier: "mid-tier",
    inputPricePerMillion: 0,
    outputPricePerMillion: 0,
    cachedInputPricePerMillion: null,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingVerified: false,
    source: SOURCES.gemini,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Effective-date and Developer API price verification required before calculation.",
  },

  {
    id: "gemini-3.1-flash-lite",
    name: "Gemini 3.1 Flash-Lite",
    provider: "Google Gemini",
    tier: "smallest",
    inputPricePerMillion: 0,
    outputPricePerMillion: 0,
    cachedInputPricePerMillion: null,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingVerified: false,
    source: SOURCES.gemini,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Excluded until exact Developer API pricing is verified.",
  },

  // --------------------------------------------------
  // MISTRAL
  // --------------------------------------------------

  {
    id: "mistral-large-4-0",
    name: "Mistral Large 4",
    provider: "Mistral",
    tier: "flagship",
    inputPricePerMillion: 0.7,
    outputPricePerMillion: 2.1,
    cachedInputPricePerMillion: 0.07,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingVerified: true,
    source: SOURCES.mistral,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Published cached-input rate is $0.07/M. No separate cache-write rate included.",
  },

  {
    id: "mistral-small-2603",
    name: "Mistral Small 4",
    provider: "Mistral",
    tier: "mid-tier",
    inputPricePerMillion: 0.15,
    outputPricePerMillion: 0.6,
    cachedInputPricePerMillion: null,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingVerified: true,
    source: SOURCES.mistral,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote: "No cached-input price is published in the checked table.",
  },

  {
    id: "ministral-3b-2512",
    name: "Ministral 3 3B",
    provider: "Mistral",
    tier: "smallest",
    inputPricePerMillion: 0.1,
    outputPricePerMillion: 0.1,
    cachedInputPricePerMillion: null,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingVerified: true,
    source: SOURCES.mistral,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote: "Standard input/output pricing.",
  },

  // --------------------------------------------------
  // DEEPSEEK
  // --------------------------------------------------

  {
    id: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    provider: "DeepSeek",
    tier: "flagship",
    inputPricePerMillion: 1.32,
    outputPricePerMillion: 3.96,
    cachedInputPricePerMillion: 0.044,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingVerified: true,
    source: SOURCES.deepseek,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Peak rates: cache miss $1.32/M, cache hit $0.044/M, output $3.96/M. Off-peak rates are half.",
  },

  {
    id: "deepseek-flash",
    name: "DeepSeek V4.1 Flash",
    provider: "DeepSeek",
    tier: "smallest",
    inputPricePerMillion: 0.3,
    outputPricePerMillion: 1.2,
    cachedInputPricePerMillion: 0.006,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingVerified: true,
    source: SOURCES.deepseek,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Use API ID deepseek-flash. Peak cache miss $0.30/M, cache hit $0.006/M, output $1.20/M. Off-peak rates are half.",
  },

  // --------------------------------------------------
  // HOSTED OPEN-WEIGHT — GROQ
  // --------------------------------------------------

  {
    id: "openai/gpt-oss-120b",
    name: "GPT-OSS 120B (Groq)",
    provider: "Hosted Open-Weight",
    tier: "flagship",
    inputPricePerMillion: 0.33,
    outputPricePerMillion: 0.71,
    cachedInputPricePerMillion: 0.17,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingVerified: true,
    source:
      "https://console.groq.com/docs/model/openai/gpt-oss-120b",
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote: "Groq published cached-input rate is $0.17/M.",
  },

  {
    id: "qwen/qwen3.8-27b",
    name: "Qwen 3.8 27B (Groq)",
    provider: "Hosted Open-Weight",
    tier: "mid-tier",
    inputPricePerMillion: 0.8,
    outputPricePerMillion: 4,
    cachedInputPricePerMillion: null,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingVerified: true,
    source:
      "https://console.groq.com/docs/model/qwen/qwen3.8-27b",
    checkedOn: PRICING_CHECKED_ON,
    availability: "preview",
    pricingNote:
      "Preview model. Price verified, but availability is subject to change.",
  },

  {
    id: "openai/gpt-oss-20b",
    name: "GPT-OSS 20B (Groq)",
    provider: "Hosted Open-Weight",
    tier: "smallest",
    inputPricePerMillion: 0.17,
    outputPricePerMillion: 0.36,
    cachedInputPricePerMillion: 0.09,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingVerified: true,
    source:
      "https://console.groq.com/docs/model/openai/gpt-oss-20b",
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote: "Groq published cached-input rate is $0.09/M.",
  },
];

// Provider list used by the workload form.
export const PROVIDERS = [
  "OpenAI",
  "Anthropic",
  "Google Gemini",
  "Mistral",
  "DeepSeek",
  "Hosted Open-Weight",
] as const;

export function getModelsByProvider(provider: string) {
  return MODEL_CATALOGUE.filter(
    (model) => model.provider === provider
  );
}

export function getModelById(modelId: string) {
  return MODEL_CATALOGUE.find(
    (model) => model.id === modelId
  );
}

export function getVerifiedModelsByProvider(provider: string) {
  return MODEL_CATALOGUE.filter(
    (model) =>
      model.provider === provider &&
      model.pricingVerified
  );
}

export function getVerifiedModelById(modelId: string) {
  return MODEL_CATALOGUE.find(
    (model) =>
      model.id === modelId &&
      model.pricingVerified
  );
}

export function getProductionModels() {
  return MODEL_CATALOGUE.filter(
    (model) => model.availability === "production"
  );
}

export function getCalculableModels() {
  return MODEL_CATALOGUE.filter(
    (model) =>
      model.pricingVerified &&
      model.inputPricePerMillion > 0 &&
      model.outputPricePerMillion > 0
  );
}
