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

export type IntakeWorkload = z.infer<
  typeof workloadSchema
>;

export type IntakeResponse = z.infer<
  typeof intakeResponseSchema
>;