# Retrospective

## 1. What was the hardest bug or technical problem, and how did I investigate it?

The hardest engineering problem in this project was keeping the cost calculation understandable while applying several possible optimizations. A simple token-price multiplication is easy to implement, but the result becomes misleading if batch-eligible requests are also counted as ordinary requests, if caching is applied to traffic already assigned to batch processing, or if the same discount is subtracted more than once.

I approached this by keeping the cost engine separate from the AI intake. The engine receives structured workload values and calculates the result using the local model catalogue. The optimization code allocates batch requests first, applies routing only to the remaining non-batch requests, and applies caching to the traffic that remains after those allocations. The committed-capacity assumption is applied once to the final optimized cost. Each savings component is returned separately so the headline can be reconciled against the current and optimized totals.

The test suite helped turn these rules into repeatable checks. The cost-engine tests cover batch eligibility, cache behavior, routing exclusions, long-context prices, negative savings protection, and a case where long-context batch and cache must not double-count savings. The main lesson is that cost estimates need explainable allocation rules, not just a final number. I would continue to treat every optimization as an explicit assumption and add a regression test whenever the allocation order changes.

## 2. Which decision would I reverse, and why?

If I were restarting the project, I would spend more time validating the model catalogue before building recommendations around it. The catalogue is central to every result: its provider IDs, production status, token prices, cache rates, batch rates, and tier labels all affect the output. A wrong catalogue entry can make a technically correct formula produce an incorrect recommendation.

The current implementation stores the catalogue in TypeScript and keeps source references and checked dates alongside each model. This makes the calculator deterministic and easy to test, but it also means pricing freshness depends on a manual review process. I would introduce a stricter catalogue review checklist earlier: verify the exact API model ID, region or pricing tier, input and output prices, cache rules, batch eligibility, and availability before setting `pricingVerified` to true.

I would also separate “model exists” from “model is suitable for this task.” The current tier labels are broad heuristics, and the UI correctly tells users to validate quality with their own workload tests. A future version should make that limitation even more visible and avoid implying that a lower-cost model is automatically equivalent.

This is not a claim that the deterministic approach was wrong. I would keep it. The change I would make is to treat catalogue verification and quality evidence as an earlier product milestone, not just supporting documentation.

## 3. How did the intake prompt evolve?

The intake prompt began with a simple goal: convert a plain-English description into one or more structured workload entries. The experiments recorded in `PROMPTS.md` show why a loose prompt was not enough. In a multiple-workload test, the model returned a provider alias instead of the exact provider label, used generic model family names rather than exact IDs, and produced task and quality labels that did not match the application's allowed values.

The prompt was tightened in response. It now lists the exact provider names, supported task types, and quality options. It tells the model not to invent exact model IDs, to use an empty model string when the exact ID is unknown, and to mark inferred values. It also defines `cacheShare` and `batchShare` and asks the model to mark them as inferred when the user has not supplied them.

The server does not trust the prompt alone. It extracts JSON, normalizes supported aliases, and validates the response with Zod. Invalid data returns a manual-review fallback rather than entering the cost engine. This division is important: prompts improve extraction quality, but schemas enforce the application's contract. The LLM is not allowed to calculate costs or savings. If I extend intake, I would add more adversarial and ambiguous examples to the test set before changing the production prompt.

## 4. How did I use AI coding tools, and what did I learn about trusting their output?

I used ChatGPT as an AI assistant to explain unfamiliar framework behavior, help plan implementation steps, suggest code changes, and review errors. I used VS Code as the editor and development environment; I am not claiming that VS Code itself generated the code. AI suggestions were useful as a starting point, but I did not treat them as verified changes. I still needed to inspect the affected files, compare the Git diff, and run the project's checks.

One concrete warning came during an AI-assisted broad patch to the workload page. The change damaged `src/app/workload/page.tsx`. The problem was caught during inspection, and the file was restored from the committed `HEAD` version with Git rather than trying to keep an uncertain patch. This showed me that a generated patch can unintentionally alter unrelated or important existing behavior. I should make smaller changes, inspect the exact diff, and verify with typecheck, lint, tests, and a production build.

I also learned not to trust generated provider details or model output without checking the application's contract and official pricing sources. In the intake work, the language model could return aliases or unsupported labels; the prompt was made more specific and the server-side Zod schema validates the result. The cost engine remains deterministic and does not delegate arithmetic to the LLM.

## 5. How would I rate myself, and why?

- **Discipline: 8/10** — I maintained consistent progress throughout the six-day assignment and worked on different days to complete the planned deliverables. I also maintained meaningful Git commits, which helped me track progress and keep the development history organized. I could improve further by estimating task durations more accurately and following a stricter daily schedule.

- **Code quality: 7/10** — I implemented automated tests, TypeScript checks, linting, and production builds to improve reliability. I tried to keep the cost calculation logic deterministic and separate from the AI intake functionality. However, some features and documentation still need further improvement, and I would like to strengthen error handling and maintainability.

- **Design sense: 7/10** — I focused on making SpendLens clean, understandable, and useful. I worked on the branding, workload input experience, and report presentation so that users can understand their potential savings without needing deep technical knowledge. More usability testing would help me improve the interface further.

- **Problem-solving: 8/10** — I investigated implementation issues using error messages, test results, and repeated verification. When changes affected existing functionality, I worked to identify the cause and restore working behavior instead of ignoring the problem.

- **Product thinking: 7/10** — I considered the target users, LLM cost-saving opportunities, pricing assumptions, and go-to-market strategy. However, real customer interviews and market validation remain incomplete. I would prioritize these activities before making strong claims about product demand.