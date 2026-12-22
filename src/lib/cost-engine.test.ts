
import { describe, it, expect } from "vitest";
import {
  MODEL_CATALOGUE,
  type ProviderModel,
} from "@/lib/models";
import {
  calculateWorkloadCost,
  type WorkloadInput,
} from "@/lib/cost-engine";

function getTestModel(
  predicate: (model: ProviderModel) => boolean = () => true
): ProviderModel {
  const candidates = MODEL_CATALOGUE.filter(
    (model) =>
      model.pricingVerified &&
      model.availability === "production" &&
      model.inputPricePerMillion > 0 &&
      model.outputPricePerMillion > 0 &&
      predicate(model)
  );

  if (candidates.length === 0) {
    throw new Error("No suitable verified production model found.");
  }

  // Select the lowest-cost model in its provider.
  const sorted = candidates.sort((a, b) => {
    const providerCostA =
      a.inputPricePerMillion + a.outputPricePerMillion;
    const providerCostB =
      b.inputPricePerMillion + b.outputPricePerMillion;
    return providerCostA - providerCostB;
  });

  return sorted[0];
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
    quality: "Good enough",
    cacheShare: "0",
    batchShare: "0",
    ...overrides,
  };
}

function calculateStandardCost(model: ProviderModel): number {
  return (
    (10000 * 1000 * model.inputPricePerMillion) / 1_000_000 +
    (10000 * 500 * model.outputPricePerMillion) / 1_000_000
  );
}

describe("Cost Engine", () => {
  const model = getTestModel();

  it("calculates the current monthly cost correctly", () => {
    const result = calculateWorkloadCost([getWorkload(model)]);

    expect(result.currentMonthlyCost).toBeCloseTo(
      calculateStandardCost(model)
    );
  });

  it("calculates annual savings as twelve times monthly savings", () => {
    const result = calculateWorkloadCost([getWorkload(model)]);

    expect(result.annualSavings).toBeCloseTo(
      result.monthlySavings * 12
    );
  });

  it("applies the illustrative 20% committed-capacity discount", () => {
    const result = calculateWorkloadCost([getWorkload(model)]);
    const item = result.breakdown[0];

    expect(item.committedCapacitySavings).toBeCloseTo(
      (item.optimizedMonthlyCost / 0.8) * 0.2
    );
  });

  it("does not apply batch savings when batch share is zero", () => {
    const result = calculateWorkloadCost([
      getWorkload(model, { batchShare: "0" }),
    ]);

    expect(result.breakdown[0].batchSavings).toBe(0);
  });

  it("does not apply caching savings when cache share is zero", () => {
    const result = calculateWorkloadCost([
      getWorkload(model, { cacheShare: "0" }),
    ]);

    expect(result.breakdown[0].cachingSavings).toBe(0);
  });

  it("does not report negative optimization savings", () => {
    const result = calculateWorkloadCost([getWorkload(model)]);

    expect(result.monthlySavings).toBeGreaterThanOrEqual(0);
    expect(result.optimizedMonthlyCost).toBeLessThanOrEqual(
      result.currentMonthlyCost
    );
  });

  it("keeps total savings equal to current cost minus optimized cost", () => {
    const result = calculateWorkloadCost([getWorkload(model)]);

    expect(result.monthlySavings).toBeCloseTo(
      result.currentMonthlyCost - result.optimizedMonthlyCost
    );
  });

  it("throws an error when no workloads are provided", () => {
    expect(() => calculateWorkloadCost([])).toThrow(
      "Add at least one workload"
    );
  });

  it("throws an error when the selected provider does not match the model", () => {
    expect(() =>
      calculateWorkloadCost([
        getWorkload(model, { provider: "Invalid Provider" }),
      ])
    ).toThrow("does not match the selected provider");
  });

  it("rejects negative monthly requests", () => {
    expect(() =>
      calculateWorkloadCost([
        getWorkload(model, { requests: "-100" }),
      ])
    ).toThrow();
  });

  it("rejects decimal request counts", () => {
    expect(() =>
      calculateWorkloadCost([
        getWorkload(model, { requests: "100.5" }),
      ])
    ).toThrow("whole numbers");
  });

  it("rejects a percentage greater than 100", () => {
    expect(() =>
      calculateWorkloadCost([
        getWorkload(model, { cacheShare: "101" }),
      ])
    ).toThrow("cannot exceed 100%");
  });

  it("rejects a negative batch percentage", () => {
    expect(() =>
      calculateWorkloadCost([
        getWorkload(model, { batchShare: "-1" }),
      ])
    ).toThrow();
  });

  it("excludes a model whose pricing is not verified", () => {
    expect(() =>
      calculateWorkloadCost([
        getWorkload(model, { model: "unverified-test-model" }),
      ])
    ).toThrow("No workload could be calculated");
  });

  it("calculates multiple workloads together", () => {
    const secondModel = getTestModel(
      (candidate) => candidate.provider !== model.provider
    );

    const result = calculateWorkloadCost([
      getWorkload(model),
      getWorkload(secondModel, { id: "second-workload" }),
    ]);

    expect(result.breakdown).toHaveLength(2);
    expect(result.currentMonthlyCost).toBeGreaterThan(0);
  });
});
