# Tests and Quality Checks

## Automated test suite

The source snapshot contains six Vitest test files and 96 test cases.

| Test file | Focus | Test cases |
|---|---|---:|
| `src/lib/cost-engine.test.ts` | Current cost, annual savings, optimization allocation, long-context pricing, caching, batch, routing, validation, and double-counting safeguards | 37 |
| `src/app/api/intake/route.test.ts` | Intake request validation, rate limiting, disabled AI, missing configuration, budget handling, provider errors, and manual fallback | 16 |
| `src/lib/models.test.ts` | Provider catalogue, model lookup, verified/production filtering, and calculable models | 14 |
| `src/lib/ai-budget.test.ts` | Reservations, daily cap, settlement, overrun tracking, release, and invalid budget data | 13 |
| `src/lib/intake-schema.test.ts` | Structured intake validation, provider/task normalization, invalid fields, and unknown model handling | 12 |
| `src/lib/rate-limit.test.ts` | Missing IP, allowed requests, five-request limit, and window reset | 4 |
| **Total** | | **96** |

## Requirement coverage

- More than five cost-engine tests are present. The cost-engine suite includes a test that verifies savings components reconcile and that long-context batch and cache savings are not double-counted.
- More than two AI validation tests are present across `intake-schema.test.ts` and `route.test.ts`.
- API tests cover manual fallback when AI is disabled or invalid, rate-limit failures, budget exhaustion, missing Cloudflare configuration, and provider errors.
- Budget tests cover the daily reservation and settlement behavior, including recording an overrun when actual usage exceeds the reservation.

## Run commands

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run test:coverage
npm run build
```

`npm test` runs `vitest run`. `npm run test:coverage` runs Vitest with the V8 coverage provider. A numeric coverage percentage was not included in the evidence supplied for this documentation pack, so no percentage is claimed here.

## Recorded local verification

The developer supplied terminal output from 2026-12-27 showing:
- `npm run typecheck` completed successfully.
- `npm run lint` completed with 0 errors and 2 warnings. Both warnings were unused ESLint-disable directives in generated files under `coverage/`.
- `npm run test` passed all 96 tests across six test files.
- `npm run build` completed successfully and generated the Next.js routes.

The CI workflow at `.github/workflows/ci.yml` runs `npm ci`, `npx next typegen`, ESLint, TypeScript, and automated tests on pushes and pull requests targeting `main`. A green GitHub Actions run was not included in the supplied evidence and must be checked in GitHub.

## Manual checks still required

- Verify the production URL and test the homepage, workload calculation, AI manual fallback, report creation, and public report retrieval.
- Verify Firebase and Cloudflare environment variables are configured in the deployment environment.
- Verify the trusted proxy overwrites `x-forwarded-for`.
- Run Lighthouse on the deployed mobile page and record Performance, Accessibility, and Best Practices scores.
- Add screenshots and a demo video to the README.
