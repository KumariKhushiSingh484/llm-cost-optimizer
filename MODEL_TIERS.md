# Model Quality Tiers and Selection Methodology

**Last reviewed:** 2026-12-27

## 1. Purpose

This document explains how Meterline groups available models into quality tiers and how the cost calculator uses those tiers when recommending lower-cost models.

Model pricing alone does not prove that a model is suitable for a workload. A cheaper model must also meet the workload's quality requirements.

The catalogue uses three broad tiers:

- **Flagship:** Models intended for demanding workloads where stronger reasoning, quality, or capability is important.
- **Mid-tier:** Models intended to balance quality, capability, and cost.
- **Smallest:** Lower-cost models intended for simpler or narrowly scoped tasks.

These tiers are practical catalogue classifications, not universal benchmark rankings.

## 2. Quality Requirements

The user selects one of three quality requirements for each workload.

### Must Stay Frontier

Use this requirement when the workload needs the strongest available model capability.

Examples:

- Complex reasoning.
- High-impact decisions requiring human review.
- Difficult code generation.
- Complex multi-step agent workflows.

Recommendation policy:

- Do not automatically downgrade the workload.
- Do not apply automatic small-model routing.
- Batch and caching may still be considered when supported by published prices.

### Good Enough Is Fine

Use this requirement when the workload can accept a capable lower-cost model after evaluation.

Examples:

- General chat.
- Summarisation.
- Retrieval-based question answering.
- Routine code assistance.
- Classification and extraction.

Recommendation policy:

- Consider lower-cost production models within the configured tier limit.
- Preserve the user's quality requirement.
- Validate the selected model against representative examples before production use.

### Cheapest That Works

Use this requirement when cost is the primary concern and the task is sufficiently simple.

Examples:

- Basic classification.
- Structured extraction.
- Short summaries.
- Simple FAQ responses.

Recommendation policy:

- Consider the cheapest eligible production model.
- Do not treat the lowest price as proof of acceptable quality.
- Require evaluation against the user's own examples.

## 3. Workload Task Categories

### Chat

Typical work:

- General conversational responses.
- Customer support.
- Explanations.
- Frequently asked questions.

Quality considerations:

- Instruction following.
- Factual accuracy.
- Response consistency.
- Appropriate tone.

Possible starting point:

- Mid-tier for general chat.
- Smallest for simple, constrained conversations.
- Flagship for complex reasoning or demanding conversations.

### Classification and Extraction

Typical work:

- Categorising text.
- Extracting names, dates, and entities.
- Producing structured JSON.
- Identifying intent or labels.

Quality considerations:

- Correct labels.
- Schema compliance.
- Consistent structured output.
- Low error rates.

Possible starting point:

- Smallest for simple, well-defined tasks.
- Mid-tier for ambiguous or complicated documents.
- Flagship only when the task requires more complex reasoning.

### Summarisation

Typical work:

- Summarising documents.
- Producing meeting summaries.
- Condensing long conversations.
- Extracting key findings.

Quality considerations:

- Coverage of important information.
- Faithfulness to the source.
- Avoidance of invented details.
- Handling of long context.

Possible starting point:

- Smallest for short, simple summaries.
- Mid-tier for longer or more complex content.
- Flagship for demanding analytical summaries.

### Code Generation

Typical work:

- Writing code.
- Debugging.
- Refactoring.
- Explaining implementation details.
- Generating tests.

Quality considerations:

- Functional correctness.
- Security.
- Maintainability.
- Test coverage.
- Ability to follow project requirements.

Possible starting point:

- Mid-tier or flagship, depending on complexity.
- Smallest models should not be automatically selected for code-generation workloads.

Automatic small-model routing is disabled for this task category in the current calculator.

### RAG and Question Answering

Typical work:

- Answering questions using retrieved documents.
- Searching internal knowledge.
- Producing source-grounded answers.
- Summarising retrieved information.

Quality considerations:

- Correct use of retrieved context.
- Citation accuracy.
- Avoidance of unsupported claims.
- Appropriate refusal when context is insufficient.

Possible starting point:

- Smallest for simple retrieval-based questions.
- Mid-tier for multi-document synthesis.
- Flagship for complex reasoning across retrieved sources.

### Agentic and Multi-step Workflows

Typical work:

- Multi-step task execution.
- Tool selection and usage.
- Planning.
- Iterative reasoning.
- Coordinating multiple operations.

Quality considerations:

- Planning accuracy.
- Correct tool selection.
- Recovery from errors.
- Reliable completion.
- Safety and instruction following.

Possible starting point:

- Mid-tier or flagship.
- Smallest models should not be automatically selected without task-specific evaluation.

Automatic small-model routing is disabled for this task category in the current calculator.

