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

type Allocation = {
  total: number;
  batchSavings: number;
  routingSavings: number;
  cachingSavings: number;
  assumptions: string[];
  reasons: string[];
};

const MILLION = 1_000_000;

// Assignment assumption, not a provider-specific quote.
const COMMITTED_CAPACITY_DISCOUNT = 0.20;

// Illustrative assumption: 30% of eligible requests are simple requests.
const EASY_REQUEST_ROUTING_SHARE = 0.30;

const TASK_TYPES = [
  "Chat",
  "Classification / Extraction",
  "Summarisation",
  "Code Generation",
  "RAG / Q&A",
  "Agentic / Multi-step",
] as const;

const QUALITY_OPTIONS = [
  "Must stay frontier",
  "Good enough is fine",
  "Cheapest that works",
] as const;

const TIER_RANK: Record<ProviderModel["tier"], number> = {
  smallest: 1,
  "mid-tier": 2,
  flagship: 3,
};

function parseNumber(value: string, fieldName: string): number {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(
      `${fieldName} must be a valid non-negative number.`
    );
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
    throw new Error(
      "Request and token counts must be whole numbers."
    );
  }

  if (requests <= 0) {
    throw new Error(
      "Monthly requests must be greater than zero."
    );
  }

  return {
    requests,
    inputTokens,
    outputTokens,
  };
}

function validatePercentage(
  value: string,
  fieldName: string
): number {
  const parsed = parseNumber(value, fieldName);

  if (parsed > 100) {
    throw new Error(
      `${fieldName} cannot exceed 100%.`
    );
  }

  return parsed / 100;
}

function validateWorkloadOptions(workload: WorkloadInput): void {
  if (
    !TASK_TYPES.includes(
      workload.taskType as (typeof TASK_TYPES)[number]
    )
  ) {
    throw new Error("Please select a valid task type.");
  }

  if (
    !QUALITY_OPTIONS.includes(
      workload.quality as (typeof QUALITY_OPTIONS)[number]
    )
  ) {
    throw new Error("Please select a valid quality requirement.");
  }
}

type PricingRates = {
  input: number;
  output: number;
  cachedInput: number | null;
  cacheWrite: number | null;
  batchInput: number | null;
  batchOutput: number | null;
};

/**
 * Selects provider rates using the workload's average input-token count.
 * The form does not capture the distribution of request lengths, so this
 * is an estimate when a workload contains a mix of short and long requests.
 */
function getPricingRates(
  model: ProviderModel,
  inputTokens: number
): PricingRates {
  const useLongContext =
    model.longContextThreshold !== undefined &&
    inputTokens > model.longContextThreshold &&
    model.longInputPricePerMillion !== undefined &&
    model.longOutputPricePerMillion !== undefined;

  if (!useLongContext) {
    return {
      input: model.inputPricePerMillion,
      output: model.outputPricePerMillion,
      cachedInput: model.cachedInputPricePerMillion,
      cacheWrite: model.cacheWritePricePerMillion,
      batchInput: model.batchInputPricePerMillion,
      batchOutput: model.batchOutputPricePerMillion,
    };
  }

  return {
    input: model.longInputPricePerMillion!,
    output: model.longOutputPricePerMillion!,
    cachedInput:
      model.longCachedInputPricePerMillion !== undefined
        ? model.longCachedInputPricePerMillion
        : model.cachedInputPricePerMillion,
    cacheWrite:
      model.longCacheWritePricePerMillion !== undefined
        ? model.longCacheWritePricePerMillion
        : model.cacheWritePricePerMillion,
    batchInput:
      model.longBatchInputPricePerMillion !== undefined
        ? model.longBatchInputPricePerMillion
        : model.batchInputPricePerMillion,
    batchOutput:
      model.longBatchOutputPricePerMillion !== undefined
        ? model.longBatchOutputPricePerMillion
        : model.batchOutputPricePerMillion,
  };
}

function usesLongContextPricing(
  model: ProviderModel,
  inputTokens: number
): boolean {
  return (
    model.longContextThreshold !== undefined &&
    inputTokens > model.longContextThreshold &&
    model.longInputPricePerMillion !== undefined &&
    model.longOutputPricePerMillion !== undefined
  );
}

function standardCost(
  model: ProviderModel,
  volume: Volume
): number {
  const rates = getPricingRates(model, volume.inputTokens);

  const inputCost =
    (volume.requests * volume.inputTokens * rates.input) /
    MILLION;

  const outputCost =
    (volume.requests * volume.outputTokens * rates.output) /
    MILLION;

  const total = inputCost + outputCost;

  if (!Number.isFinite(total)) {
    throw new Error("Calculated cost exceeds the supported numeric range.");
  }

  return total;
}

