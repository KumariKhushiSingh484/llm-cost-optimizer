
# Pricing Sources and Assumptions

**Last checked:** 2026-12-24
**Currency:** USD per 1 million tokens (MTok), unless otherwise stated.

## 1. Official Pricing Sources

| Provider | Official pricing documentation |
|---|---|
| OpenAI | https://developers.openai.com/api/docs/pricing |
| Anthropic | https://platform.claude.com/docs/en/about-claude/pricing |
| Google Gemini | https://ai.google.dev/gemini-api/docs/pricing |
| Mistral | https://docs.mistral.ai/inference/pricing |
| DeepSeek | https://api-docs.deepseek.com/quick_start/pricing/ |
| Groq | https://console.groq.com/docs/models |

Prices below are recorded catalogue assumptions. Recheck official provider documentation before production cost decisions.

## 2. Verification Status

### OpenAI

Catalogue rates are based on Standard Short-context pricing.

Official source:
https://developers.openai.com/api/docs/pricing

The current catalogue records:

- GPT-6.3 Astra
- GPT-6.2 Sol
- GPT-6.1 Terra
- GPT-6 Luna

Important limitations:

- Long-context rates are not modelled.
- Short-context pricing must not be applied above the provider's published threshold.
- Cache write retention is assumed to be 30 minutes.
- The catalogue does not model 12-hour cache writes.
- Fast and Ultrafast processing modes are excluded.
- Batch rates are applied only where published and verified.

### Anthropic

Catalogue rates are based on Global Standard pricing.

Official source:
https://platform.claude.com/docs/en/about-claude/pricing

The current catalogue records:

- Claude Opus 5.6 — flagship — $4 input / $20 output per MTok
- Claude Sonnet 5.6 — mid-tier — $2 input / $10 output per MTok
- Claude Haiku 5.5 — smallest — $0.10 input / $0.50 output per MTok

Important limitations:

- The calculator uses 5-minute cache-write pricing.
- One-hour cache-write pricing is higher.
- Cache-hit pricing is model-specific.
- Haiku's listed standard rates apply to prompts up to 100K tokens.
- Longer prompts may have different prices.
- Regional inference premiums are not modelled.
### Google Gemini

Official source:
https://ai.google.dev/gemini-api/docs/pricing

The current source-code catalogue records these entries:

| Catalogue name | Input / output price per MTok |
|---|---:|
| Gemini 4 Carbon | $4 / $20 |
| Gemini 4 Neon | $3 / $15 |
| Gemini 4 Hydrogen | $1.50 / $7.50 |
| Gemini Helium | $1.50 / $7.50 |
| Gemini 3.5 Flash-Lite | $0.30 / $2.50 |

These entries are marked pricing-verified and production in `src/lib/models.ts`. The catalogue uses the Global pricing basis. Confirm exact API model IDs and applicable pricing rows against the official Gemini Developer API documentation before changing source-code values. Do not substitute Vertex AI or other regional pricing.
### Mistral

Official source:
https://docs.mistral.ai/inference/pricing

The current catalogue records:

- Mistral Large 4
- Mistral Small 4
- Ministral 3 3B

Important limitations:

- Catalogue rates use the recorded Global pricing basis.
- Cached-input rates are used only where explicitly published.
- No separate cache-write fee is assumed where none is published.
- No Batch discount is assumed without an exact verified rate.
- Regional inference premiums and other processing differences are not modelled.

### DeepSeek

Official source:
https://api-docs.deepseek.com/quick_start/pricing/

The current API model identifiers recorded are:

| API model ID | Current documented model version |
|---|---|
| deepseek-v4-pro | DeepSeek-V4-Pro-0813 |
| deepseek-flash | DeepSeek-V4.1-Flash-1214 |

Catalogue pricing basis: Peak pricing.

| API model | Input cache miss | Cache hit | Output |
|---|---:|---:|---:|
| deepseek-v4-pro | 1.32 | 0.044 | 3.96 |
| deepseek-flash | 0.30 | 0.006 | 1.20 |

Important limitations:

