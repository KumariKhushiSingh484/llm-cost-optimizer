
import { describe, it, expect } from "vitest";
import {
  calculateWorkloadCost,
  type WorkloadInput,
} from "./cost-engine";
import { MODEL_CATALOGUE } from "./models";

const flagshipModel = MODEL_CATALOGUE.find(
  (model) =>
    model.provider === "OpenAI" &&
    model.tier === "flagship" &&
    model.pricingVerified
);

if (!flagshipModel) {
  throw new Error("Verified OpenAI flagship test model not found.");
}

function createWorkload(
  overrides: Partial<WorkloadInput> = {}
): WorkloadInput {
  return {
    id: "test-workload-1",
    provider: flagshipModel.provider,
    model: flagshipModel.id,
    requests: "1",
    inputTokens: "1000000",
    outputTokens: "1000000",
    taskType: "Chat",
    quality: "Must stay frontier",
    cacheShare: "0",
    batchShare: "0",
    ...overrides,
  };
}

describe("Cost Engine", () => {
  it("calculates current monthly cost using input and output token prices", () => {
    const workload = createWorkload();

    const result = calculateWorkloadCost([workload]);

    const expectedCost =
      flagshipModel.inputPricePerMillion +
      flagshipModel.outputPricePerMillion;

    expect(result.currentMonthlyCost).toBeCloseTo(expectedCost);
  });

  it("applies batch pricing only to eligible requests", () => {
    const workload = createWorkload({
      batchShare: "50",
    });

    const result = calculateWorkloadCost([workload]);

    const batchInput =
      flagshipModel.batchInputPricePerMillion;

    const batchOutput =
      flagshipModel.batchOutputPricePerMillion;

    if (batchInput === null || batchOutput === null) {
      expect(result.breakdown[0].batchSavings).toBe(0);
      return;
    }

    const expectedBatchSavings =
      0.5 *
      (
        flagshipModel.inputPricePerMillion -
        batchInput +
        flagshipModel.outputPricePerMillion -
        batchOutput
      );

    expect(
      result.breakdown[0].batchSavings
    ).toBeCloseTo(expectedBatchSavings);
  });

  it("does not claim batch savings when batch share is zero", () => {
    const result = calculateWorkloadCost([
      createWorkload({ batchShare: "0" }),
    ]);

    expect(result.breakdown[0].batchSavings).toBe(0);
  });

  it("does not claim caching savings when cache pricing is incomplete", () => {
    const model = MODEL_CATALOGUE.find(
      (item) =>
        item.pricingVerified &&
        item.cachedInputPricePerMillion !== null &&
        item.cacheWritePricePerMillion === null
    );

    if (!model) {
      throw new Error("Suitable cache test model not found.");
    }

    const result = calculateWorkloadCost([
      createWorkload({
        provider: model.provider,
        model: model.id,
        cacheShare: "50",
      }),
    ]);

    expect(result.breakdown[0].cachingSavings).toBe(0);
    expect(
      result.breakdown[0].assumptions.some(
        (item) => item.includes("caching savings are zero")
      )
    ).toBe(true);
  });

  it("applies the illustrative 20% committed capacity discount", () => {
    const result = calculateWorkloadCost([
      createWorkload(),
    ]);

    const breakdown = result.breakdown[0];

    expect(
      breakdown.committedCapacitySavings
    ).toBeCloseTo(breakdown.optimizedMonthlyCost * 0.25);
  });

  it("calculates annual savings as twelve times monthly savings", () => {
    const result = calculateWorkloadCost([
      createWorkload(),
    ]);

    expect(result.annualSavings).toBeCloseTo(
      result.monthlySavings * 12
    );
  });

  it("rejects an empty workload list", () => {
    expect(() => calculateWorkloadCost([])).toThrow(
      "Add at least one workload"
    );
  });

  it("rejects a model that does not match the selected provider", () => {
    expect(() =>
      calculateWorkloadCost([
        createWorkload({
          provider: "Anthropic",
        }),
      ])
    ).toThrow("does not match the selected provider");
  });

  it("rejects negative monthly requests", () => {
    expect(() =>
      calculateWorkloadCost([
        createWorkload({
          requests: "-10",
        }),
      ])
    ).toThrow();
  });

  it("rejects a percentage greater than 100", () => {
    expect(() =>
      calculateWorkloadCost([
        createWorkload({
          cacheShare: "150",
        }),
      ])
    ).toThrow("cannot exceed 100%");
  });

  it("excludes models whose pricing is not verified", () => {
    const unverifiedModel = MODEL_CATALOGUE.find(
      (model) => !model.pricingVerified
    );

    if (!unverifiedModel) {
      throw new Error("Unverified test model not found.");
    }

    expect(() =>
      calculateWorkloadCost([
        createWorkload({
          provider: unverifiedModel.provider,
          model: unverifiedModel.id,
        }),
      ])
    ).toThrow("all selected model prices are unverified");
  });

  it("keeps total savings equal to current cost minus optimized cost", () => {
    const result = calculateWorkloadCost([
      createWorkload({
        batchShare: "50",
      }),
    ]);

    expect(result.monthlySavings).toBeCloseTo(
      result.currentMonthlyCost -
        result.optimizedMonthlyCost
    );
  });
});