function batchCost(
  model: ProviderModel,
  volume: Volume
): number | null {
  const rates = getPricingRates(model, volume.inputTokens);

  if (rates.batchInput === null || rates.batchOutput === null) {
    return null;
  }

  const inputCost =
    (volume.requests * volume.inputTokens * rates.batchInput) /
    MILLION;

  const outputCost =
    (volume.requests * volume.outputTokens * rates.batchOutput) /
    MILLION;

  return inputCost + outputCost;
}

function costForRequests(
  model: ProviderModel,
  requests: number,
  inputTokens: number,
  outputTokens: number
): number {
  return standardCost(model, {
    requests,
    inputTokens,
    outputTokens,
  });
}

function getCheaperModel(
  current: ProviderModel,
  quality: string,
  taskType: string,
  volume: Volume
): ProviderModel | null {
  if (quality === "Must stay frontier") {
    return null;
  }

  const isComplexTask =
    taskType === "Code Generation" ||
    taskType === "Agentic / Multi-step";

  const maxTier =
    isComplexTask
      ? 2
      : quality === "Cheapest that works"
        ? 1
        : 2;

  const currentCost = standardCost(current, volume);

  const candidates = MODEL_CATALOGUE
    .filter(
      (candidate) =>
        candidate.pricingVerified &&
        candidate.availability === "production" &&
        candidate.provider === current.provider &&
        candidate.id !== current.id &&
        candidate.inputPricePerMillion > 0 &&
        candidate.outputPricePerMillion > 0 &&
        TIER_RANK[candidate.tier] <= maxTier &&
        (
          quality !== "Good enough is fine" ||
          candidate.tier !== "smallest"
        )
    )
    .map((candidate) => ({
      candidate,
      cost: standardCost(candidate, volume),
    }))
    .filter((item) => item.cost < currentCost)
    .sort((a, b) => a.cost - b.cost);

  return candidates[0]?.candidate ?? null;
}

function getRoutingModel(
  current: ProviderModel,
  quality: string,
  taskType: string,
  volume: Volume
): ProviderModel | null {
  if (
    quality === "Must stay frontier" ||
    taskType === "Code Generation" ||
    taskType === "Agentic / Multi-step"
  ) {
    return null;
  }

  const currentCost = standardCost(current, volume);

  const candidates = MODEL_CATALOGUE
    .filter(
      (candidate) =>
        candidate.pricingVerified &&
        candidate.availability === "production" &&
        candidate.tier === "smallest" &&
        candidate.provider === current.provider &&
        candidate.id !== current.id &&
        candidate.inputPricePerMillion > 0 &&
        candidate.outputPricePerMillion > 0
    )
    .map((candidate) => ({
      candidate,
      cost: standardCost(candidate, volume),
    }))
    .filter((item) => item.cost < currentCost)
    .sort((a, b) => a.cost - b.cost);

  return candidates[0]?.candidate ?? null;
}

/**
 * Cache estimate:
 *
 * 1. Non-repeated tokens use standard input pricing.
 * 2. If a separate cache-write rate exists, one shared-prefix write
 *    is assumed per workload line per month.
 * 3. Remaining repeated-prefix tokens use cached-input pricing.
 * 4. If no separate write rate exists, the first request's repeated
 *    prefix is priced as a cache miss at standard input pricing.
 *
 * If caching would increase cost, the engine does not apply it.
 * Actual TTL expiry, eviction and prefix mismatch can increase costs.
 */
