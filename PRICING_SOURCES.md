# Pricing Sources and Assumptions

**Last checked:** 2026-12-22  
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

Prices below represent the catalogue's recorded pricing assumptions. Recheck official provider documentation before making production cost decisions.

## 2. Verified Model Pricing

All prices are USD per 1 million tokens.

`—` means that a separate price is not published or is not verified for this catalogue. It does not mean that the service is free.

### OpenAI

Pricing basis: Standard, Short-context pricing.

| Model | Input | Output | Cache read | 30m cache write | Batch input | Batch output |
|---|---:|---:|---:|---:|---:|---:|
| GPT-6.3 Astra | 8.00 | 40.00 | 0.40 | 10.00 | 4.00 | 20.00 |
| GPT-6.2 Sol | 2.00 | 10.00 | 0.10 | 2.50 | 1.00 | 5.00 |
| GPT-6.1 Terra | 1.00 | 5.00 | 0.05 | 1.25 | 0.50 | 2.50 |
| GPT-6 Luna | 0.10 | 0.50 | 0.01 | 0.125 | 0.05 | 0.25 |

Source: https://developers.openai.com/api/docs/pricing

Important limitations:

- These are Standard Short-context rates.
- Long-context rates may apply above the published input-token threshold.
- The calculator does not currently model long-context pricing thresholds.
- Cache-write pricing uses the configured 30-minute retention assumption.
- The calculator does not model Fast or Ultrafast processing modes.
- Batch rates are used only where published and verified.

### Anthropic

Pricing basis: Global Standard rates.

| Model | Input | Output | Cache read | 5m cache write | Batch input | Batch output |
|---|---:|---:|---:|---:|---:|---:|
| Claude Fable 5.2 | 8.00 | 40.00 | 0.20 | 10.00 | 4.00 | 20.00 |
| Claude Opus 5.5 | 4.00 | 20.00 | 0.20 | 5.00 | 2.00 | 10.00 |
| Claude Sonnet 5.5 | 2.00 | 10.00 | 0.10 | 2.50 | 1.00 | 5.00 |
| Claude Haiku 5.5 | 0.10 | 0.50 | 0.01 | 0.125 | 0.05 | 0.25 |

Source: https://platform.claude.com/docs/en/about-claude/pricing

Important limitations:

- The calculator uses the 5-minute cache-write rate.
- One-hour cache-write rates are higher.
- Haiku's listed standard rates apply to prompts up to 100K tokens.
- Longer Haiku prompts may have different pricing.
- Long-prompt pricing is not modelled by the current calculator.
- Global Standard pricing is used; regional inference premiums are not modelled.

### Google Gemini

Official source:

https://ai.google.dev/gemini-api/docs/pricing

The current catalogue contains Gemini entries that have not passed the complete pricing and model-ID verification process.

| Catalogue entry | Verification status | Calculator treatment |
|---|---|---|
| Gemini 3.1 Pro Preview | Not verified for this catalogue | Excluded |
| Gemini 3.8 Flash | Not verified for this catalogue | Excluded |
| Gemini 3.1 Flash-Lite | Not verified for this catalogue | Excluded |

Important limitations:

- Exact Gemini Developer API model IDs and applicable pricing rows must be confirmed before inclusion.
- Vertex AI prices must not be substituted for Gemini Developer API prices.
- Unverified Gemini models must not participate in cost calculations or recommendations.
- Zero values in the catalogue are placeholders for unverified prices, not claims that the models are free.

### Mistral

Official source:

https://docs.mistral.ai/inference/pricing

Pricing basis: Published Global pricing.

| Model | Input | Output | Cached input | Separate cache-write fee |
|---|---:|---:|---:|---|
| Mistral Large 4 | 0.70 | 2.10 | 0.07 | Not published |
| Mistral Small 4 | 0.15 | 0.60 | — | Not published |
| Ministral 3 3B | 0.10 | 0.10 | — | Not published |

Important limitations:

- The catalogue uses Global pricing.
- Cached-input prices are included only where published for the applicable pricing basis.
- Small 4 and Ministral 3 3B do not receive a cache discount in this catalogue.
- No separate cache-write fee is assumed where the official pricing table does not publish one.
- Preview-only models must not be recommended as production replacements.
- Other Mistral models should be added only after their exact model IDs, availability, and prices are verified.

### DeepSeek

Official source:

https://api-docs.deepseek.com/quick_start/pricing/

Pricing basis: Peak pricing.

| Model API ID | Input cache miss | Cache hit | Output |
|---|---:|---:|---:|
| deepseek-v4-pro | 1.32 | 0.044 | 3.96 |
| deepseek-flash | 0.30 | 0.006 | 1.20 |

Important limitations:

- `deepseek-flash` is the documented API model name represented by the DeepSeek V4.1 Flash catalogue entry.
- The calculator uses Peak pricing.
- Official documentation also describes lower Off-peak rates.
- The calculator does not estimate the user's peak and off-peak request distribution.
- No separate cache-write fee or batch discount is assumed.
- Only verified production models are eligible for calculations.

