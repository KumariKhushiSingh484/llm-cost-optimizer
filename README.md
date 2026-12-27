
# SpendLens — LLM Cost Optimizer

**SpendLens helps teams understand, compare, and optimize their LLM API spending before changing production workloads.**

SpendLens is a workload-level cost optimization tool designed for developers, AI engineers, and technical operators. It estimates monthly LLM API costs, compares model alternatives, identifies potential savings, and generates shareable cost reports.

- **Live application:** https://spendlens-nu-nine.vercel.app
- **Demo video:** https://youtu.be/MON-uV--HsQ
- **Repository:** https://github.com/KumariKhushiSingh484/llm-cost-optimizer

---

## Demo Video

Watch the SpendLens product walkthrough:

[![Watch SpendLens Demo](https://img.youtube.com/vi/MON-uV--HsQ/maxresdefault.jpg)](https://youtu.be/MON-uV--HsQ)

[Watch the full SpendLens Demo on YouTube](https://youtu.be/MON-uV--HsQ)

---

## Product Overview

SpendLens helps teams using Large Language Model APIs:

- Estimate monthly token and API spending.
- Compare models across supported providers.
- Understand workload-level cost breakdowns.
- Explore possible savings through caching, batching, routing, and model selection.
- Compare alternative models based on cost and quality requirements.
- Generate shareable reports.
- Send reports through email.

Cost estimates are planning guidance based on the model catalogue and stated assumptions. They are not provider quotes or guaranteed savings.

## Key Features

### 1. Multi-Provider Model Catalogue

Six provider categories:

- OpenAI
- Anthropic
- Google Gemini
- Mistral
- DeepSeek
- Hosted Open-Weight

### 2. Workload Configuration

- Add multiple workloads.
- Configure provider and model.
- Enter request volume and token usage.
- Select task type and quality requirements.
- Save workload information locally in the browser.

### 3. AI Workload Intake

Users can describe workloads in plain English.

The server-side AI intake route uses Cloudflare Workers AI and validates extracted information with Zod. Manual workload entry remains available as a fallback.

### 4. Cost Calculation and Optimization

- Deterministic TypeScript cost calculations.
- Monthly cost estimates.
- Workload-level cost breakdowns.
- Model alternatives.
- Potential savings from caching, batching, routing, and committed-capacity assumptions.

### 5. Report Sharing

- Create shareable public reports.
- Retrieve reports through their unique links.
- Send reports through the email delivery workflow.

Public report links should be treated as public information.

---

## Screenshots

### 1. SpendLens Homepage

![SpendLens Homepage](./docs/screenshots/01-homepage.png)

### 2. Workload Input Form

![SpendLens Workload Input](./docs/screenshots/02-workload-input.png)

### 3. Optimization Results

![SpendLens Results Report](./docs/screenshots/03-results-report.png)

---

## Technology Stack

| Area | Technology |
|---|---|
| Framework | Next.js 16 |
| Language | TypeScript |
| UI | React and Tailwind CSS |
| Backend | Next.js server-side routes |
| Database | Firebase Firestore |
| Authentication / Admin SDK | Firebase Admin |
| AI Intake | Cloudflare Workers AI |
| Validation | Zod |
| Testing | Vitest |
| Deployment | Vercel |
| Email Delivery | Resend |
| Version Control | Git and GitHub |
| CI | GitHub Actions |

---

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the architecture diagram, data flow, design decisions, and scaling considerations.

### Important Design Decisions

1. **Deterministic cost engine:** AI is used for workload extraction, while cost calculations are handled by TypeScript for reproducible results.
2. **Firebase Firestore:** Provides server-side persistence for public reports and related application data.
3. **Browser-local workload persistence:** Keeps the MVP simple without requiring user accounts for workload drafts.
4. **Conservative optimization assumptions:** Savings from caching, batching, routing, and committed capacity are estimates and depend on actual usage.
5. **Shareable reports:** Reports can be accessed using public links. Users should avoid sharing confidential workload information.

---

## Quick Start

### Requirements

- Node.js 24
- npm
- A Firebase project with Firestore enabled
- Cloudflare Workers AI credentials if AI intake is enabled

### Installation

Clone the repository:

```bash
git clone https://github.com/KumariKhushiSingh484/llm-cost-optimizer.git
cd llm-cost-optimizer
```

Install dependencies:

```bash
npm ci
```

Create a local environment file:

```bash
.env.local
```

Configure the required environment variables, then start the development server:

```bash
npm run dev
```

Open:

http://localhost:3000

---

## Environment Variables

Never commit API keys, service-account credentials, or `.env.local` to GitHub.

| Variable | Purpose |
|---|---|
| FIREBASE_SERVICE_ACCOUNT_JSON | Firebase Admin service-account JSON |
| METERLINE_AI_INTAKE_ENABLED | Enables or disables AI intake |
| CLOUDFLARE_ACCOUNT_ID | Cloudflare account ID |
| CLOUDFLARE_API_TOKEN | Server-side Cloudflare API token |
| CLOUDFLARE_AI_MODEL | Cloudflare Workers AI model identifier |
| RESEND_API_KEY | Resend email API key |
| RESEND_FROM_EMAIL | Verified sender email address |

Configure environment variables in Vercel's project settings for the appropriate deployment environments.

The Cloudflare AI model has a code-level default when the optional model variable is not supplied.

---

## Quality Checks

Run the following commands before submitting changes:

```bash
npm run lint
npm run typecheck
npm test
npm run test:coverage
npm run build
```

### Latest Local Verification

| Check | Result |
|---|---|
| Production build | Passed |
| TypeScript | Passed |
| Test files | 7 passed |
| Automated tests | 103 passed |
| Lighthouse Performance | 99 |
| Lighthouse Accessibility | 95 |
| Lighthouse Best Practices | 100 |
| Lighthouse SEO | 100 |

Lighthouse scores are from the recorded mobile audit and can vary between runs.

---

## Deployment

SpendLens is deployed using Vercel.

**Production URL:**

https://spendlens-nu-nine.vercel.app

### Deployment Process

1. Push verified changes to the GitHub `main` branch.
2. Allow Vercel to build and deploy the application.
3. Confirm that the Production deployment status is Ready.
4. Open the production URL.
5. Test workload configuration, cost calculation, report sharing, and email functionality.

Production secrets must be configured through Vercel environment variables, not committed to the repository.

---

## Pricing and Model Methodology

The following documentation explains the model catalogue and its assumptions:

- [PRICING_SOURCES.md](./PRICING_SOURCES.md) — Official provider pricing references.
- [MODEL_TIERS.md](./MODEL_TIERS.md) — Model tier definitions and selection methodology.
- [PROMPTS.md](./PROMPTS.md) — AI intake prompts, output schema, and experiments.

Model pricing and availability can change. Always verify current provider pricing before making production purchasing decisions.

---

## Testing Documentation

See [TESTS.md](./TESTS.md) for the automated testing strategy and test coverage.

The test suite includes cost-engine calculations, workload handling, model catalogue behavior, and validation-related scenarios.

---

## Project Documentation

| Document | Description |
|---|---|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | System architecture and data flow |
| [BUILD_LOG.md](./BUILD_LOG.md) | Development progress and daily work |
| [RETRO.md](./RETRO.md) | Project retrospective |
| [TESTS.md](./TESTS.md) | Testing strategy and results |
| [PRICING_SOURCES.md](./PRICING_SOURCES.md) | Provider pricing sources |
| [MODEL_TIERS.md](./MODEL_TIERS.md) | Model quality and cost tiers |
| [PROMPTS.md](./PROMPTS.md) | AI prompts and validation |
| [GTM.md](./GTM.md) | Go-to-market strategy |
| [UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md) | Unit economics assumptions |
| [CUSTOMER_CONVERSATIONS.md](./CUSTOMER_CONVERSATIONS.md) | Customer interview records |
| [LANDING_COPY.md](./LANDING_COPY.md) | Landing page messaging |
| [METRICS.md](./METRICS.md) | Product metrics |

Customer interview progress and other research activities are documented separately. No uncompleted interviews or unverified results are represented as completed work.

---

## Security and Limitations

- API credentials are handled through server-side environment variables.
- Firebase Admin credentials must remain private.
- Workload drafts are stored in browser-local storage.
- Public report links are accessible to anyone who has the link.
- Cost estimates depend on catalogue pricing and user-provided token assumptions.
- AI-generated workload extraction must be reviewed before relying on the resulting estimates.
- Optimization savings are estimates, not guaranteed outcomes.

---

## License

This project was developed as part of the 2026 Web Development Assignment.

Refer to the repository for project source code and documentation.