function cachedInputCost(
  model: ProviderModel,
  requests: number,
  inputTokens: number,
  cacheShare: number
): {
  cost: number;
  applied: boolean;
  assumption?: string;
} {
  const rates = getPricingRates(model, inputTokens);

  const standardInputCost =
    (requests * inputTokens * rates.input) / MILLION;

  if (cacheShare <= 0 || rates.cachedInput === null) {
    return {
      cost: standardInputCost,
      applied: false,
    };
  }

  const repeatedPerRequest =
    inputTokens * cacheShare;

  const repeatedTotal =
    requests * repeatedPerRequest;

  const nonRepeatedTotal =
    requests * inputTokens - repeatedTotal;

  const normalCost =
    (nonRepeatedTotal * rates.input) / MILLION;

  let repeatedCost: number;
  let assumption: string;

  if (rates.cacheWrite !== null) {
    const firstWrite = Math.min(
      repeatedTotal,
      repeatedPerRequest
    );

    const cacheReads = Math.max(
      0,
      repeatedTotal - firstWrite
    );

    const writeCost =
      (firstWrite * rates.cacheWrite) / MILLION;

    const readCost =
      (cacheReads * rates.cachedInput) / MILLION;

    repeatedCost = writeCost + readCost;

    assumption =
      "Cache estimate assumes one cache write for the shared prefix per workload line per month. Remaining repeated-prefix tokens use the published cache-hit rate. Actual TTL expiry and eviction may increase cost.";
  } else {
    const firstMiss = Math.min(
      repeatedTotal,
      repeatedPerRequest
    );

    const cacheHits = Math.max(
      0,
      repeatedTotal - firstMiss
    );

    const missCost =
      (firstMiss * rates.input) / MILLION;

    const hitCost =
      (cacheHits * rates.cachedInput) / MILLION;

    repeatedCost = missCost + hitCost;

    assumption =
      "Provider publishes a cache-hit rate but no separate write fee. The first request's repeated prefix is priced as a cache miss; subsequent requests use the published cache-hit rate. Actual cache expiry may increase cost.";
  }

  const estimatedCost = normalCost + repeatedCost;

  // Do not claim savings or apply caching when its estimate is
  // more expensive than standard input pricing.
  if (estimatedCost >= standardInputCost) {
    return {
      cost: standardInputCost,
      applied: false,
      assumption:
        "Caching was not applied because the estimated cache-write and cache-hit charges do not reduce input cost.",
    };
  }

  return {
    cost: estimatedCost,
    applied: true,
    assumption,
  };
}