- Off-peak rates are lower than Peak rates.
- The calculator currently uses Peak rates.
- No peak/off-peak traffic distribution is estimated.
- No separate cache-write fee or Batch discount is assumed.
- Model version and API model ID must not be confused.

### Groq Hosted Open-Weight Models

Official model pages:

- https://console.groq.com/docs/model/openai/gpt-oss-120b
- https://console.groq.com/docs/model/openai/gpt-oss-20b

The current catalogue records:

- openai/gpt-oss-120b
- openai/gpt-oss-20b

Important limitations:

- These are hosted API rates, not self-hosting costs.
- No separate cache-write fee is assumed.
- No Batch discount is assumed without published evidence.
- Preview models are excluded from production recommendations.

## 3. Catalogue Verification Policy

Only models satisfying all of the following may participate in cost calculations:

1. Exact API model ID is documented.
2. Standard input price is verified.
3. Standard output price is verified.
4. Production availability is confirmed.
5. Official pricing source is recorded.
6. Verification date is recorded.

Preview-only and unverified models must not participate in production recommendations.

Missing prices must be represented as unavailable, never as free.

## 4. Batch Pricing Assumptions

- OpenAI: Published Batch rates are used only for supported models.
- Anthropic: Published Batch rates are used only for supported models.
- Gemini: No Batch discount until model and pricing are verified.
- Mistral: No Batch discount until exact applicable pricing is verified.
- DeepSeek: No Batch discount is assumed.
- Groq: No Batch discount is assumed.

No discount may be invented or inferred from another provider.

## 5. Prompt Caching Assumptions

The user supplies the repeated-prefix percentage.

For models with a separate cache-write price:

- One cache write is assumed per workload line per month.
- Remaining repeated-prefix tokens use the published cache-read price.
- Actual expiry, eviction and prefix mismatch may increase cost.
- The one-write assumption is an estimate, not guaranteed billing.

For models with a cache-hit price but no separate write price:

- The first repeated prefix is charged as a cache miss.
- Subsequent eligible repeated-prefix tokens use the published cache-hit price.
- Actual cache expiry can increase cost.

Models without a verified cache-read price receive no caching discount.

## 6. Routing Assumptions

The calculator assumes that 30% of non-batch requests may be routed to a cheaper smallest production model.

Routing is disabled for:

- Must stay frontier workloads.
- Code Generation.
- Agentic / Multi-step workloads.

This is an illustrative assumption, not measured production traffic.

Every recommended replacement must satisfy the workload's task and quality constraints using documented evidence. The cheapest model is not automatically suitable.

## 7. Committed Capacity Assumption

The calculator applies an illustrative flat 20% committed-capacity discount after other optimizations.

This is an assignment assumption, not a provider quote or guaranteed discount.

## 8. Double-Counting Prevention

Optimization allocation follows this order:

1. Model downgrade establishes the replacement model.
2. Batch pricing applies to eligible requests.
3. Routing applies only to remaining non-batch requests.
4. Caching applies only to requests remaining after routing.
5. Committed capacity applies once to the final optimized cost.

A request must not receive multiple mutually exclusive optimization allocations.

Savings components must reconcile with current cost minus optimized cost.

## 9. Known Limitations

The current calculator does not fully model:

1. Long-context pricing thresholds for every provider.
2. DeepSeek peak/off-peak traffic distribution.
3. Provider-specific cache TTL and eviction.
4. Per-task benchmark-backed quality thresholds.
5. Measured production routing percentages.
6. Image, audio, video and multimodal token charges.
7. Tool-call and provider-specific surcharges.
8. Regional and special processing-mode pricing.
9. Actual committed-capacity contract eligibility.
10. Provider-specific minimum cacheable prefix lengths.

All recommendations are estimates, not guaranteed provider invoices.

## 10. Verification and Maintenance

- Recheck official provider pricing before changing catalogue values.
- Update `checkedOn` whenever a model is reverified.
- Keep this document synchronized with `src/lib/models.ts`.
- Never mark a model verified from third-party pricing alone.
- Record unavailable prices explicitly.
- Never substitute prices from another provider API or region.
- Re-run lint, typecheck and all cost-engine tests after catalogue changes.
