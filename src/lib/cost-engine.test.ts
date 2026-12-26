import { describe, it, expect } from "vitest";
import {
  MODEL_CATALOGUE,
  type ProviderModel,
} from "@/lib/models";
import {
  calculateWorkloadCost,
  type WorkloadInput,
} from "@/lib/cost-engine";

function getModel(
  provider: string,
  tier: ProviderModel["tier"]
): ProviderModel {
  const model = MODEL_CATALOGUE.find(
    (candidate) =>
      candidate.provider === provider &&
      candidate.tier === tier &&
      candidate.pricingVerified &&
      candidate.availability === "production" &&
      candidate.inputPricePerMillion > 0 &&
      candidate.outputPricePerMillion > 0
  );

  if (!model) {
    throw new Error(
      `No verified production ${tier} model found for ${provider}.`
    );
  }

  return model;
}

function getLongContextModel(): ProviderModel {
  const model = MODEL_CATALOGUE.find(
    (candidate) =>
      candidate.pricingVerified &&
      candidate.availability === "production" &&
      candidate.longContextThreshold === 272000 &&
      candidate.longInputPricePerMillion !== undefined &&
      candidate.longOutputPricePerMillion !== undefined &&
      candidate.longBatchInputPricePerMillion !== undefined &&
      candidate.longBatchOutputPricePerMillion !== undefined &&
      candidate.longCachedInputPricePerMillion !== undefined &&
      candidate.longCacheWritePricePerMillion !== undefined
  );

  if (!model) {
    throw new Error(
      "No verified production model with complete 272,000-token long-context pricing was found."
    );
  }

  return model;
}

function getWorkload(
  model: ProviderModel,
  overrides: Partial<WorkloadInput> = {}
): WorkloadInput {
  return {
    id: "test-workload",
    provider: model.provider,
    model: model.id,
    requests: "10000",
    inputTokens: "1000",
    outputTokens: "500",
    taskType: "Chat",
    quality: "Good enough is fine",
    cacheShare: "0",
    batchShare: "0",
    ...overrides,
  };
}

function calculateStandardCost(
  model: ProviderModel,
  requests = 10000,
  inputTokens = 1000,
  outputTokens = 500
): number {
  return (
    (requests * inputTokens * model.inputPricePerMillion +
      requests * outputTokens * model.outputPricePerMillion) /
    1_000_000
  );
}

function calculateLongContextCost(
  model: ProviderModel,
  requests: number,
  inputTokens: number,
  outputTokens: number
): number {
  if (
    model.longInputPricePerMillion === undefined ||
    model.longOutputPricePerMillion === undefined
  ) {
    throw new Error("Long-context prices are missing.");
  }

  return (
    (requests * inputTokens * model.longInputPricePerMillion +
      requests * outputTokens * model.longOutputPricePerMillion) /
    1_000_000
  );
}

function expectSavingsToReconcile(
  item: ReturnType<typeof calculateWorkloadCost>["breakdown"][number]
) {
  const components =
    item.modelDowngradeSavings +
    item.batchSavings +
    item.routingSavings +
    item.cachingSavings +
    item.committedCapacitySavings;

  expect(components).toBeCloseTo(item.totalSavings, 6);

  expect(item.totalSavings).toBeCloseTo(
    item.currentMonthlyCost - item.optimizedMonthlyCost,
    6
  );
}

