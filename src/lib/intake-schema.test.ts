import { describe, expect, it } from "vitest";
import {
  intakeResponseSchema,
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