
import { describe, expect, it } from "vitest";
import {
  intakeResponseSchema,
  normalizeIntakeResponse,
  type IntakeResponse,
} from "@/lib/intake-schema";

const validResponse: IntakeResponse = {
  workloads: [
    {
      provider: "OpenAI",
      model: "",
      requests: 40000,
      inputTokens: 1200,
      outputTokens: 300,
      taskType: "Chat",
      quality: "Good enough is fine",
      cacheShare: 50,
      batchShare: 20,
      inferredFields: ["inputTokens", "outputTokens"],
    },
  ],
};

describe("intakeResponseSchema", () => {
  it("accepts a valid AI workload response", () => {
    const result = intakeResponseSchema.safeParse(validResponse);
    expect(result.success).toBe(true);
  });

  it("rejects an unsupported provider", () => {
    const result = intakeResponseSchema.safeParse({
      workloads: [
        {
          ...validResponse.workloads[0],
          provider: "Unknown Provider",
        },
      ],
    });

    expect(result.success).toBe(false);
  });

  it("rejects an invalid task type", () => {
    const result = intakeResponseSchema.safeParse({
      workloads: [
        {
          ...validResponse.workloads[0],
          taskType: "Unknown Task",
        },
      ],
    });

    expect(result.success).toBe(false);
  });

  it("rejects negative request counts", () => {
    const result = intakeResponseSchema.safeParse({
      workloads: [
        {
          ...validResponse.workloads[0],
          requests: -100,
        },
      ],
    });

    expect(result.success).toBe(false);
  });

  it("rejects cache share above 100 percent", () => {
    const result = intakeResponseSchema.safeParse({
      workloads: [
        {
          ...validResponse.workloads[0],
          cacheShare: 150,
        },
      ],
    });

    expect(result.success).toBe(false);
  });

  it("rejects a model belonging to another provider", () => {
    const result = intakeResponseSchema.safeParse({
      workloads: [
        {
          ...validResponse.workloads[0],
          provider: "OpenAI",
          model: "a-model-that-does-not-exist",
        },
      ],
    });

    expect(result.success).toBe(false);
  });

  it("rejects an empty workloads array", () => {
    const result = intakeResponseSchema.safeParse({
      workloads: [],
    });

    expect(result.success).toBe(false);
  });

  it("rejects unknown fields in the AI response", () => {
    const result = intakeResponseSchema.safeParse({
      workloads: [
        {
          ...validResponse.workloads[0],
          monthlyCost: 500,
        },
      ],
    });

    expect(result.success).toBe(false);
  });
});

describe("normalizeIntakeResponse", () => {
  it("normalizes Google provider alias to Google Gemini", () => {
    const result = normalizeIntakeResponse({
      workloads: [
        {
          ...validResponse.workloads[0],
          provider: "Google",
        },
      ],
    });

    expect(
      (result as IntakeResponse).workloads[0].provider
    ).toBe("Google Gemini");

    expect(intakeResponseSchema.safeParse(result).success).toBe(true);
  });

  it("normalizes Code generation task type", () => {
    const result = normalizeIntakeResponse({
      workloads: [
        {
          ...validResponse.workloads[0],
          taskType: "Code generation",
        },
      ],
    });

    expect(
      (result as IntakeResponse).workloads[0].taskType
    ).toBe("Code Generation");

    expect(intakeResponseSchema.safeParse(result).success).toBe(true);
  });

  it("does not guess an ambiguous Production quality value", () => {
    const result = normalizeIntakeResponse({
      workloads: [
        {
          ...validResponse.workloads[0],
          quality: "Production",
        },
      ],
    });

    expect(intakeResponseSchema.safeParse(result).success).toBe(false);
  });

  it("clears an unknown model and marks it as inferred", () => {
    const result = normalizeIntakeResponse({
      workloads: [
        {
          ...validResponse.workloads[0],
          model: "unknown-model-name",
          inferredFields: [],
        },
      ],
    });

    const workload = (result as IntakeResponse).workloads[0];

    expect(workload.model).toBe("");
    expect(workload.inferredFields).toContain("model");
    expect(intakeResponseSchema.safeParse(result).success).toBe(true);
  });
});
