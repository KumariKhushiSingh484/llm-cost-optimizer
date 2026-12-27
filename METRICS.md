# Product Metrics

## North Star metric

**Weekly qualified workloads analyzed** is the proposed North Star metric. A qualified workload is one where a user supplies enough request-volume and token information to produce a cost result and reviews the assumptions. This is more useful than page views because it measures whether the product reaches its core job: helping an LLM API user understand a real workload's cost.

## Input metrics

1. **Workload completion rate:** users who submit a valid workload divided by users who start the form. This identifies friction in the input experience.
2. **Report creation rate:** users who create a public report divided by users who see a result. This measures whether the result is useful enough to save or share.
3. **Assumption review rate:** users who expand or interact with calculation assumptions, or explicitly confirm/edit inferred intake fields. This is a proxy for whether users inspect the limits of the estimate rather than accepting it blindly.

A fourth diagnostic metric should be tracked for AI intake: valid structured responses divided by AI intake attempts. Monitor fallback rate and provider errors separately so an AI failure does not disappear inside an overall completion number.

## Instrumentation plan

The current source does not include a complete product analytics integration. If instrumentation is added, emit privacy-conscious events such as `workload_started`, `workload_calculated`, `intake_requested`, `intake_fallback`, `assumptions_reviewed`, and `public_report_created`. Do not send raw workload descriptions, API keys, email addresses, or sensitive customer data to analytics. Use anonymous session identifiers and aggregate counts where possible. Define event properties in a schema and document retention before enabling collection.

## Pivot threshold

After at least 50 qualified workload analyses, review whether users create reports and request follow-up. If fewer than 20% create a report, investigate whether the result lacks clarity or trust. If fewer than 10% of users who create a report request a next step, interview users about the value of the recommendation and the missing trust signals. These are proposed decision thresholds, not historical results.

Do not use daily active users as the North Star. Early product learning depends on meaningful workloads and follow-up behavior, not repeat visits for their own sake. The thresholds should be revised once a real baseline exists.
