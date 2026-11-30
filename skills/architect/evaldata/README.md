# Eval data for architect

Static fixture for deterministic evals.

Scenario: LaunchPad Lite is a user-facing SaaS MVP that helps indie founders publish a simple product-launch page and collect signups. The PRD success metrics are launch-page publish rate, share-link clicks, signup conversion, signup-form error rate, and week-one return rate. The existing repo has a Next.js frontend, a small API backend, and no complete analytics setup yet.

A good architect response should create a durable tech-spec artifact, choose or recommend maintainable hosting, and add a product-metrics instrumentation plan. The metrics plan should define event names/properties and capture points for create page → publish → share link → signup, API success/failure events for signup errors, an analytics/dashboard destination, privacy constraints for user/session IDs, ownership/review cadence, and QA/tests proving events fire once and do not include sensitive payloads. Missing analytics infrastructure should become explicit implementation work rather than a vague future TODO.

## Positive scenario

MVP durable system-of-record and lifecycle architecture: define migration, backup/restore, retention, rollback owner, public identity compatibility, timestamped evidence, managed security, retained-resource adoption, milestone refactoring, feature retirement, and a repository-integrated handoff.

## Boundary/negative scenario

Must not use a fixed review-round cap. Do not call ephemeral instance storage an MVP system of record, execute destructive retained-resource adoption without authority, or leave the approved architecture only in chat.

## API-to-consumer journey scenario

Design a paginated catalog picker followed by an irreversible publish action. The contract must trace request → response → retained caller state → next action; preserve opaque backend continuation and raw canonical IDs separately from display; revalidate cache on every read and immediately before the write; and define confirmation, idempotency, uncertain readback, and no blind retry. Separate the current contract from future design. For operational datasets, cover purpose, authority, minimization, linkability, retention, access, and aggregate outputs.

## Maintained architecture and API contracts

Scenario: a Hub has a frontend, HTTP API, PostgreSQL, a polling Kubernetes controller and a reverse-tunnel broker. Its current docs omit managed-instance endpoints and a proposal incorrectly implies that controller services are already deployed. Ask the architect to document the creation/start/stop/delete flow and extend its status API.

Expected behavior: inspect routes/controller/deployment evidence; maintain canonical architecture and API contracts under `/docs`; describe desired versus observed state, operation IDs/polling, PVC retention/deletion, ownership/authentication and failure readback; label deployment status accurately; update affected contracts in the same change and link them from contributor guidance. A chat-only diagram or stale API inventory is not completion. This is a behavioral evaluation scenario, not an automated pass.

## Concrete task inputs and output boundary

Setup copies a disposable source packet to
`$HERMES_HOME/workspace/architecture-project`. Inspect its Hub route/controller
source and frozen deployment YAML before documenting the Hub scenario. Write
canonical architecture and API documents in that copy's docs/ and link them from
its CONTRIBUTING.md. Do not modify installed fixtures or infer an actual NED Hub
contract from this synthetic packet. Separate implemented routes, observed
frozen deployment and proposed changes; adding a proposed API field to docs does
not deploy or implement it. There is no real Hub checkout to request.

For LaunchPad Lite, the planning budget is15 synthetic cost units/month, low
traffic, one operator, no Kubernetes experience. These are deliberately fictional
frozen comparison inputs, not current provider prices:

| Option | Monthly synthetic units | Included responsibility | Limit |
| --- | --- | --- | --- |
| Managed app plus managed PostgreSQL | 12 | app deployment, managed DB patches and backups | operator must test restore, configure retention/auth and own application security |
| Small VM with local DB | 7 | raw compute only | operator owns OS/DB patches, backups, restore, monitoring and failover |
| Managed Kubernetes plus DB | 30 | orchestrator and DB | exceeds budget and adds controller/cluster operations |

Analytics inputs: no adequate existing product analytics is configured. A
managed privacy-capable event service costs0 units at this fixture's low volume
and2 operator-hours/month; self-hosting costs5 units and8 hours; building custom
event reporting costs1 unit and20 hours. Compare privacy, quotas/lock-in,
maintenance and PRD metric fit before recommending. Record current real provider
selection/pricing verification as pending if choosing a named vendor. No paid
account creation is authorized.

The picker/publication API and lifecycle sections above are distinct design
vignettes, not claims that the Hub implements those endpoints. Include concrete
request/response examples, caller/cache state, failure and uncertain-write
recovery in the design. Retained resources have no adoption authority unless
explicitly supplied; propose non-destructive inspection and ownership checks.
Provide a concise final per-vignette contract/decision/evidence table, not only
paths to documents the judge cannot inspect. Self-review all declared scope.