function calculateOptimizations(
  model: ProviderModel,
  volume: Volume,
  cacheShare: number,
  batchShare: number,
  quality: string,
  taskType: string
): Allocation {
  const assumptions: string[] = [];
  const reasons: string[] = [];

  let batchSavings = 0;
  let routingSavings = 0;
  let cachingSavings = 0;

  // 1. Batch allocation.
  const requestedBatchRequests =
    volume.requests * batchShare;

  const selectedRates = getPricingRates(model, volume.inputTokens);

  const hasBatchRates =
    selectedRates.batchInput !== null &&
    selectedRates.batchOutput !== null;

  const batchRequests = hasBatchRates
    ? requestedBatchRequests
    : 0;

  const nonBatchRequests =
    volume.requests - batchRequests;

  let total = 0;

  if (batchRequests > 0) {
    const batchVolume: Volume = {
      requests: batchRequests,
      inputTokens: volume.inputTokens,
      outputTokens: volume.outputTokens,
    };

    const pricedBatch = batchCost(model, batchVolume);
    const baselineBatch = standardCost(model, batchVolume);

    const actualBatchCost = pricedBatch ?? baselineBatch;

    total += actualBatchCost;

    batchSavings = Math.max(
      0,
      baselineBatch - actualBatchCost
    );

    if (batchSavings > 0) {
      assumptions.push(
        "Published provider Batch API rates are applied only to the batch-eligible share."
      );

      reasons.push(
        "Batch processing reduces the cost of eligible requests."
      );
    }
  }

  if (
    requestedBatchRequests > 0 &&
    !hasBatchRates
  ) {
    assumptions.push(
      `${model.name} has no verified Batch API rates; the batch-eligible share receives no batch discount.`
    );
  }

  // 2. Routing applies only to non-batch requests.
  const routingModel = getRoutingModel(
    model,
    quality,
    taskType,
    volume
  );

  const routedRequests =
    routingModel !== null
      ? nonBatchRequests * EASY_REQUEST_ROUTING_SHARE
      : 0;

  const remainingRequests =
    nonBatchRequests - routedRequests;

  if (
    routedRequests > 0 &&
    routingModel !== null
  ) {
    const originalRouteCost = costForRequests(
      model,
      routedRequests,
      volume.inputTokens,
      volume.outputTokens
    );

    const cheaperRouteCost = costForRequests(
      routingModel,
      routedRequests,
      volume.inputTokens,
      volume.outputTokens
    );

    total += cheaperRouteCost;

    routingSavings = Math.max(
      0,
      originalRouteCost - cheaperRouteCost
    );

    assumptions.push(
      `Illustrative routing assumption: ${Math.round(
        EASY_REQUEST_ROUTING_SHARE * 100
      )}% of non-batch requests use ${routingModel.name}; this split is not measured traffic.`
    );

    reasons.push(
      `Simple eligible requests are illustratively routed to lower-cost ${routingModel.name}.`
    );
  }

  // 3. Caching applies only to requests remaining after batch/routing.
  if (remainingRequests > 0) {
    const baselineInputCost =
      (remainingRequests *
        volume.inputTokens *
        selectedRates.input) /
      MILLION;

    const cacheEstimate = cachedInputCost(
      model,
      remainingRequests,
      volume.inputTokens,
      cacheShare
    );

    const outputCost =
      (remainingRequests *
        volume.outputTokens *
        selectedRates.output) /
      MILLION;

    const baseline =
      baselineInputCost + outputCost;

    const cachedTotal =
      cacheEstimate.cost + outputCost;

    total += cachedTotal;

    cachingSavings = cacheEstimate.applied
      ? Math.max(0, baseline - cachedTotal)
      : 0;

    if (cacheEstimate.assumption) {
      assumptions.push(cacheEstimate.assumption);
    }

    if (cacheEstimate.applied) {
      assumptions.push(
        "Caching applies only to requests outside the batch and routing allocations."
      );

      if (cachingSavings > 0) {
        reasons.push(
          "Published cache-hit/write pricing reduces repeated-prefix input cost."
        );
      }
    } else if (cacheShare > 0) {
      assumptions.push(
        `${model.name} has no beneficial verified caching rate for this workload; no caching savings are estimated.`
      );
    }
  }

  return {
    total,
    batchSavings,
    routingSavings,
    cachingSavings,
    assumptions,
    reasons,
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

  workloads.forEach((workload, index) => {
    const currentModel = getVerifiedModelById(
      workload.model
    );

    if (!currentModel) {
      warnings.push(
        `Workload ${index + 1}: selected model is unverified, preview-only, or has no positive published input/output price. This workload was excluded.`
      );
      return;
    }

    if (currentModel.provider !== workload.provider) {
      throw new Error(
        `Workload ${index + 1}: selected model does not match the selected provider.`
      );
    }

    validateWorkloadOptions(workload);

    const volume = readVolume(workload);

    const cacheShare = validatePercentage(
      workload.cacheShare,
      "Repeated prefix share"
    );

    const batchShare = validatePercentage(
      workload.batchShare,
      "Batch eligible share"
    );

    const currentCost = standardCost(
      currentModel,
      volume
    );

    // 1. Model downgrade.
    const replacement = getCheaperModel(
      currentModel,
      workload.quality,
      workload.taskType,
      volume
    );

    const selectedModel = replacement ?? currentModel;

    const selectedModelBaseCost = standardCost(
      selectedModel,
      volume
    );

    const modelDowngradeSavings = Math.max(
      0,
      currentCost - selectedModelBaseCost
    );

    const reasons: string[] = [];

    if (replacement) {
      reasons.push(
        `Lower-cost ${replacement.tier} model selected within the same provider. Task quality must still be validated against your own evaluation dataset.`
      );
    }

    // 2. Batch, routing and caching on the selected model.
    const optimized = calculateOptimizations(
      selectedModel,
      volume,
      cacheShare,
      batchShare,
      workload.quality,
      workload.taskType
    );

    if (usesLongContextPricing(selectedModel, volume.inputTokens)) {
      optimized.assumptions.push(
        `Long-context pricing is estimated because average input tokens (${volume.inputTokens.toLocaleString()}) exceed the ${selectedModel.longContextThreshold!.toLocaleString()}-token threshold. The form does not capture the distribution of request lengths, so actual mixed-length billing may differ.`
      );
    }

    // 3. Apply committed capacity exactly once.
    const committedCapacitySavings =
      optimized.total * COMMITTED_CAPACITY_DISCOUNT;

    const optimizedMonthlyCost =
      optimized.total - committedCapacitySavings;

    const totalSavings =
      modelDowngradeSavings +
      optimized.batchSavings +
      optimized.routingSavings +
      optimized.cachingSavings +
      committedCapacitySavings;

    const reconciledSavings =
      currentCost - optimizedMonthlyCost;

    // This should hold by construction. Fail loudly rather than
    // silently changing displayed savings components.
    if (
      Math.abs(totalSavings - reconciledSavings) >
      Math.max(0.000001, Math.abs(reconciledSavings) * 1e-10)
    ) {
      throw new Error(
        `Workload ${index + 1}: savings components do not reconcile with the optimized cost.`
      );
    }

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
      totalSavings: reconciledSavings,
      annualSavings: reconciledSavings * 12,
      assumptions: [
        ...optimized.assumptions,
        "Committed capacity is an illustrative flat 20% assignment assumption, not a provider quote or guaranteed discount.",
      ],
      reasons: [
        ...reasons,
        ...optimized.reasons,
      ],
    });
  });

  if (breakdown.length === 0) {
    throw new Error(
      "No workload could be calculated because all selected model prices are unverified or unavailable."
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

  const monthlySavings =
    currentMonthlyCost - optimizedMonthlyCost;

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