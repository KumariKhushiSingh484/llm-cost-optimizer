
import {
  MODEL_CATALOGUE,
  getVerifiedModelById,
  type ProviderModel,
} from "@/lib/models";

export type WorkloadInput = {
  id: string;
  provider: string;
  model: string;
  requests: string;
  inputTokens: string;
  outputTokens: string;
  taskType: string;
  quality: string;
  cacheShare: string;
  batchShare: string;
};

export type CostBreakdown = {
  workloadId: string;
  currentModel: string;
  recommendedModel: string;

  currentMonthlyCost: number;
  optimizedMonthlyCost: number;

  modelDowngradeSavings: number;
  batchSavings: number;
  routingSavings: number;
  cachingSavings: number;
  committedCapacitySavings: number;

  totalSavings: number;
  annualSavings: number;

  assumptions: string[];
  reasons: string[];
};

export type CostEngineResult = {
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
  breakdown: CostBreakdown[];
  warnings: string[];
};

type Volume = {
  requests: number;
  inputTokens: number;
  outputTokens: number;
};

type OptimizationCosts = {
  total: number;
  batchSavings: number;
  routingSavings: number;
  cachingSavings: number;
  assumptions: string[];
};

const MILLION = 1_000_000;

// Assignment assumption, not a provider-specific quote.
const COMMITTED_CAPACITY_DISCOUNT = 0.20;

// Explicit illustrative routing assumption.
// 30% of eligible requests are treated as simple requests.
const EASY_REQUEST_ROUTING_SHARE = 0.30;

const TIER_RANK: Record<ProviderModel["tier"], number> = {
  smallest: 1,
  "mid-tier": 2,
  flagship: 3,
};

function parseNumber(value: string, fieldName: string): number {
  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`${fieldName} must be a valid non-negative number.`);
  }

  return parsed;
}

function readVolume(workload: WorkloadInput): Volume {
  const requests = parseNumber(
    workload.requests,
    "Monthly requests"
  );

  const inputTokens = parseNumber(
    workload.inputTokens,
    "Average input tokens"
  );

  const outputTokens = parseNumber(
    workload.outputTokens,
    "Average output tokens"
  );

  if (
    !Number.isSafeInteger(requests) ||
    !Number.isSafeInteger(inputTokens) ||
    !Number.isSafeInteger(outputTokens)
  ) {
    throw new Error("Request and token counts must be whole numbers.");
  }

  if (requests <= 0) {
    throw new Error("Monthly requests must be greater than zero.");
  }

  return {
    requests,
    inputTokens,
    outputTokens,
  };
}

function validatePercentage(value: string, fieldName: string): number {
  const parsed = parseNumber(value, fieldName);

  if (parsed > 100) {
    throw new Error(`${fieldName} cannot exceed 100%.`);
  }

  return parsed / 100;
}

function costAtStandardRates(
  model: ProviderModel,
  volume: Volume
): number {
  const inputCost =
    (volume.requests *
      volume.inputTokens *
      model.inputPricePerMillion) /
    MILLION;

  const outputCost =
    (volume.requests *
      volume.outputTokens *
      model.outputPricePerMillion) /
    MILLION;

  return inputCost + outputCost;
}

function costAtBatchRates(
  model: ProviderModel,
  volume: Volume
): number | null {
  if (
    model.batchInputPricePerMillion === null ||
    model.batchOutputPricePerMillion === null
  ) {
    return null;
  }

  const inputCost =
    (volume.requests *
      volume.inputTokens *
      model.batchInputPricePerMillion) /
    MILLION;

  const outputCost =
    (volume.requests *
      volume.outputTokens *
      model.batchOutputPricePerMillion) /
    MILLION;

  return inputCost + outputCost;
}

function getCheaperModel(
  currentModel: ProviderModel,
  quality: string,
  taskType: string
): ProviderModel | null {
  if (quality === "Must stay frontier") {
    return null;
  }

  // Conservative rule for code and agentic workloads.
  const maximumTier =
    taskType === "Code Generation" ||
    taskType === "Agentic / Multi-step"
      ? 2
      : quality === "Cheapest that works"
        ? 1
        : 2;

  const candidates = MODEL_CATALOGUE.filter(
    (model) =>
      model.pricingVerified &&
      model.provider === currentModel.provider &&
      model.id !== currentModel.id &&
      TIER_RANK[model.tier] <= maximumTier
  );

  const sorted = candidates.sort((a, b) => {
    const costA =
      a.inputPricePerMillion + a.outputPricePerMillion;

    const costB =
      b.inputPricePerMillion + b.outputPricePerMillion;

    return costA - costB;
  });

  return sorted[0] ?? null;
}

