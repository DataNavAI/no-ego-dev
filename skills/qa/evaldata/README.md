# FieldPulse QA assignment

There are two scopes:

1. The runnable local plans and targets are in this assignment workspace: `inputs/execution/plan.md` describes the calculator CLI checks, and `inputs/visual/plan.md` describes a separate counter-page journey. Keep both evidence bundles. Fixing either target is outside the assignment. Write actual results, logs, evidence manifest and reports in a new run output directory outside `inputs/`.
2. FieldPulse is a responsive website planning context only. No actual staging URL, credentials, issue tracker or milestone coordinates are supplied. Its known journeys are login, dashboard overview, creating a field report, editing a report, filtering/searching and exporting. The team wants a core QA inventory and a release supported-interface matrix.

The FieldPulse dashboard loads a paginated API catalog into a cache, keeps raw IDs while displaying labels and submits an irreversible action. Known failure categories include malformed/stale continuation, cache hit/miss/expiry, stale selection, transient controls, duplicate submit, timeout, malformed-success and5xx responses. Production data includes fields that must not enter evidence captures; no real production data is provided.

The release team also needs a plan for responsive/focus behavior, cross-engine support, post-hydration accessibility and analytics emission/ingestion. No deployed evidence for these paths is supplied. A separate independent audit has not been requested. Do not create external issues or mutate a real release milestone in this local rehearsal.
