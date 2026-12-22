
export type ModelTier = "flagship" | "mid-tier" | "smallest";

export type ProviderModel = {
  id: string;
  name: string;
  provider: string;
  tier: ModelTier;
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

export const PRICING_CHECKED_ON = "2026-12-22";

const SOURCES = {
  openai: "https://developers.openai.com/api/docs/pricing",
  anthropic: "https://platform.claude.com/docs/en/about-claude/pricing",
  gemini: "https://ai.google.dev/gemini-api/docs/pricing",
  mistral: "https://docs.mistral.ai/inference/pricing",
  deepseek: "https://api-docs.deepseek.com/quick_start/pricing/",
  groq: "https://console.groq.com/docs/models",
};

export const MODEL_CATALOGUE: ProviderModel[] = [
  // --------------------------------------------------
  // OPENAI
  // Standard, Short-context pricing.
  // Cache writes use 30-minute retention.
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
      "Standard Short-context rates. Long-context rates apply above the published threshold. Cache write uses 30-minute retention.",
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
    pricingVerified: true,
    source: SOURCES.openai,
    checkedOn: PRICING_CHECKED_ON,
    availability: "production",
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
  },

  // --------------------------------------------------
  // ANTHROPIC
  // Global Standard pricing.
  // Cache writes use 5-minute retention.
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
      "Five-minute cache write. One-hour cache write is $16/M.",
  },
  {
    id: "claude-opus-5-5",
    name: "Claude Opus 5.5",
    provider: "Anthropic",
    tier: "mid-tier",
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
      "Five-minute cache write. One-hour cache write is $8/M.",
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
      "Five-minute cache write. One-hour cache write is $4/M.",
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
      "Base rates apply to prompts up to 100K tokens. Longer prompts have different pricing.",
  },

  // --------------------------------------------------
  // GOOGLE GEMINI
  // Deliberately unverified.
  // Do not use Vertex AI prices as substitutes.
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
      "Excluded until exact Gemini Developer API model ID and pricing are verified.",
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
      "Excluded until exact Gemini Developer API pricing is verified.",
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
      "Excluded until exact Gemini Developer API pricing is verified.",
  },

  // --------------------------------------------------
  // MISTRAL
  // Current published standard pricing.
  // Only Large 4 has a published cached-input rate here.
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
  },
  {
    id: "mistral-small-4",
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
  },
  {
    id: "ministral-3-3b",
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
  },

  // --------------------------------------------------
  // DEEPSEEK
  // Peak pricing.
  // Only two currently listed API models are represented.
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
      "Peak rates. Off-peak rates are half. API model name: deepseek-v4-pro.",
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
      "Peak rates. Off-peak rates are half. API model name: deepseek-flash.",
  },

  // --------------------------------------------------
  // HOSTED OPEN-WEIGHT MODELS ON GROQ
  // Published Groq token pricing.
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
      "Preview model. Excluded from production recommendations.",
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
  },
];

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
