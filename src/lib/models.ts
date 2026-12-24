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

  // Optional long-context pricing
  longContextThreshold?: number;
  longInputPricePerMillion?: number;
  longOutputPricePerMillion?: number;
  longCachedInputPricePerMillion?: number | null;
  longCacheWritePricePerMillion?: number | null;
  longBatchInputPricePerMillion?: number | null;
  longBatchOutputPricePerMillion?: number | null;

  pricingVerified: boolean;
  source: string;
  checkedOn: string;
  pricingNote?: string;
  availability: "production" | "preview";
};

export const PRICING_CHECKED_ON = "2026-12-24";

const SOURCES = {
  openai: "https://developers.openai.com/api/docs/pricing",
  anthropic: "https://platform.claude.com/docs/en/about-claude/pricing",
  gemini: "https://ai.google.dev/gemini-api/docs/pricing",
  mistral: "https://docs.mistral.ai/inference/pricing",
  deepseek: "https://api-docs.deepseek.com/quick_start/pricing/",
  groq: "https://console.groq.com/docs/models",
};

export const MODEL_CATALOGUE: ProviderModel[] = [
  // ==================================================
  // OPENAI
  // Official API pricing
  // Long-context rates apply above 272,000 input tokens.
  // ==================================================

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

    longContextThreshold: 272000,
    longInputPricePerMillion: 16,
    longOutputPricePerMillion: 60,
    longCachedInputPricePerMillion: 0.8,
    longCacheWritePricePerMillion: 20,
    longBatchInputPricePerMillion: 8,
    longBatchOutputPricePerMillion: 30,

    pricingVerified: true,
    source: SOURCES.openai,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Standard Short-context pricing. Above 272,000 input tokens, Long rates apply to all input and output tokens. Cache write uses 30-minute retention.",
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

    longContextThreshold: 272000,
    longInputPricePerMillion: 4,
    longOutputPricePerMillion: 15,
    longCachedInputPricePerMillion: 0.2,
    longCacheWritePricePerMillion: 5,
    longBatchInputPricePerMillion: 2,
    longBatchOutputPricePerMillion: 7.5,

    pricingVerified: true,
    source: SOURCES.openai,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Standard Short-context pricing. Above 272,000 input tokens, Long rates apply to all input and output tokens. Cache write uses 30-minute retention.",
  },

  {
    id: "gpt-6.1-terra",
    name: "GPT-6.1 Terra",
    provider: "OpenAI",
    tier: "mid-tier",

    inputPricePerMillion: 1,
    outputPricePerMillion: 5,
    cachedInputPricePerMillion: 0.05,
    cacheWritePricePerMillion: 1.25,
    batchInputPricePerMillion: 0.5,
    batchOutputPricePerMillion: 2.5,

    longContextThreshold: 272000,
    longInputPricePerMillion: 2,
    longOutputPricePerMillion: 7.5,
    longCachedInputPricePerMillion: 0.1,
    longCacheWritePricePerMillion: 2.5,
    longBatchInputPricePerMillion: 1,
    longBatchOutputPricePerMillion: 3.75,

    pricingVerified: true,
    source: SOURCES.openai,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Standard Short-context pricing. Above 272,000 input tokens, Long rates apply to all input and output tokens. Cache write uses 30-minute retention.",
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

    longContextThreshold: 272000,
    longInputPricePerMillion: 0.2,
    longOutputPricePerMillion: 0.75,
    longCachedInputPricePerMillion: 0.02,
    longCacheWritePricePerMillion: 0.25,
    longBatchInputPricePerMillion: 0.1,
    longBatchOutputPricePerMillion: 0.375,

    pricingVerified: true,
    source: SOURCES.openai,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Standard Short-context pricing. Above 272,000 input tokens, Long rates apply to all input and output tokens. Cache write uses 30-minute retention.",
  },

  // ==================================================
  // ANTHROPIC
  // Global Standard API pricing
  // ==================================================

  {
    id: "claude-opus-5-6",
    name: "Claude Opus 5.6",
    provider: "Anthropic",
    tier: "flagship",

    inputPricePerMillion: 4,
    outputPricePerMillion: 20,
    cachedInputPricePerMillion: 0.2,
    cacheWritePricePerMillion: 5,
    batchInputPricePerMillion: 2,
    batchOutputPricePerMillion: 10,

    pricingVerified: true,
    source: SOURCES.anthropic,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Global Standard pricing. 5-minute cache write $5/M, 1-hour cache write $8/M, cache read $0.20/M. Batch API input/output rates are 50% of Standard.",
  },

  {
    id: "claude-sonnet-5-6",
    name: "Claude Sonnet 5.6",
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
      "Global Standard pricing. 5-minute cache write $2.50/M, 1-hour cache write $4/M, cache read $0.10/M. Batch API input/output rates are 50% of Standard.",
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
      "Standard pricing for prompts up to 100K tokens. Higher rates apply above 100K tokens; long-context pricing is not modelled here. 5-minute cache write $0.125/M, cache read $0.01/M. Batch rates are 50% of Standard.",
  },

  // ==================================================
  // GOOGLE GEMINI
  // Gemini Developer API Paid Tier Standard pricing.
  // Prices are USD per million tokens.
  // ==================================================

  {
    id: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    provider: "Google Gemini",
    tier: "flagship",

    inputPricePerMillion: 4,
    outputPricePerMillion: 20,
    cachedInputPricePerMillion: 0.2,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: 2,
    batchOutputPricePerMillion: 10,

    pricingVerified: true,
    source: SOURCES.gemini,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Gemini Developer API Paid Tier Standard rates. Context caching is implicit only; cached-input rate is $0.20/M. Explicit caching is not supported. Batch rates are 50% of Standard.",
  },

  {
    id: "gemini-4-neon",
    name: "Gemini 4 Neon",
    provider: "Google Gemini",
    tier: "mid-tier",

    inputPricePerMillion: 3,
    outputPricePerMillion: 15,
    cachedInputPricePerMillion: 0.15,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: 1.5,
    batchOutputPricePerMillion: 7.5,

    pricingVerified: true,
    source: SOURCES.gemini,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Gemini Developer API Paid Tier Standard rates. Context caching is implicit only; cached-input rate is $0.15/M. Explicit caching is not supported. Batch rates are 50% of Standard.",
  },

  {
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    provider: "Google Gemini",
    tier: "mid-tier",

    inputPricePerMillion: 1.5,
    outputPricePerMillion: 7.5,
    cachedInputPricePerMillion: 0.075,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: 0.75,
    batchOutputPricePerMillion: 3.75,

    pricingVerified: true,
    source: SOURCES.gemini,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Gemini Developer API Paid Tier Standard rates. Context caching is implicit only; cached-input rate is $0.075/M. Explicit caching is not supported. Batch rates are 50% of Standard.",
  },

  {
    id: "gemini-helium",
    name: "Gemini Helium",
    provider: "Google Gemini",
    tier: "mid-tier",

    inputPricePerMillion: 1.5,
    outputPricePerMillion: 7.5,
    cachedInputPricePerMillion: 0.075,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: 0.75,
    batchOutputPricePerMillion: 3.75,

    pricingVerified: true,
    source: SOURCES.gemini,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Gemini Developer API Paid Tier Standard rates. Context caching is implicit only; cached-input rate is $0.075/M. Explicit caching is not supported. Batch rates are 50% of Standard.",
  },

  {
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    provider: "Google Gemini",
    tier: "smallest",

    inputPricePerMillion: 0.3,
    outputPricePerMillion: 2.5,
    cachedInputPricePerMillion: 0.03,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: 0.15,
    batchOutputPricePerMillion: 1.25,

    pricingVerified: true,
    source: SOURCES.gemini,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Gemini Developer API Paid Tier Standard rates. Context caching is implicit only; cached-input rate is $0.03/M plus storage charges. Explicit caching is not supported. Batch rates are 50% of Standard.",
  },

  // ==================================================
  // MISTRAL
  // Official Global pricing
  // ==================================================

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
      "Official Standard pricing. Cached-input rate $0.07/M. No separate cache-write or Batch API price is modelled.",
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
    pricingNote:
      "Official Standard pricing. No separate cached-input, cache-write or Batch API rate is listed.",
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
    pricingNote:
      "Official Standard pricing. No separate cached-input, cache-write or Batch API rate is listed.",
  },

  // ==================================================
  // DEEPSEEK
  // Peak rates used as conservative estimates.
  // Off-peak rates are 50% lower.
  // ==================================================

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
      "Peak pricing: cache miss $1.32/M, cache hit $0.044/M, output $3.96/M. Off-peak rates are 50% lower. No Batch API discount is modelled.",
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
      "API model ID deepseek-flash. Current served version DeepSeek-V4.1-Flash-1214. Peak pricing: cache miss $0.30/M, cache hit $0.006/M, output $1.20/M. Off-peak rates are 50% lower.",
  },

  // ==================================================
  // GROQ HOSTED OPEN-WEIGHT MODELS
  // ==================================================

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
    source: "https://console.groq.com/docs/model/openai/gpt-oss-120b",
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Groq production model. Cached-input rate $0.17/M. No separate cache-write or Batch API rate is modelled.",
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
    source: "https://console.groq.com/docs/models",
    checkedOn: PRICING_CHECKED_ON,
    availability: "preview",
    pricingNote:
      "Price is published by Groq, but the model is Preview. It is excluded from production recommendations.",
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
    source: "https://console.groq.com/docs/model/openai/gpt-oss-20b",
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
    pricingNote:
      "Groq production model. Cached-input rate $0.09/M. No separate cache-write or Batch API rate is modelled.",
  },
];

// ==================================================
// PROVIDERS
// ==================================================

export const PROVIDERS = [
  "OpenAI",
  "Anthropic",
  "Google Gemini",
  "Mistral",
  "DeepSeek",
  "Hosted Open-Weight",
] as const;

// ==================================================
// MODEL LOOKUP HELPERS
// ==================================================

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
      model.pricingVerified &&
      model.availability === "production" &&
      model.inputPricePerMillion > 0 &&
      model.outputPricePerMillion > 0
  );
}

export function getVerifiedModelById(modelId: string) {
  return MODEL_CATALOGUE.find(
    (model) =>
      model.id === modelId &&
      model.pricingVerified &&
      model.availability === "production" &&
      model.inputPricePerMillion > 0 &&
      model.outputPricePerMillion > 0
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
      model.availability === "production" &&
      model.inputPricePerMillion > 0 &&
      model.outputPricePerMillion > 0
  );
}