### Groq Hosted Open-Weight Models

Official model pages:

- https://console.groq.com/docs/model/openai/gpt-oss-120b
- https://console.groq.com/docs/model/openai/gpt-oss-20b

Pricing basis: Published Groq API rates.

| Model API ID | Input | Output | Cached input | Separate cache-write fee |
|---|---:|---:|---:|---|
| openai/gpt-oss-120b | 0.33 | 0.71 | 0.17 | Not published |
| openai/gpt-oss-20b | 0.17 | 0.36 | 0.09 | Not published |

Important limitations:

- These are hosted model prices on Groq, not self-hosting infrastructure costs.
- No separate cache-write fee is assumed.
- No batch discount is assumed without a published, verified batch rate.
- Preview models are excluded from production recommendations.

## 3. Catalogue Verification Policy

Only models with verified standard input and output token prices and production availability are eligible for cost calculations.

A model must satisfy all of the following:

1. Its exact API model ID is known.
2. Its standard input price is verified.
3. Its standard output price is verified.
4. Its production availability is confirmed.
5. Its official pricing source is recorded.
6. Its verification date is recorded.

Preview-only models are excluded from model downgrade and routing recommendations.

Unverified models must not silently receive zero prices or participate in cost calculations.

A missing optional price must be represented as unavailable, not as a free service.

## 4. Batch Pricing Assumptions

Batch pricing is applied only when the provider publishes verified batch input and output rates for the selected model.

- OpenAI: Published Batch rates are used for supported models.
- Anthropic: Published Batch rates are used for supported models.
- Google Gemini: No Batch discount is assumed until the selected model is fully verified.
- Mistral: No Batch discount is assumed in this catalogue.
- DeepSeek: No Batch discount is assumed.
- Groq: No Batch discount is assumed.

If batch pricing is not verified for a model, its batch-eligible requests receive no batch discount.

The calculator does not invent batch discounts.

## 5. Prompt Caching Assumptions

The user supplies the repeated-prefix percentage.

For models with a separate cache-write rate:

- One cache write is assumed for the shared prefix per workload line per month.
- Remaining repeated-prefix tokens are charged at the cached-input rate.
- Actual cache expiry, eviction, and prefix mismatch can increase costs.
- The one-write assumption is an estimate, not guaranteed provider billing.

For models with a cache-hit rate but no separate write rate:

- The first request's repeated prefix is priced as a cache miss.
- Subsequent repeated-prefix tokens use the published cache-hit rate.
- Actual cache expiry can increase costs.

Models without a published cache-hit rate receive no caching discount.

These calculations are estimates, not guaranteed provider billing amounts.

## 6. Routing Assumptions

The calculator assumes that 30% of non-batch requests can be routed to a cheaper smallest production model.

Routing is disabled for:

- Must stay frontier workloads.
- Code generation.
- Agentic or multi-step workloads.

This 30% split is illustrative and is not measured production traffic.

The cheapest model is not automatically guaranteed to meet the user's quality requirements.

Users should validate recommendations against their own evaluation datasets before changing production routing.

## 7. Committed Capacity Assumption

The calculator applies an illustrative flat 20% committed-capacity discount after other optimizations.

This is an assignment assumption, not a provider quote or guaranteed discount.

The calculator does not claim that every provider or model offers this exact commitment arrangement.

## 8. Double-Counting Prevention

Optimization allocation follows this order:

1. Model downgrade establishes the replacement model and its baseline cost.
2. Batch pricing is applied to batch-eligible requests.
3. Routing is applied only to remaining non-batch requests.
4. Caching is applied only to requests remaining after routing.
5. Committed capacity is applied once to the final optimized cost.

A request is not assigned to batch, routing, and caching simultaneously.

The calculator reconciles the savings components against the difference between current and optimized monthly cost.

The cache calculation must not apply caching savings to requests already assigned to batch or routing.

## 9. Known Limitations

The current calculator does not fully model:

1. Long-context pricing thresholds for every provider.
2. DeepSeek peak and off-peak traffic distribution.
3. Provider-specific cache TTL and eviction behaviour.
4. Per-task benchmark-backed quality thresholds.
5. Real measured traffic routing percentages.
6. Image, audio, video, and multimodal token charges.
7. Tool-call and other provider-specific surcharges.
8. Regional and special processing-mode pricing.
9. Actual committed-capacity contract eligibility.
10. Provider-specific minimum cacheable prefix lengths.

Pricing should be rechecked against official provider documentation before production decisions.

## 10. Verification and Maintenance

- Recheck official provider pricing before changing catalogue values.
- Update `checkedOn` in `src/lib/models.ts` whenever a model's pricing is reverified.
- Keep this document synchronized with the actual model catalogue.
- Do not mark a model verified merely because a third-party pricing aggregator lists it.
- Record unavailable prices explicitly.
- Do not substitute prices from a different provider API or pricing region.
- Re-run lint, typecheck, and all cost-engine tests after pricing catalogue changes.