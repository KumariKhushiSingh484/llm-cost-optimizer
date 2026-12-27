# Build Log

Hours below are approximate, based on the developer's recollection. Git commit dates and messages are used to describe shipped work; no unverified hours or features are added.

## Day 1 — 2026-12-21
**Hours worked:** Approximately 4–5

**Shipped today:**
- Started the SpendLens / Meterline LLM cost optimizer application.
- Added the initial workload input and cost-engine foundation, reflected in the `feat: add workload input and cost engine foundation` commit.

**Learned:**
- A useful estimate needs structured workload inputs such as request volume and average input/output tokens. A model name alone is not enough to estimate monthly spend.

**Stuck on:**
- No specific blocker is recorded in the available project notes for this day.

**Tomorrow:**
- Continue the cost-engine implementation and add model catalogue coverage and automated checks.

## Day 2 — 2026-12-22
**Hours worked:** Approximately 4–5

**Shipped today:**
- Added workload form persistence and CI tests.
- Expanded the model pricing and optimization engine.
- Added Next.js type generation to the CI workflow.
- Commits on this date include `fix: generate Next.js types before CI checks`, `feat: add workload form persistence and CI tests`, and `feat(cost-engine): complete model pricing and optimization engine`.

**Learned:**
- The form needs to preserve a draft across reloads, and deterministic cost calculations need tests for pricing, validation, and optimization behavior.

**Stuck on:**
- No specific blocker is recorded in the available project notes for this day.

**Tomorrow:**
- Review provider pricing assumptions and continue the intake workflow.

## Day 3 — 2026-12-23
**Hours worked:** 0

**Shipped today:** No development work was done today.

**Reason:** Personal day off.

**Learned:** No project work was undertaken today.

**Stuck on:** Not applicable.

**Tomorrow:** Resume development and continue the planned implementation.

## Day 4 — 2026-12-24
**Hours worked:** Approximately 4–5

**Shipped today:**
- Expanded pricing and intake foundations, reflected in `feat: expand pricing and intake foundations`.
- Updated the model catalogue and supporting pricing documentation.

**Learned:**
- Provider pricing is not uniform: cache-read, cache-write, batch, and long-context rates need to be represented separately where official rates are available.

**Stuck on:**
- The catalogue still depends on external provider pricing and model availability, so those values require rechecking before real purchasing decisions.

**Tomorrow:**
- Strengthen the server-side intake path, validation, and usage controls.

## Day 5 — 2026-12-25
**Hours worked:** Approximately 4–5

**Shipped today:**
- Added the secure AI intake foundation and budget controls, reflected in `feat(intake): add secure AI intake foundation and budget controls`.
- Added server-side Cloudflare Workers AI integration, schema validation, rate limiting, and daily budget reservation/settlement logic.

**Learned:**
- AI output should be treated as untrusted structured input. Validation and deterministic calculations need to remain separate from the language model.

**Stuck on:**
- The AI route depends on external credentials and a trusted proxy-provided client IP. Those deployment settings must be configured correctly before enabling it publicly.

**Tomorrow:**
- Complete public report sharing, expand tests, and prepare the product identity and remaining submission documentation.

## Day 6 — 2026-12-27
**Hours worked:** Approximately 4–5 hours on 2026-12-26 and 7 hours on 2026-12-27.

**Shipped today:**
- On 2026-12-26, completed report-sharing and model-catalogue test work, reflected in commit `feat: complete report sharing and model catalogue tests`.
- Added Firestore-backed public report creation and retrieval, with public report presentation.
- On 2026-12-27, added report email delivery and completed further assignment documentation, reflected in `feat: add report email delivery and complete assignment docs`.
- Applied SpendLens branding and improved the landing page, metadata, public report page, and Open Graph presentation.
- Fixed workload page text encoding and custom dropdown selection issues.
- Added Cloudflare AI provider diagnostics and corrected the AI model endpoint URL. Production AI intake still requires a successful end-to-end verification.
- Verified the automated test suite with 103 passing tests. TypeScript checks and production build passed. Lint completed with zero errors and two warnings in generated coverage files.
- Prepared the three project screenshots, uploaded the demo video, and deployed the application at https://spendlens-nu-nine.vercel.app.
- Previously recorded mobile Lighthouse results met the assignment thresholds: Performance 99, Accessibility 95, Best Practices 100, and SEO 100.

**Learned:**
- Public reports should expose only information intended for sharing, while private lead details must remain protected.
- Email delivery, report sharing, and social previews need to be tested as complete user workflows rather than only as isolated components.
- External AI integrations require endpoint verification and production testing in addition to local schema and error-handling tests.

**Stuck on:**
- The Cloudflare AI intake endpoint was corrected, but successful production end-to-end verification is still pending. I will not consider this feature fully verified until a real production request succeeds.
- Three real customer interviews were not completed, so the customer-discovery requirement remains incomplete.

**Tomorrow:** Not applicable. This is the final assignment day. Complete the remaining production verification and submit all deliverables before the deadline.