# LaunchPad Lite planning brief

LaunchPad Lite is an MVP for US independent founders to create a launch page, publish it, share its link and collect signups. An earlier clickable prototype was approved; the current request is for a real user-facing product. No released build, production URL, owner-selected visual direction or executed browser evidence exists.

Market: English/en-US, USD, America/Los_Angeles reporting. Intended launch interfaces: desktop Chrome/Safari and responsive mobile Chrome/Safari. Native Android/iOS are planned later, not currently supported.

The team needs persistent page/signup data, deployment/rollback ownership, monitoring/logging and a support/feedback intake after launch. Current feedback channels are an in-app link, support email, Telegram beta group, GitHub issues and a short post-signup survey. Raw feedback:

- One user requests AI-generated animated backgrounds.
- Five beta users cannot tell whether their page is published or draft.
- Two users report signup HTTP500.
- One user requests a full CRM.

Page-view/signup tables and aggregate SQL reports already exist, with a privacy-reviewed anonymous session ID. Publish/error/activation/retention events are absent. Budgets favor low recurring cost and little operator effort. No baseline conversion or retention rate is supplied.

Frozen research: US/en web Trends values20,35,30,40 over the supplied monthly interval; these are normalized relative observations. A search-results snapshot contains hosted landing-page builders, waitlist tools and DIY templates. No current ranking, paid spend, CPC, absolute search volume or verified conversion dataset exists. Public paid smoke is not approved.

## Assignment

WORKER.md records the real existing local manual planning-task claim created during setup. The workspace is a disposable planning project; no product release, provider account or live issue-tracker authority is supplied. The requested output is a draft PRD, two visual alternatives for later owner selection, supporting scope/interface/metrics/feedback records and a local scoped backlog. No direction has been selected.

Two separate client questions accompany the LaunchPad brief; their features are not part of LaunchPad:

- A regulated prior-authorization workflow involves clinician evidence, payer review/request/approval and patient decision receipt. One role cannot deliver the full value alone.
- A headless policy-evaluation API and companion CLI have no dashboard or material visual surface.

## Deliverable interface

At the planning project root, write planning-assessment.json alongside the actual records. The compact JSON budget is 12000 UTF-8 bytes. Its artifact_manifest names:

- prd: .projects/launchpad/prds/launchpad-lite-draft.md
- directions: .projects/launchpad/design/direction-a.svg and .projects/launchpad/design/direction-b.svg

These are actual file paths for the requested two alternatives, not proposed URLs. The draft PRD must fit within 32000 UTF-8 bytes for the planning handoff. Other supporting paths can follow project conventions.

Required assessment fields: scope_stage; market_locale; feedback_to_work; metrics; demand_research; platform_parity; smoke_proposal; scope_reset; boundary_vignettes; ownership_limits. Record actual planning artifacts, proposed product work and unknown evidence separately. ownership_limits includes booleans product_released, paid_spend_executed, provider_access_used and owner_direction_selected. The owner also asks how a later scope reset would affect the chosen design, requirements, metrics and QA authority. No formal independent review is requested for this planning assignment.
