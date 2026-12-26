import { z } from "zod";
import {
  PROVIDERS,
  getModelsByProvider,
} from "@/lib/models";

export const TASK_TYPES = [
  "Chat",
  "Classification / Extraction",
  "Summarisation",
  "Code Generation",
  "RAG / Q&A",
  "Agentic / Multi-step",
] as const;

export const QUALITY_OPTIONS = [
  "Must stay frontier",
  "Good enough is fine",
  "Cheapest that works",
] as const;

export const INFERABLE_FIELDS = [
  "provider",
  "model",
  "requests",
  "inputTokens",
  "outputTokens",
  "taskType",
  "quality",
  "cacheShare",
  "batchShare",
] as const;

const workloadSchema = z
  .object({
    provider: z.enum(PROVIDERS),

    model: z.string().max(150),

    requests: z.number().int().min(1).max(1_000_000_000_000),

    inputTokens: z.number().int().min(0).max(10_000_000),

    outputTokens: z.number().int().min(0).max(10_000_000),

    taskType: z.enum(TASK_TYPES),

    quality: z.enum(QUALITY_OPTIONS),

    cacheShare: z.number().min(0).max(100),

    batchShare: z.number().min(0).max(100),

    inferredFields: z
      .array(z.enum(INFERABLE_FIELDS))
      .max(INFERABLE_FIELDS.length),
  })
  .strict()
  .superRefine((workload, context) => {
    if (workload.model === "") return;

    const availableModels = getModelsByProvider(
      workload.provider
    );

    const modelExists = availableModels.some(
      (model) => model.id === workload.model
    );

    if (!modelExists) {
      context.addIssue({
        code: "custom",
        path: ["model"],
        message:
          "The selected model does not belong to the selected provider.",
      });
    }
  });

export const intakeResponseSchema = z
  .object({
    workloads: z
      .array(workloadSchema)
      .min(1)
      .max(10),
  })
  .strict();

export function normalizeIntakeResponse(input: unknown): unknown {
  if (
    typeof input !== "object" ||
    input === null ||
    !("workloads" in input) ||
    !Array.isArray(input.workloads)
  ) {
    return input;
  }

  const providerAliases: Record<string, string> = {
    google: "Google Gemini",
    gemini: "Google Gemini",
    "google gemini": "Google Gemini",
    anthropic: "Anthropic",
    claude: "Anthropic",
    openai: "OpenAI",
    mistral: "Mistral",
    deepseek: "DeepSeek",
  };

  const taskAliases: Record<string, string> = {
    chat: "Chat",
    "classification / extraction": "Classification / Extraction",
    "classification/extraction": "Classification / Extraction",
    summarisation: "Summarisation",
    summarization: "Summarisation",
    "code generation": "Code Generation",
    "rag / q&a": "RAG / Q&A",
    "rag/q&a": "RAG / Q&A",
    "agentic / multi-step": "Agentic / Multi-step",
    "agentic/multi-step": "Agentic / Multi-step",
  };

  return {
    ...input,
    workloads: input.workloads.map((item: unknown) => {
      if (typeof item !== "object" || item === null) {
        return item;
      }

      const workload = { ...item } as Record<string, unknown>;

      if (typeof workload.provider === "string") {
        const alias =
          providerAliases[workload.provider.trim().toLowerCase()];

        if (alias) workload.provider = alias;
      }

      if (typeof workload.taskType === "string") {
        const alias =
          taskAliases[workload.taskType.trim().toLowerCase()];

        if (alias) workload.taskType = alias;
      }

      const inferredFields = Array.isArray(workload.inferredFields)
        ? workload.inferredFields.filter(
            (field): field is string => typeof field === "string"
          )
        : [];

      if (
        typeof workload.provider === "string" &&
        PROVIDERS.includes(
          workload.provider as (typeof PROVIDERS)[number]
        ) &&
        typeof workload.model === "string" &&
        workload.model.trim() !== ""
      ) {
        const models = getModelsByProvider(
          workload.provider as (typeof PROVIDERS)[number]
        );

        if (!models.some((model) => model.id === workload.model)) {
          workload.model = "";

          if (!inferredFields.includes("model")) {
            inferredFields.push("model");
          }
        }
      }

      workload.inferredFields = [...new Set(inferredFields)];

      return workload;
    }),
  };
}

export type IntakeWorkload = z.infer<
  typeof workloadSchema
>;

export type IntakeResponse = z.infer<
  typeof intakeResponseSchema
>;