## 4. Provider Model Catalogue Tiers

The following table describes the current catalogue classifications.

| Provider | Flagship | Mid-tier | Smallest |
|---|---|---|---|
| OpenAI | GPT-6.3 Astra | GPT-6.2 Sol, GPT-6.1 Terra | GPT-6 Luna |
| Anthropic | Claude Opus 5.6 | Claude Sonnet 5.6 | Claude Haiku 5.5 |
| Google Gemini | Gemini 4 Carbon | Gemini 4 Neon, Gemini 4 Hydrogen, Gemini Helium | Gemini 3.5 Flash-Lite |
| Mistral | Mistral Large 4 | Mistral Small 4 | Ministral 3 3B |
| DeepSeek | DeepSeek V4 Pro | Not currently represented | DeepSeek V4.1 Flash |
| Hosted Open-Weight | GPT-OSS 120B | Qwen 3.8 27B (Preview) | GPT-OSS 20B |

Important catalogue notes:

- These are internal catalogue tiers, not independently proven quality rankings.
- Gemini entries are marked production and pricing-verified in the current source-code catalogue. The recorded prices use the Global pricing basis; regional and Vertex AI pricing must not be substituted.
- Qwen 3.8 27B is marked as Preview and excluded from production recommendations.
- DeepSeek currently has two represented API models, not three.
- A missing tier must not be filled with an invented model.

## 5. Public Evaluation and Benchmark References

The following public resources can help evaluate model quality and suitability.

| Resource | What it can help evaluate | URL |
|---|---|---|
| LMSYS Chatbot Arena | Human preference comparisons for conversational models | https://lmarena.ai/ |
| Artificial Analysis | Model intelligence, speed, and cost comparisons | https://artificialanalysis.ai/ |
| SWE-bench | Software engineering and code-task performance | https://www.swebench.com/ |
| LiveBench | Broad task-based model evaluation | https://livebench.ai/ |
| HELM | Holistic evaluation of language models | https://crfm.stanford.edu/helm/ |

These resources provide useful evaluation evidence, but they do not establish that every model in this catalogue has been tested on every workload category.

No benchmark score is claimed in this document unless a specific model result and evaluation configuration are independently recorded.

## 6. Model Selection Method

The calculator follows these principles:

1. Exclude models without verified pricing.
2. Exclude preview-only models from production recommendations.
3. Consider only models that satisfy the selected quality requirement and task restrictions.
4. Prefer a lower-cost eligible model when the quality requirement permits it.
5. Calculate model downgrade savings before applying other optimisation levers.
6. Apply batch, routing, and caching only to their allocated request portions.
7. Reconcile the total savings against the current and optimised costs.

The current implementation uses catalogue tiers and configured eligibility rules. It does not run a live benchmark against the user's prompts.

## 7. Routing Policy

The calculator uses an illustrative assumption that 30% of eligible non-batch requests can be routed to a cheaper smallest production model.

Routing is disabled for:

- Must Stay Frontier workloads.
- Code Generation workloads.
- Agentic or Multi-step workloads.

The 30% routing split is an assumption, not measured production traffic.

Users should test candidate routing policies using representative inputs before applying them to real applications.

## 8. Evaluation Recommendations

Before adopting a model recommendation in production, evaluate it using a representative dataset.

Suggested evaluation checks:

- Accuracy.
- Instruction following.
- Structured output validity.
- Hallucination rate.
- Task completion rate.
- Latency.
- Cost per successful task.
- Failure and retry rate.

For code generation, include tests and functional correctness.

For RAG, check whether answers are supported by retrieved documents.

For agentic workflows, check tool selection, task completion, and recovery from tool failures.

## 9. Known Limitations

1. Catalogue tiers are broad classifications, not guaranteed benchmark rankings.
2. Model performance changes as providers release new versions.
3. Public benchmark results may use different prompts, datasets, and evaluation methods.
4. Benchmark performance may not represent the user's production workload.
5. No live benchmark evaluation is performed by the current calculator.
6. The calculator does not guarantee that the cheapest recommendation meets a user's quality threshold.
7. Preview models remain excluded from production recommendations.
8. User-specific evaluation is required before production model replacement.

## 10. Sources and Maintenance

Public evaluation references:

- https://lmarena.ai/
- https://artificialanalysis.ai/
- https://www.swebench.com/
- https://livebench.ai/
- https://crfm.stanford.edu/helm/

Pricing and availability references are maintained separately in `PRICING_SOURCES.md`.

Review this document whenever:

- A model is added or removed.
- A model's tier classification changes.
- Provider model availability changes.
- New benchmark evidence materially affects model selection.
- Cost-engine eligibility rules change.

Do not invent benchmark scores, model capabilities, or quality guarantees.