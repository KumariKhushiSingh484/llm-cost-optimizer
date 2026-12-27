# Architecture

## System overview

SpendLens is a Next.js App Router application. The browser collects workload assumptions and runs the deterministic cost engine. Server routes handle AI extraction and Firestore-backed public reports.

```mermaid
flowchart TD
    U[User] --> UI[Next.js workload UI]
    UI --> LS[Browser local storage]
    UI --> CE[Deterministic TypeScript cost engine]
    UI -->|Optional plain-English intake| API[POST /api/intake]
    API --> RL[Firestore rate limiter]
    API --> B[Firestore daily AI budget]
    API --> CF[Cloudflare Workers AI]
    CF --> Z[JSON extraction and Zod validation]
    Z --> UI
    UI -->|Validated result| RP[POST /api/reports]
    RP --> FS[(Firestore publicReports)]
    FS --> PUB[GET /report/id and Open Graph image]
```

## Request and data flow

1. A user opens the workload page and enters one or more workloads. The fields include provider, model, monthly requests, average input/output tokens, task type, quality requirement, repeated-prefix share, and batch-eligible share.
2. The browser persists the draft in local storage under the `meterline-workloads` key. This is device/browser-local state, not a user account or cloud-synced profile.
3. The cost engine reads the model catalogue in `src/lib/models.ts`. It validates numeric inputs and model/provider compatibility, calculates current spend, and evaluates eligible optimizations.
4. Optional plain-English intake posts a description to `/api/intake`. The route checks feature enablement, input size, a per-IP rate limit, and a Firestore-backed daily AI budget before calling Cloudflare Workers AI.
5. The AI response is parsed, normalized, and validated with Zod. Invalid or unavailable AI output returns a manual-entry fallback. The LLM does not calculate prices or savings.
6. When the user requests a share link, the browser posts the calculated report to `/api/reports`. The route validates the report and stores it in Firestore's `publicReports` collection.
7. A public report page loads the saved report and generates metadata and a dynamic Open Graph image. The report schema stores cost results and workload breakdowns, not email or company contact fields.

## Technology choices

- **Next.js 16.5.3 App Router:** combines the React UI, server route handlers, dynamic report pages, and Open Graph image generation in one application.
- **React 19 and TypeScript:** typed workload state and UI components.
- **Tailwind CSS 4:** utility-first styling without adopting a prebuilt dashboard template.
- **Firebase Admin / Firestore:** server-side persistence for public reports, daily AI budget accounting, and hashed-IP rate-limit records.
- **Zod:** validates request bodies and AI-generated structured output.
- **Cloudflare Workers AI:** optional server-side plain-English workload extraction.
- **Vitest:** unit and route tests.

## Cost engine boundaries

The cost engine is deterministic. It calculates token costs using the local model catalogue and applies optimizations in a defined order:
1. Batch pricing to the eligible request share, only when the selected model has batch rates.
2. Routing to a lower-cost smallest model for an illustrative 30% share of eligible non-batch requests; frontier, code-generation, and agentic workloads are excluded.
3. Caching to the remaining requests, using catalogue cache-read/write prices and avoiding the optimization when the estimate is not cheaper.
4. An illustrative 20% committed-capacity discount is applied once to the final optimized amount.

The 30% routing share and 20% committed-capacity discount are assumptions, not measured customer traffic or provider contract terms. Model-tier labels are catalogue heuristics and do not guarantee task quality. The three alternatives shown in the UI are ranked using standard token cost and explicitly exclude caching, batch, and other optimization effects.

## Security and bounded AI usage

- AI is disabled unless `METERLINE_AI_INTAKE_ENABLED=true`.
- The intake text is limited to 4,000 characters.
- The route requests at most 1,200 output tokens and uses a 30-second timeout.
- The rate limiter allows up to five requests per 60-second window per identified IP. It hashes the IP before storage and fails closed if the trusted proxy header is missing.
- The daily AI budget uses Firestore transactions and reserves estimated cost before the provider call. Actual provider usage is settled afterward; if usage cannot be read, the route conservatively settles the per-request reservation.
- The daily target cap is $5. Actual usage can exceed a reservation if provider-reported cost is higher; the ledger records the overrun and blocks later reservations once the daily limit is reached. This is a budget guard, not a provider-side hard spending limit.
- Firebase credentials and Cloudflare tokens must remain server-side environment secrets. The source bundle does not include them.

## Scaling to 10,000 reports per day

The current implementation is an MVP, not a load-tested 10,000-report/day system. A production scale-up plan would include:
- Run the Next.js app on a horizontally scalable Node.js host with autoscaling and request timeouts.
- Keep Firestore writes server-side and monitor document contention, index requirements, read/write costs, and quotas.
- Add retention/TTL policy for public reports and rate-limit records, plus abuse controls for public report creation.
- Add idempotency keys and request tracing to avoid duplicate report writes and improve support diagnostics.
- Add load tests for report creation and retrieval, and monitor p50/p95 latency, Firestore errors, and cost per report.
- Consider a queue for email delivery and other asynchronous work if lead capture is implemented.
- Add operational alerts for AI budget usage, provider failures, and unusual report volume.

No 10,000-report/day load test is included in the submitted source snapshot. These are proposed next steps, not measured performance claims.

## Known implementation gaps

The source snapshot does not implement email capture, transactional email delivery, a low-savings notification signup, or a configured Meterline sales contact destination. Those are assignment requirements that remain open. The app also needs a verified public deployment URL, screenshots, demo video, Lighthouse evidence, and real customer interviews before the submission can be described as complete.