function getRoutingModel(
  currentModel: ProviderModel,
  quality: string,
  taskType: string
): ProviderModel | null {
  if (
    quality === "Must stay frontier" ||
    taskType === "Code Generation" ||
    taskType === "Agentic / Multi-step"
  ) {
    return null;
  }

  const candidates = MODEL_CATALOGUE.filter(
    (model) =>
      model.pricingVerified &&
      model.tier === "smallest" &&
      model.id !== currentModel.id &&
      model.inputPricePerMillion > 0 &&
      model.outputPricePerMillion > 0
  );

  const sorted = candidates.sort((a, b) => {
    const costA =
      a.inputPricePerMillion + a.outputPricePerMillion;

    const costB =
      b.inputPricePerMillion + b.outputPricePerMillion;

    return costA - costB;
  });

  return sorted[0] ?? null;
}

function calculateCachingCost(
  model: ProviderModel,
  requests: number,
  inputTokens: number,
  outputTokens: number,
  cacheShare: number
): number | null {
  if (
    cacheShare <= 0 ||
    model.cachedInputPricePerMillion === null ||
    model.cacheWritePricePerMillion === null
  ) {
    return null;
  }

  const repeatedTokens =
    requests * inputTokens * cacheShare;

  const nonRepeatedTokens =
    requests * inputTokens - repeatedTokens;

  const normalInputCost =
    (nonRepeatedTokens * model.inputPricePerMillion) /
    MILLION;

  const cacheReadCost =
    (repeatedTokens * model.cachedInputPricePerMillion) /
    MILLION;

  // Conservative assumption: one cache write per request.
  // Actual cache-write frequency depends on application behaviour.
  const cacheWriteCost =
    (repeatedTokens * model.cacheWritePricePerMillion) /
    MILLION;

  const outputCost =
    (requests * outputTokens * model.outputPricePerMillion) /
    MILLION;

  return normalInputCost + cacheReadCost + cacheWriteCost + outputCost;
}

function calculateOptimizationCosts(
  model: ProviderModel,
  volume: Volume,
  cacheShare: number,
  batchShare: number,
  quality: string,
  taskType: string
): OptimizationCosts {
  const assumptions: string[] = [];

  const standardCost = costAtStandardRates(model, volume);

  let batchSavings = 0;
  let routingSavings = 0;
  let cachingSavings = 0;

  // ------------------------------------------------
  // 1. Batch allocation
  // ------------------------------------------------

  const batchRequests = volume.requests * batchShare;
  const requestsAfterBatch = volume.requests - batchRequests;

  let batchCost = 0;

  if (batchRequests > 0) {
    const batchVolume: Volume = {
      requests: batchRequests,
      inputTokens: volume.inputTokens,
      outputTokens: volume.outputTokens,
    };

    const batchRateCost = costAtBatchRates(model, batchVolume);

    if (batchRateCost !== null) {
      batchCost = batchRateCost;
      batchSavings =
        costAtStandardRates(model, batchVolume) - batchCost;

      assumptions.push(
        "Batch pricing is applied only to batch-eligible requests."
      );
    } else {
      batchCost = costAtStandardRates(model, batchVolume);

      assumptions.push(
        `${model.name} has no verified batch rates; batch savings are zero.`
      );
    }
  }

  // ------------------------------------------------
  // 2. Routing allocation
  // ------------------------------------------------

  const routingCandidate = getRoutingModel(
    model,
    quality,
    taskType
  );

  const routeShare =
    routingCandidate !== null
      ? EASY_REQUEST_ROUTING_SHARE
      : 0;

  const routingRequests =
    requestsAfterBatch * routeShare;

  const requestsAfterRouting =
    requestsAfterBatch - routingRequests;

  let routingCost = 0;

  if (routingRequests > 0 && routingCandidate) {
    const routedVolume: Volume = {
      requests: routingRequests,
      inputTokens: volume.inputTokens,
      outputTokens: volume.outputTokens,
    };

    const originalRouteCost =
      costAtStandardRates(model, routedVolume);

    const cheaperRouteCost =
      costAtStandardRates(routingCandidate, routedVolume);

    routingCost = cheaperRouteCost;

    routingSavings = Math.max(
      0,
      originalRouteCost - cheaperRouteCost
    );

    assumptions.push(
      `Illustrative routing assumption: ${Math.round(
        routeShare * 100
      )}% of non-batch requests use ${routingCandidate.name}.`
    );
  }

  // ------------------------------------------------
  // 3. Caching allocation
  // ------------------------------------------------

  let normalRequestCost = 0;

  if (requestsAfterRouting > 0) {
    const normalVolume: Volume = {
      requests: requestsAfterRouting,
      inputTokens: volume.inputTokens,
      outputTokens: volume.outputTokens,
    };

    const cachingCost = calculateCachingCost(
      model,
      requestsAfterRouting,
      volume.inputTokens,
      volume.outputTokens,
      cacheShare
    );

    if (cachingCost !== null) {
      normalRequestCost = cachingCost;

      const baselineCost = costAtStandardRates(
        model,
        normalVolume
      );

      cachingSavings = Math.max(
        0,
        baselineCost - cachingCost
      );

      assumptions.push(
        "Caching is applied only to non-batch and non-routed requests."
      );

      assumptions.push(
        "Cache-write cost assumes one write per request; actual cache lifecycle can change this cost."
      );
    } else {
      normalRequestCost = costAtStandardRates(
        model,
        normalVolume
      );

      if (cacheShare > 0) {
        assumptions.push(
          `${model.name} does not have both verified cache-read and cache-write rates; caching savings are zero.`
        );
      }
    }
  }

  const total =
    batchCost + routingCost + normalRequestCost;

  // Safety check: optimizations must never increase reported savings.
  return {
    total: Math.min(standardCost, total),
    batchSavings: Math.max(0, batchSavings),
    routingSavings: Math.max(0, routingSavings),
    cachingSavings: Math.max(0, cachingSavings),
    assumptions,
  };
}

