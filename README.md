

# SpendLens by Meterline

SpendLens helps teams that use LLM APIs understand their estimated monthly token spend and compare practical cost-reduction options. It is designed for developers, AI engineers, and technical operators who need a workload-level view before changing production models.

The application accepts multiple workloads, estimates current costs from its model catalogue, and calculates possible savings from model selection, batch processing, caching, routing, and an illustrative committed-capacity assumption. Results can be saved as a public report link. Estimates are planning guidance, not provider quotes or guaranteed savings.

## Current implementation status

Implemented in the submitted source:

- Six provider categories: OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Hosted Open-Weight.
- Workload input with multiple workload rows and browser-local persistence.
- Plain-English AI intake through a server-side Cloudflare Workers AI request, with Zod validation and manual-entry fallback.
- Deterministic cost calculations, workload breakdowns, savings contributions, and up to three same-provider alternative models.
- Firebase Admin / Firestore-backed public report creation and retrieval.
- Automated tests and a GitHub Actions quality workflow.

Not implemented or not evidenced in this source snapshot:

- Email capture and transactional email delivery of reports.
- A real Meterline sales/contact destination for the high-savings call to action.
- A “tell me when prices drop” signup for low-savings users.
- A completed set of three customer interviews.
- A demo video, verified live URL, and Lighthouse results.

These gaps are stated explicitly rather than represented as completed features.

## Screenshots and demo

### 1. SpendLens Homepage

![SpendLens Homepage](./docs/screenshots/01-homepage.png)

### 2. Workload Input Form

![SpendLens Workload Input](./docs/screenshots/02-workload-input.png)

### 3. Optimization Results

![SpendLens Results Report](./docs/screenshots/03-results-report.png)

**Demo video:** Add the real walkthrough URL before submission.

## Quick start

### Requirements

- Node.js 24
- npm
- A Firebase project with Firestore enabled for report storage
- Cloudflare Workers AI account credentials if AI intake is to be enabled

### Install and run

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`.

### Quality checks

```bash
npm run lint
npm run typecheck
npm test
npm run test:coverage
npm run build
```

### Environment variables

Create `.env.local` locally. Never commit this file or service-account credentials.

| Variable | Required | Purpose |
|---|---|---|
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Yes for Firestore features in deployed environments | Firebase Admin service-account JSON as a single environment value. |
| `METERLINE_AI_INTAKE_ENABLED` | Yes to enable AI intake | Set to `true` to enable the AI intake route; otherwise the route returns a manual-entry fallback. |
| `CLOUDFLARE_ACCOUNT_ID` | Yes for AI intake | Cloudflare account ID. |
| `CLOUDFLARE_API_TOKEN` | Yes for AI intake | Server-side Cloudflare API token. |
| `CLOUDFLARE_AI_MODEL` | Optional | Cloudflare Workers AI model identifier. Defaults in code to `@cf/google/gemma-4-26b-a4b-it`. |

For local development, `src/lib/firebase-admin.ts` also supports a local `meterline-service-account.json.json` file when `FIREBASE_SERVICE_ACCOUNT_JSON` is not set. Keep that file out of Git. Production should use the host's secret manager rather than a checked-in file.

### Deployment

This is a Next.js Node.js application. Deploy it to a host that supports the Next.js App Router and server-side Node.js routes. Configure the environment variables above, trusted proxy forwarding for `x-forwarded-for`, and Firebase Firestore access.

**Deployed URL:** Add the actual public URL after deployment and smoke testing. Do not substitute a local URL.

## Architecture and decisions

See [`ARCHITECTURE.md`](./ARCHITECTURE.md) for the system flow and scaling considerations.

Five important trade-offs:

1. **Deterministic cost engine:** The LLM extracts workload fields only. Cost calculations remain ordinary TypeScript so the same inputs produce reproducible results.
2. **Firebase Admin / Firestore:** Firestore provides server-side persistence for public reports, rate-limit windows, and daily AI budget reservations. This avoids adding a separate database service.
3. **Browser-local workload persistence:** Workload drafts are stored in local browser storage. This keeps the MVP simple and avoids requiring accounts, but drafts do not sync across devices.
4. **Conservative optimization assumptions:** Batch, cache, routing, and committed-capacity savings are shown with explicit assumptions. The 30% routing share and 20% committed-capacity discount are illustrative, not measured or contracted values.
5. **Public report links:** Reports are intentionally shareable and exclude contact details because the current report schema does not collect email or company information. A public link should therefore be treated as public information.

## Pricing and model methodology

- [`PRICING_SOURCES.md`](./PRICING_SOURCES.md) lists provider pricing references and calculation assumptions.
- [`MODEL_TIERS.md`](./MODEL_TIERS.md) explains the catalogue's broad quality tiers.
- [`PROMPTS.md`](./PROMPTS.md) records the intake prompt, schema, and experiments.

Prices and model availability change. Recheck official provider pages before making production purchasing decisions.

## Testing

See [`TESTS.md`](./TESTS.md). The source snapshot contains six Vitest test files and 96 test cases. The local verification recorded for this project passed typecheck, tests, and production build; ESLint had zero errors and two warnings in generated coverage files.

## Project documentation

- [`BUILD_LOG.md`](./BUILD_LOG.md)
- [`RETRO.md`](./RETRO.md)
- [`GTM.md`](./GTM.md)
- [`UNIT_ECONOMICS.md`](./UNIT_ECONOMICS.md)
- [`CUSTOMER_CONVERSATIONS.md`](./CUSTOMER_CONVERSATIONS.md)
- [`LANDING_COPY.md`](./LANDING_COPY.md)
- [`METRICS.md`](./METRICS.md)
