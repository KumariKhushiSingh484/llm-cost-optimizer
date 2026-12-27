# Landing Page Copy

## Headline

**Know what your AI workloads really cost.**

(7 words)

## Subheadline

**Compare model options and estimate practical ways to reduce LLM API spend.**

(12 words)

## Primary Call to Action

**Analyze my workloads**

## Supporting Copy

SpendLens turns your workload assumptions into a clear monthly cost estimate. Compare same-provider model alternatives, inspect possible savings from batch processing and caching, and review every important assumption before making a production change.

All results are estimates. Validate model quality with your own evaluation data and confirm current prices with the provider before changing production traffic.

## Mocked Social Proof — Illustrative Only

> **Illustrative placeholder, not a real customer testimonial:** “The workload breakdown helped our team ask better questions about token spend.”

This line is mocked copy for layout testing. It must not be presented as a real quote, customer endorsement, or measured result. Replace it only with an approved, verifiable testimonial.

## FAQs

### Is SpendLens free to use?

The current MVP does not include a paid subscription or checkout option. AI intake usage is subject to the application's server-side daily budget.

### What data is stored?

Workload drafts are stored in the user's browser local storage. When the user creates a shareable report, the cost summary and workload breakdown are stored in Firebase Firestore under `publicReports`. The current implementation does not collect email or company details. A public report link should be treated as public information.

### Are the savings guaranteed?

No. SpendLens produces estimates based on entered volumes, the local model catalogue, and explicit assumptions. Actual costs depend on real token usage, provider prices, cache behavior, batch eligibility, quality, latency, and contract terms.

### Does SpendLens test model quality?

No live benchmark or customer-specific evaluation is performed by the current calculator. Model tiers are broad catalogue classifications. Run your own evaluation dataset before routing production traffic to another model.

### Can I share a report?

Yes. The app can store a cost report in Firestore and return a public report URL. The current source does not email the report or collect lead details.