export function calculateWorkloadCost(
  workloads: WorkloadInput[]
): CostEngineResult {
  if (workloads.length === 0) {
    throw new Error(
      "Add at least one workload before calculating costs."
    );
  }

  const breakdown: CostBreakdown[] = [];
  const warnings: string[] = [];

  for (let index = 0; index < workloads.length; index++) {
    const workload = workloads[index];

    const currentModel = getVerifiedModelById(workload.model);

    if (!currentModel) {
      warnings.push(
        `Workload ${index + 1}: pricing for the selected model is not verified. This workload was excluded.`
      );
      continue;
    }

    if (currentModel.provider !== workload.provider) {
      throw new Error(
        `Workload ${index + 1}: selected model does not match the selected provider.`
      );
    }

    const volume = readVolume(workload);

    const cacheShare = validatePercentage(
      workload.cacheShare,
      "Repeated prefix share"
    );

    const batchShare = validatePercentage(
      workload.batchShare,
      "Batch eligible share"
    );

    const currentCost = costAtStandardRates(
      currentModel,
      volume
    );

    // --------------------------------------------
    // Model downgrade
    // --------------------------------------------

    const replacement = getCheaperModel(
      currentModel,
      workload.quality,
      workload.taskType
    );

    let selectedModel = currentModel;
    let modelDowngradeSavings = 0;
    const reasons: string[] = [];

    if (replacement) {
      const replacementCost = costAtStandardRates(
        replacement,
        volume
      );

      if (replacementCost < currentCost) {
        selectedModel = replacement;
        modelDowngradeSavings =
          currentCost - replacementCost;

        reasons.push(
          `Lower-cost ${replacement.tier} model selected within the same provider.`
        );
      }
    }

    // --------------------------------------------
    // Other optimizations
    // --------------------------------------------

    const optimized = calculateOptimizationCosts(
      selectedModel,
      volume,
      cacheShare,
      batchShare,
      workload.quality,
      workload.taskType
    );

    if (optimized.batchSavings > 0) {
      reasons.push("Published batch pricing reduces eligible request costs.");
    }

    if (optimized.routingSavings > 0) {
      reasons.push("Illustrative easy-request routing reduces model costs.");
    }

    if (optimized.cachingSavings > 0) {
      reasons.push("Published cache-read and cache-write rates are applied.");
    }

    // --------------------------------------------
    // Committed capacity
    // --------------------------------------------

    // Assignment assumption, not a provider quote.
    const committedCapacitySavings =
      optimized.total * COMMITTED_CAPACITY_DISCOUNT;

    const optimizedMonthlyCost =
      optimized.total - committedCapacitySavings;

    const totalSavings = Math.max(
      0,
      currentCost - optimizedMonthlyCost
    );

    breakdown.push({
      workloadId: workload.id,
      currentModel: currentModel.name,
      recommendedModel: selectedModel.name,

      currentMonthlyCost: currentCost,
      optimizedMonthlyCost,

      modelDowngradeSavings,
      batchSavings: optimized.batchSavings,
      routingSavings: optimized.routingSavings,
      cachingSavings: optimized.cachingSavings,
      committedCapacitySavings,

      totalSavings,
      annualSavings: totalSavings * 12,

      assumptions: [
        ...optimized.assumptions,
        "Committed capacity uses the assignment's illustrative flat 20% discount assumption.",
      ],

      reasons,
    });
  }

  if (breakdown.length === 0) {
    throw new Error(
      "No workload could be calculated because all selected model prices are unverified."
    );
  }

  const currentMonthlyCost = breakdown.reduce(
    (sum, item) => sum + item.currentMonthlyCost,
    0
  );

  const optimizedMonthlyCost = breakdown.reduce(
    (sum, item) => sum + item.optimizedMonthlyCost,
    0
  );

  const monthlySavings = Math.max(
    0,
    currentMonthlyCost - optimizedMonthlyCost
  );

  const annualSavings = monthlySavings * 12;

  const savingsPercentage =
    currentMonthlyCost > 0
      ? (monthlySavings / currentMonthlyCost) * 100
      : 0;

  return {
    currentMonthlyCost,
    optimizedMonthlyCost,
    monthlySavings,
    annualSavings,
    savingsPercentage,
    breakdown,
    warnings,
  };
}
