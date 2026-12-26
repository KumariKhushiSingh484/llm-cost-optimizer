
import { describe, it, expect } from "vitest";

import {
  MODEL_CATALOGUE,
  PROVIDERS,
  getModelsByProvider,
  getModelById,
  getVerifiedModelsByProvider,
  getVerifiedModelById,
  getProductionModels,
  getCalculableModels,
} from "@/lib/models";

describe("Model Catalogue", () => {
  it("contains models for the declared providers", () => {
    expect(PROVIDERS.length).toBeGreaterThan(0);

    for (const provider of PROVIDERS) {
      expect(
        MODEL_CATALOGUE.some((model) => model.provider === provider)
      ).toBe(true);
    }
  });

  it("returns models belonging to a provider", () => {
    const models = getModelsByProvider("OpenAI");

    expect(models.length).toBeGreaterThan(0);
    expect(
      models.every((model) => model.provider === "OpenAI")
    ).toBe(true);
  });

  it("returns an empty array for an unknown provider", () => {
    expect(getModelsByProvider("Unknown Provider")).toEqual([]);
  });

  it("finds a model by its ID", () => {
    const expected = MODEL_CATALOGUE[0];

    expect(getModelById(expected.id)).toEqual(expected);
  });

  it("returns undefined for an unknown model ID", () => {
    expect(getModelById("unknown-model-id")).toBeUndefined();
  });

  it("returns only verified production models with positive prices", () => {
    const models = getVerifiedModelsByProvider("OpenAI");

    expect(models.length).toBeGreaterThan(0);

    for (const model of models) {
      expect(model.provider).toBe("OpenAI");
      expect(model.pricingVerified).toBe(true);
      expect(model.availability).toBe("production");
      expect(model.inputPricePerMillion).toBeGreaterThan(0);
      expect(model.outputPricePerMillion).toBeGreaterThan(0);
    }
  });

  it("returns no verified models for an unknown provider", () => {
    expect(
      getVerifiedModelsByProvider("Unknown Provider")
    ).toEqual([]);
  });

  it("finds a verified production model by ID", () => {
    const expected = getVerifiedModelsByProvider("OpenAI")[0];

    expect(expected).toBeDefined();
    expect(getVerifiedModelById(expected.id)).toEqual(expected);
  });

  it("returns undefined for an unknown model ID", () => {
    expect(
      getVerifiedModelById("unknown-model-id")
    ).toBeUndefined();
  });

  it("does not return unverified models", () => {
    const unverified = MODEL_CATALOGUE.find(
      (model) => !model.pricingVerified
    );

    if (unverified) {
      expect(
        getVerifiedModelById(unverified.id)
      ).toBeUndefined();
    }
  });

  it("returns only production models", () => {
    const models = getProductionModels();

    expect(models.length).toBeGreaterThan(0);

    expect(
      models.every((model) => model.availability === "production")
    ).toBe(true);
  });

  it("excludes preview models from production models", () => {
    const models = getProductionModels();

    expect(
      models.some((model) => model.availability === "preview")
    ).toBe(false);
  });

  it("returns only calculable models", () => {
    const models = getCalculableModels();

    expect(models.length).toBeGreaterThan(0);

    for (const model of models) {
      expect(model.pricingVerified).toBe(true);
      expect(model.availability).toBe("production");
      expect(model.inputPricePerMillion).toBeGreaterThan(0);
      expect(model.outputPricePerMillion).toBeGreaterThan(0);
    }
  });

  it("excludes invalid models from calculable models", () => {
    const models = getCalculableModels();

    expect(
      models.every(
        (model) =>
          model.pricingVerified &&
          model.availability === "production" &&
          model.inputPricePerMillion > 0 &&
          model.outputPricePerMillion > 0
      )
    ).toBe(true);
  });
});