describe("Cost Engine", () => {
  const openAIFlagship = getModel("OpenAI", "flagship");

  it("calculates current monthly cost correctly", () => {
    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship),
    ]);

    expect(result.currentMonthlyCost).toBeCloseTo(
      calculateStandardCost(openAIFlagship)
    );
  });

  it("calculates annual savings as twelve times monthly savings", () => {
    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship),
    ]);

    expect(result.annualSavings).toBeCloseTo(
      result.monthlySavings * 12
    );
  });

  it("applies the illustrative 20% committed-capacity discount once", () => {
    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship),
    ]);

    const item = result.breakdown[0];

    expect(item.committedCapacitySavings).toBeCloseTo(
      (item.optimizedMonthlyCost / 0.8) * 0.2
    );
  });

  it("does not apply batch savings when batch share is zero", () => {
    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship, {
        batchShare: "0",
      }),
    ]);

    expect(result.breakdown[0].batchSavings).toBe(0);
  });

  it("does not apply caching savings when cache share is zero", () => {
    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship, {
        cacheShare: "0",
      }),
    ]);

    expect(result.breakdown[0].cachingSavings).toBe(0);
  });

  it("never reports negative savings", () => {
    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship),
    ]);

    expect(result.monthlySavings).toBeGreaterThanOrEqual(0);

    expect(result.optimizedMonthlyCost).toBeLessThanOrEqual(
      result.currentMonthlyCost
    );
  });

  it("keeps headline savings equal to current cost minus optimized cost", () => {
    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship),
    ]);

    expect(result.monthlySavings).toBeCloseTo(
      result.currentMonthlyCost -
        result.optimizedMonthlyCost
    );
  });

  it("throws when no workloads are provided", () => {
    expect(() => calculateWorkloadCost([])).toThrow(
      "Add at least one workload"
    );
  });

  it("throws when provider does not match selected model", () => {
    expect(() =>
      calculateWorkloadCost([
        getWorkload(openAIFlagship, {
          provider: "Invalid Provider",
        }),
      ])
    ).toThrow("does not match the selected provider");
  });

  it("rejects negative monthly requests", () => {
    expect(() =>
      calculateWorkloadCost([
        getWorkload(openAIFlagship, {
          requests: "-100",
        }),
      ])
    ).toThrow();
  });

  it("rejects decimal request counts", () => {
    expect(() =>
      calculateWorkloadCost([
        getWorkload(openAIFlagship, {
          requests: "100.5",
        }),
      ])
    ).toThrow("whole numbers");
  });

  it("rejects percentages greater than 100", () => {
    expect(() =>
      calculateWorkloadCost([
        getWorkload(openAIFlagship, {
          cacheShare: "101",
        }),
      ])
    ).toThrow("cannot exceed 100%");
  });

  it("rejects negative batch percentage", () => {
    expect(() =>
      calculateWorkloadCost([
        getWorkload(openAIFlagship, {
          batchShare: "-1",
        }),
      ])
    ).toThrow();
  });

  it("excludes an unknown model", () => {
    expect(() =>
      calculateWorkloadCost([
        getWorkload(openAIFlagship, {
          model: "unknown-test-model",
        }),
      ])
    ).toThrow("No workload could be calculated");
  });

  it("calculates multiple workloads together", () => {
    const anthropicFlagship = getModel(
      "Anthropic",
      "flagship"
    );

    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship),
      getWorkload(anthropicFlagship, {
        id: "second-workload",
      }),
    ]);

    expect(result.breakdown).toHaveLength(2);
    expect(result.currentMonthlyCost).toBeGreaterThan(0);
  });

  it("does not apply routing to frontier workloads", () => {
    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship, {
        quality: "Must stay frontier",
      }),
    ]);

    expect(result.breakdown[0].routingSavings).toBe(0);
  });

  it("keeps savings components reconciled across optimizations", () => {
    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship, {
        cacheShare: "50",
        batchShare: "50",
      }),
    ]);

    expectSavingsToReconcile(result.breakdown[0]);
  });

  it("does not recommend preview models as replacements", () => {
    const groqFlagship = getModel(
      "Hosted Open-Weight",
      "flagship"
    );

    const result = calculateWorkloadCost([
      getWorkload(groqFlagship),
    ]);

    expect(result.breakdown[0].recommendedModel).not.toContain(
      "Qwen 3.8"
    );
  });

  it("does not apply batch discount without published batch rates", () => {
    const mistralFlagship = getModel(
      "Mistral",
      "flagship"
    );

    const result = calculateWorkloadCost([
      getWorkload(mistralFlagship, {
        batchShare: "100",
      }),
    ]);

    expect(result.breakdown[0].batchSavings).toBe(0);
  });

  it("accepts cache-hit pricing without a separate cache-write rate", () => {
    const deepseekFlagship = getModel(
      "DeepSeek",
      "flagship"
    );

    const result = calculateWorkloadCost([
      getWorkload(deepseekFlagship, {
        cacheShare: "50",
        quality: "Must stay frontier",
      }),
    ]);

    expect(result.breakdown[0].cachingSavings).toBeGreaterThan(0);
  });

  it("handles 100% batch share without routing or caching", () => {
    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship, {
        batchShare: "100",
        cacheShare: "100",
      }),
    ]);

    const item = result.breakdown[0];

    expect(item.routingSavings).toBe(0);
    expect(item.cachingSavings).toBe(0);
    expectSavingsToReconcile(item);
  });

  it("excludes preview-only selected models", () => {
    const preview = MODEL_CATALOGUE.find(
      (candidate) =>
        candidate.availability === "preview" &&
        candidate.pricingVerified
    );

    if (!preview) {
      throw new Error(
        "Expected a verified preview model in catalogue."
      );
    }

    expect(() =>
      calculateWorkloadCost([
        getWorkload(preview),
      ])
    ).toThrow("No workload could be calculated");
  });

  it("produces positive routing savings for eligible workloads", () => {
    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship, {
        quality: "Good enough is fine",
        taskType: "Chat",
      }),
    ]);

    expect(result.breakdown[0].routingSavings).toBeGreaterThan(0);
    expectSavingsToReconcile(result.breakdown[0]);
  });
      it("routes requests only to a model from the same provider", () => {
    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship, {
        quality: "Good enough is fine",
        taskType: "Chat",
      }),
    ]);

    const openAISmallest = getModel("OpenAI", "smallest");
    const item = result.breakdown[0];

    expect(item.routingSavings).toBeGreaterThan(0);

    expect(
      item.reasons.some((reason) =>
        reason.includes(openAISmallest.name)
      )
    ).toBe(true);

    expectSavingsToReconcile(item);
  });

  it("does not route batch-eligible requests", () => {
    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship, {
        batchShare: "100",
        quality: "Good enough is fine",
      }),
    ]);

    expect(result.breakdown[0].routingSavings).toBe(0);
  });

  it("does not apply caching when a single cache write is more expensive", () => {
    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship, {
        requests: "1",
        inputTokens: "1000",
        outputTokens: "0",
        cacheShare: "100",
        quality: "Must stay frontier",
      }),
    ]);

    expect(result.breakdown[0].cachingSavings).toBe(0);

    expect(
      result.breakdown[0].assumptions.some((assumption) =>
        assumption.includes("Caching was not applied")
      )
    ).toBe(true);

    expectSavingsToReconcile(result.breakdown[0]);
  });

  it("rejects an invalid task type", () => {
    expect(() =>
      calculateWorkloadCost([
        getWorkload(openAIFlagship, {
          taskType: "Invalid task",
        }),
      ])
    ).toThrow("valid task type");
  });

  it("rejects an invalid quality requirement", () => {
    expect(() =>
      calculateWorkloadCost([
        getWorkload(openAIFlagship, {
          quality: "Invalid quality",
        }),
      ])
    ).toThrow("valid quality requirement");
  });

  it("supports zero input tokens", () => {
    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship, {
        inputTokens: "0",
        outputTokens: "500",
        quality: "Must stay frontier",
      }),
    ]);

    expect(result.currentMonthlyCost).toBeCloseTo(
      calculateStandardCost(openAIFlagship, 10000, 0, 500)
    );
  });

  it("supports zero output tokens", () => {
    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship, {
        inputTokens: "1000",
        outputTokens: "0",
        quality: "Must stay frontier",
      }),
    ]);

    expect(result.currentMonthlyCost).toBeCloseTo(
      calculateStandardCost(openAIFlagship, 10000, 1000, 0)
    );
  });

  it("continues calculating valid workloads when another model is unverified", () => {
    const result = calculateWorkloadCost([
      getWorkload(openAIFlagship),
      getWorkload(openAIFlagship, {
        id: "unverified-workload",
        model: "unverified-test-model",
      }),
    ]);

    expect(result.breakdown).toHaveLength(1);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain("excluded");
  });

  it("keeps savings components reconciled for different allocation shares", () => {
    const combinations = [
      { batchShare: "0", cacheShare: "100" },
      { batchShare: "25", cacheShare: "75" },
      { batchShare: "50", cacheShare: "50" },
      { batchShare: "75", cacheShare: "25" },
      { batchShare: "100", cacheShare: "100" },
    ];

    for (const combination of combinations) {
      const result = calculateWorkloadCost([
        getWorkload(openAIFlagship, combination),
      ]);

      expectSavingsToReconcile(result.breakdown[0]);
    }
  });

  // -------------------------------------------------------
  // Long-context pricing tests
  // -------------------------------------------------------

  it("uses standard pricing at exactly the 272,000-token threshold", () => {
    const model = getLongContextModel();

    const result = calculateWorkloadCost([
      getWorkload(model, {
        requests: "10000",
        inputTokens: "272000",
        outputTokens: "500",
        quality: "Must stay frontier",
      }),
    ]);

    const expectedStandardCost = calculateStandardCost(
      model,
      10000,
      272000,
      500
    );

    expect(result.currentMonthlyCost).toBeCloseTo(
      expectedStandardCost,
      6
    );

    expect(
      result.breakdown[0].assumptions.some((assumption) =>
        assumption.includes("Long-context pricing is estimated")
      )
    ).toBe(false);
  });

  it("uses long-context input and output pricing above 272,000 tokens", () => {
    const model = getLongContextModel();

    const result = calculateWorkloadCost([
      getWorkload(model, {
        requests: "10000",
        inputTokens: "272001",
        outputTokens: "500",
        quality: "Must stay frontier",
      }),
    ]);

    const expectedLongContextCost = calculateLongContextCost(
      model,
      10000,
      272001,
      500
    );

    expect(result.currentMonthlyCost).toBeCloseTo(
      expectedLongContextCost,
      6
    );

    expect(
      result.breakdown[0].assumptions.some((assumption) =>
        assumption.includes("Long-context pricing is estimated")
      )
    ).toBe(true);
  });

  it("uses long-context Batch API rates above the threshold", () => {
    const model = getLongContextModel();

    const requests = 10000;
    const inputTokens = 272001;
    const outputTokens = 500;

    const result = calculateWorkloadCost([
      getWorkload(model, {
        requests: String(requests),
        inputTokens: String(inputTokens),
        outputTokens: String(outputTokens),
        batchShare: "100",
        quality: "Must stay frontier",
      }),
    ]);

    const expectedBatchCost =
      (requests *
        inputTokens *
        model.longBatchInputPricePerMillion! +
        requests *
        outputTokens *
        model.longBatchOutputPricePerMillion!) /
      1_000_000;

    const expectedStandardCost = calculateLongContextCost(
      model,
      requests,
      inputTokens,
      outputTokens
    );

    expect(result.breakdown[0].batchSavings).toBeCloseTo(
      expectedStandardCost - expectedBatchCost,
      6
    );

    expectSavingsToReconcile(result.breakdown[0]);
  });

  it("uses long-context cache read and write rates above the threshold", () => {
    const model = getLongContextModel();

    const requests = 10000;
    const inputTokens = 272001;
    const outputTokens = 500;
    const cacheShare = 0.5;

    const result = calculateWorkloadCost([
      getWorkload(model, {
        requests: String(requests),
        inputTokens: String(inputTokens),
        outputTokens: String(outputTokens),
        cacheShare: "50",
        quality: "Must stay frontier",
      }),
    ]);

    const repeatedPerRequest =
      inputTokens * cacheShare;

    const repeatedTotal =
      requests * repeatedPerRequest;

    const nonRepeatedTotal =
      requests * inputTokens - repeatedTotal;

    const expectedNormalInputCost =
      (nonRepeatedTotal * model.longInputPricePerMillion!) /
      1_000_000;

    const expectedCacheWriteCost =
      (repeatedPerRequest * model.longCacheWritePricePerMillion!) /
      1_000_000;

    const expectedCacheReadCost =
      ((repeatedTotal - repeatedPerRequest) *
        model.longCachedInputPricePerMillion!) /
      1_000_000;

    const expectedCachedInputCost =
      expectedNormalInputCost +
      expectedCacheWriteCost +
      expectedCacheReadCost;

    const expectedOriginalInputCost =
      (requests *
        inputTokens *
        model.longInputPricePerMillion!) /
      1_000_000;

    const expectedCachingSavings =
      expectedOriginalInputCost - expectedCachedInputCost;

    expect(result.breakdown[0].cachingSavings).toBeCloseTo(
      expectedCachingSavings,
      6
    );

    expect(result.breakdown[0].cachingSavings).toBeGreaterThan(0);

    expectSavingsToReconcile(result.breakdown[0]);
  });

  it("does not double-count savings when long-context batch and cache are both eligible", () => {
    const model = getLongContextModel();

    const result = calculateWorkloadCost([
      getWorkload(model, {
        requests: "10000",
        inputTokens: "272001",
        outputTokens: "500",
        batchShare: "50",
        cacheShare: "50",
        quality: "Must stay frontier",
      }),
    ]);

    const item = result.breakdown[0];

    expect(item.batchSavings).toBeGreaterThan(0);
    expect(item.cachingSavings).toBeGreaterThan(0);

    expectSavingsToReconcile(item);

    expect(item.totalSavings).toBeCloseTo(
      item.currentMonthlyCost - item.optimizedMonthlyCost,
      6
    );
  });
});