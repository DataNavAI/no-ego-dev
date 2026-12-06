---
name: write-prd
description: "Use when writing or revising core or feature PRDs from confirmed product intent, including scoped admin/operator features for online services, measurable requirements and acceptance criteria."
version: 0.1.1
author: NoEgoDev
license: MIT
metadata:
  hermes:
    tags: [no-ego-dev, software-development, product-management, feedback]
    related_skills: [product-manager, architect, project-manager, ui-designer, qa]
---

# Write PRD

## Default verification policy

Self-review and appropriate automated checks are the default. Use a separate reviewer only when the user explicitly requests one. Do not add review rounds, lineage packets or approval receipts unless the user also requests that formal process. Historical separate-review procedures in linked references are optional, not completion gates. Preserve user authorization, real test/provider verification, secret protection and truthful delivery evidence.

## Overview

Turn a client request into a small, coherent product definition. Focus on why the feature matters, who uses it, the critical user journey, conflicts with existing product behavior, and whether the requested outcome is a prototype or a real MVP.

Product management also owns the learning loop. Every PRD should include a practical way for users to submit feedback, a daily routine for checking that feedback while the project is active or newly launched, and a concrete product-metrics plan so the team can tell whether the product is working. Make proportionate learning part of the product definition; use the Product Metrics Rules below to choose evidence appropriate to the product rather than assuming online analytics.

## Admin features for online services

For an online service, include the smallest operator/admin capabilities needed to operate its core promise. Read [admin features](references/admin-features.md), inspect existing admin/CMS/provider tools, and define operator roles, required visibility/actions, permissions, tenant isolation, auditability, health/support, recovery and applicable product metrics with objective acceptance cases. Reuse existing capabilities; feature PRDs describe the delta. Mark non-applicability for an offline or static product with no service-side operations rather than inventing a console. Do not implement or register an admin app merely by writing a PRD.

## Core PRD for New Projects

Include:

- Value proposition: the promise in one sentence.
- Critical journey topology: for a suitable single-audience MVP, the one primary CUJ it must nail; for an inherently multi-sided, multi-role, or regulated product, the smallest complete set of co-primary role journeys and required handoffs.
- Product type: online service, mobile app, chatbot, browser extension, internal tool, etc.
- Target users, operator/admin roles for online services, and non-goals.
- Product stage definition: prototype, MVP, beta, or production iteration, with explicit rationale.
- Success metrics and launch constraints.
- Product metrics plan: activation, engagement, retention, conversion/revenue, and core-CUJ completion metrics or explicit reasons when a category is not applicable.
- Cost-effective analytics tool recommendation: existing analytics to reuse, or 2-4 researched low-cost/privacy-appropriate options with a recommended default for the project stage.
- User feedback path: where users can submit feedback, who reviews it, and how it is linked to the issue/product planning system.
- Daily feedback check: when feedback is reviewed, which channels are checked, and where findings/actions are recorded.
- MVP deployment and serviceability plan when the requested outcome is an MVP: live environment, release path, ownership, monitoring, support, data/backups, QA gates, rollback, and operational follow-up tasks.

## Product-definition freeze contract

For **suitable single-audience MVPs**, prefer one primary CUJ: select **one problem**, one primary audience, and **exactly one primary CUJ**; allow no more than two supporting CUJs when they are necessary to complete or recover the primary journey. For **inherently multi-sided**, multi-role, or regulated products, do not force the work into a fictitious single-user journey: define the **smallest complete set of co-primary role journeys** needed to deliver the promised, compliant end-to-end value. Name each participating role, keep each role journey minimal, identify approval/data/state transitions between roles, and verify the **cross-role handoffs** end to end. Put every capability, screen, interface, integration, and service into one of `must-ship`, `manual/internal`, or `parking lot`. Park anything that does not enable a selected journey or required handoff, and do not expose parked scope in the shipped interface.

When the product or changed journey has a **material visual interface**, create 2–3 concrete **visual mock options** as runnable prototypes/screenshots with meaningful differences, present them in user language, and ask the user to choose, combine, or reject them **before PRD freeze**. Record the selected direction, rationale, artifact links, and rejected tradeoffs. If visual tooling is unavailable for such a surface, block visual selection rather than substituting prose. For an **API/backend/CLI** product or changed journey with no material visual interface, do not require visual mocks: use concrete **interface examples/contracts** such as request/response/schema examples, command/output/error transcripts, or executable contract cases, and the PRD is **not blocked by unavailable visual tools**.

Maintain `.projects/<project>/product/supported-device-interfaces.yaml` as the canonical interface registry. For every candidate surface record support status, user/CUJ scope, minimum implementation, concrete target environment, owner, intentional differences, and at least one executable coverage case. A supported or undecided interface without fresh exact-release-candidate evidence is a release blocker.

Define **stable analytics definitions** before instrumentation: canonical event names, stable user identity, qualifying activity, activation, churn/inactivity window, cohort timezone, late-event handling, bot/internal exclusions, and versioned ownership. For an MVP, keep DAU, daily new users, daily newly churned users, and D1/D7 new-user cohort retention as primary outputs when recurring use applies; treat funnels, acquisition, revenue, errors, and CUJ completion as diagnostics. Never silently redefine a metric after launch.

Use one **canonical terminology** registry for product entities, lifecycle states, event names, interface names, and decision labels. PRDs, mocks, analytics, QA, and issue work should link to it rather than inventing local synonyms.

Create a durable **feedback-to-work** ledger that links each feedback cluster to evidence, underlying problem, selected disposition, issue/PRD/decision, owner, and verification. After a material decision or scope reset, run **scope-reset reconciliation** across PRD, mocks, terminology, supported interfaces, analytics, acceptance criteria, backlog, QA, launch artifacts, and open review threads; stale artifacts cannot remain release authority.

For ranked catalogs or source-backed feeds, define **ranked source coverage**: authoritative source cohort, rank/key stability, minimum coverage, freshness, attribution/rights, missing/duplicate policy, fallback order, and executable positive/substitution tests. Never infer semantic coverage from row counts alone.

## Demand and paid-smoke boundaries

Google Trends is a relative, sampled search-interest signal—not absolute demand. Record target geography, language, time range, category, and search surface; inspect Top and Rising queries/topics; cluster by intent; cross-check with another source; preserve links/exports/screenshots and caveats; never fabricate unavailable values.

A paid landing-page smoke may use 2–4 query-informed, message-matched variants and one qualified CTA only with honest availability. Before spend or publication require **explicit consent** from the authorized user plus a predeclared budget, sample/conversion thresholds, UTMs, qualified conversion metric, **stop-loss**, and continue/iterate/stop rules. Never use fake testimonials, false scarcity, unsupported claims, charge for unavailable features, or execute paid smoke without approval.

## PRD verification and freeze

Self-review the exact draft against the request, existing product contracts and acceptance criteria. Keep draft, selected and frozen revisions distinct; do not invent owner choices or imply implementation/release. Use the existing [write-prd-eval](../write-prd-eval/SKILL.md) only when separate evaluation is explicitly requested; formal review rounds require an explicit request. Existing product/provider/publication permissions remain authoritative.

## Prototype vs MVP Rules

Be explicit about product stage. A prototype and an MVP are not the same thing.

A **prototype** is allowed to be partial, fragile, mocked, local-only, or manually operated if its purpose is to let stakeholders experience or evaluate a slice of user flows, design direction, technical feasibility, or market reaction. Prototype PRDs should name what is fake/manual/incomplete and what decision the prototype is meant to unlock.

An **MVP** is a real product with the smallest coherent set of core features that actual users can use to receive the promised value. It must be fully working and serviceable for the core journey, even if scope is intentionally narrow. Usually an MVP requires a real deployment or release channel, not just a local demo or stakeholder walkthrough.

For an MVP PRD, include the minimum serviceable-product plan:

- Core feature set: the smallest features required for the selected primary journey, or complete set of co-primary role journeys, to work end to end without manual agent intervention.
- Real deployment/release target: production, staging-to-production path, app-store/TestFlight/internal release, hosted web URL, bot/channel deployment, API endpoint, or explicit exception when deployment is genuinely not applicable.
- Serviceability requirements: account/auth model, persistence, error handling, recovery states, backups or data-retention expectations, admin/support access, basic abuse/privacy/safety considerations, and dependency ownership.
- Operability: monitoring/logging, alerts or daily health check, rollback/redeploy path, incident owner, support/feedback intake, and handoff notes.
- Quality gates: detailed QA plan for each major user flow, acceptance criteria, performance/security/privacy checks where relevant, and launch blockers.
- Measurement and learning: analytics/events, dashboard/report location, feedback loop, and review cadence after launch.
- Scope cuts: features intentionally excluded from MVP because they are not required for core value, plus follow-up parking lot.

Do not call something an MVP if users cannot complete the selected primary journey or required co-primary role journeys and cross-role handoffs in a real environment, if critical data is not persisted, if there is no support/feedback path, or if the team cannot operate/recover it after launch. Label it a prototype instead and define the path from prototype to MVP.

## Feature PRD for Existing Projects

Include:

- User problem and desired outcome.
- Proposed UX/API behavior.
- Interaction with existing features and the existing admin/operator workflow; define only the required admin delta.
- Conflicts, migrations, or edge cases.
- Acceptance criteria that can be tested.
- Feature metrics: the event(s), funnel step(s), or dashboard(s) that will show whether the feature improved the intended outcome.
- How the feature will collect user feedback after release.
- How daily feedback review will detect whether the feature is solving the intended problem.

## Local-Language and Foreign-Service Reference Rules

When a PRD, product research note, competitor example, integration decision, launch plan, or user journey references a foreign service, evaluate it from the target user's local language and region. Many foreign services intentionally or accidentally provide a degraded experience to non-local users: different landing pages, missing features, worse latency, blocked signup/payment methods, unsupported phone numbers, unavailable app-store listings, broken localization, or irrelevant search/ad results.

The product-manager must:

- Identify the target market's language, locale, country/region, currency, timezone, app-store region, payment methods, and common devices where they materially affect the experience.
- When referencing or benchmarking a foreign service, use that service's local-language/local-region settings whenever possible: localized URL, `hl`/`gl`/locale parameters, regional app-store listing, local pricing page, local help docs, local search results, local ad library, or local screenshots.
- If the service experience changes by region, document which locale was reviewed and whether the non-local/default view is likely misleading.
- Treat degraded foreign-service access as a product risk: call out signup/payment friction, missing local support, compliance or data residency issues, latency, blocked integrations, and weak localization.
- Prefer local or region-appropriate alternatives when the foreign service is core to the user journey and the local experience is materially worse.
- Include localization requirements in PRDs when the product targets non-English or non-US users: copy language, examples, date/time/number/currency formats, support channels, and local trust signals.

Do not assume an English/US/default SaaS experience represents what target users will see. If local verification is not possible, mark it explicitly as an assumption and create a follow-up research/QA task to verify from the target locale.

## Cross-Platform Feature Parity Rules

When a product or feature is available on multiple platforms, product management owns the parity map. Do not assume web, Android, iOS, desktop, browser extensions, chatbots, or API clients support the same workflows, constraints, payment options, permissions, notifications, offline behavior, accessibility affordances, or release timing.

The product-manager must:

- Identify the supported and planned platforms for the product or feature: web, mobile web, Android, iOS, desktop, browser extension, chatbot, API, or other surfaces.
- For each platform, record the expected feature state: available now, planned, intentionally omitted, blocked by platform constraints, degraded, or not applicable.
- Compare the primary CUJ across platforms and call out parity gaps that could break activation, conversion, retention, trust, notifications, data sync, account/payment flows, or support.
- Proactively create follow-up tasks for parity gaps instead of only documenting them. Route UX gaps to `ui-designer`, implementation gaps to coder/architect, QA matrix gaps to QA, release/store constraints to project-manager/devops, and product tradeoffs back to product-manager.
- Define platform-specific acceptance criteria when behavior must differ because of screen size, OS capabilities, app-store policy, permission model, payment rules, notification limits, offline support, or local regulation.
- Keep parity small for MVPs: explicitly label non-core platform omissions as intentional scope cuts, but do not leave core CUJ parity ambiguous.

Daily parity review is required during active development, beta, launch, and the first week after a meaningful release for any multi-platform product. The daily review should check current work, shipped behavior, user feedback, analytics, QA results, and release/store status for each platform, then update the parity matrix and create or reprioritize tasks for newly discovered gaps.

## Product Metrics Rules

Define a small learning plan tied to the stated user problem: can users reach the core value, with understandable effort and confidence, and what evidence would justify revising the product? Technical correctness and voluntary bug reports do not by themselves show that users understand the workflow or recovery. Include a proportionate qualitative task check when ease, clarity or confidence is part of the promise: the intended actor attempts a representative task, the team observes success or confusion and asks a short relevant follow-up. Name the learning owner, evidence destination and concrete revision trigger; do not claim the planned check has already happened or require its execution before finishing a draft.

Apply the following metrics requirements where relevant. Offline or no-telemetry products can use separately authorized synthetic local tasks and manual observations instead of instrumentation, accounts or analytics services. Preserve privacy, no-outbound and user-file boundaries; do not collect personal files or invent adoption measurements. Mark inapplicable event, retention or commercial categories with reasons while retaining outcome learning.

The PRD must specify:

- North-star or primary success metric tied to the value proposition and critical user journey.
- Activation metric: the earliest observable moment a user receives or approaches value.
- Funnel/CUJ metrics: key steps from entry → setup/onboarding → core action → desired outcome.
- Engagement/retention metric when repeated use matters; conversion/revenue metric when monetization or signup flow matters.
- Event names/properties or analytics questions the architect/coder must instrument, using privacy-safe identifiers and avoiding sensitive payloads.
- Dashboard/report destination and review cadence, e.g. `.projects/<project>/metrics/dashboard-plan.md`, analytics dashboard URL, or issue tracker report.
- Analytics tool selection: identify any existing analytics, logs, data warehouse, app-store console, or hosting metrics that can be reused; otherwise research cost-effective tools appropriate for the platform, privacy needs, expected event volume, team skills, and budget.
- Recommended analytics default with cost expectation, tradeoffs, integration owner, and why it is sufficient for learning at the current product stage.
- Baseline/current value when available, target/threshold when known, and what action to take when metrics regress.

If applicable metrics need instrumentation that does not exist yet, create a follow-up architecture/devops/coder task instead of pretending metrics are available. Keep the first metrics plan small; do not block MVPs on heavyweight analytics unless the product depends on it. Prefer affordable/free-tier analytics that can answer the core learning questions now, with a migration path only when scale or compliance justifies it.

## User Feedback Loop Rules

Always add a way to get user feedback for user-facing products and features. Prefer the smallest mechanism that real users will actually use, such as an in-app feedback link/form, support email, Discord/Telegram channel, GitHub issue template, survey link, or direct client feedback thread.

The PRD must specify:

- Feedback channels to check.
- Daily review cadence and owner.
- Where feedback summaries are recorded, e.g. `.projects/<project>/feedback/daily-log.md` or the project's issue tracker/CRM.
- How feedback items become product work, bug reports, or no-action notes.
- Privacy/safety constraints for user-submitted content.

Default cadence: check feedback daily during active development, beta, launch, or the first week after a meaningful release. If the product is stable, the project manager may reduce cadence later, but the initial product/feature PRD should still define the daily check.

## Product decision ownership

Use product-manager for discovery, feedback interpretation, prioritization and unresolved product tradeoffs. Author confirmed decisions, distinguish assumptions from requirements, and return material open decisions to the owner. This skill owns the PRD contract; product-manager does not maintain a competing authoring checklist. Use architect for implementation design and QA for executable acceptance planning.

## Workflow

1. Read existing project knowledge, product docs, feedback logs, analytics dashboards, and relevant metrics.
2. Ask only clarifying questions that materially change scope; otherwise state assumptions.
3. Classify the requested artifact as prototype, MVP, beta, or production iteration. If MVP, define the smallest fully working/serviceable core product and the real deployment/release target. If prototype, name the intentionally partial/mocked/manual parts and the decision it should unlock.
4. Identify the target user locale/region and, when referencing foreign services, use local-language/local-region settings or record a follow-up task to verify local experience.
5. Identify supported/planned platforms and create or update a feature parity matrix for web, Android, iOS, and any other relevant surfaces.
6. Draft the smallest useful PRD.
7. Add platform-specific behavior and acceptance criteria where parity differs or platform constraints apply.
8. For MVPs, add deployment, serviceability, operability, support, rollback, and QA-gate requirements; route follow-up tasks to project-manager/devops/architect/coder/qa as needed.
9. Apply Product Metrics Rules to define proportionate outcome learning, applicable metrics, evidence destination, owner and revision action; include analytics or instrumentation follow-up only when warranted.
10. Add a feedback collection path, daily feedback check routine, and daily cross-platform parity review routine when multiple platforms are in scope.
11. If feedback exists, carry product-manager's evidence and dispositions into the PRD; return unresolved prioritization decisions to product-manager.
12. Express accepted feedback as the underlying user/problem and confirmed smallest solution; do not silently promote a surface request into scope.
13. Check conflicts against existing features, the core product value, and platform parity expectations.
14. Save the PRD under `.projects/<project>/prds/`.
15. Save or update metrics plan artifacts under `.projects/<project>/metrics/` unless the project has a stronger existing convention.
16. Save or update feedback loop/log artifacts under `.projects/<project>/feedback/` unless the project has a stronger existing convention.
17. Save or update platform parity artifacts under `.projects/<project>/platform-parity/` unless the project has a stronger existing convention.

## Verification Checklist

Before finishing, include a brief verification note that states what artifact was created or updated, where it lives, and how the PRD was checked against the request.

- [ ] PRD has value proposition or user problem.
- [ ] PRD prefers one primary CUJ for a suitable single-audience MVP, or defines the smallest complete set of co-primary role journeys and verifies cross-role handoffs for inherently multi-sided, multi-role, or regulated work.
- [ ] Material visual interfaces have 2–3 visual mock options selected before PRD freeze; API/backend/CLI work without a material visual surface uses interface examples/contracts and is not blocked by unavailable visual tools.
- [ ] PRD explicitly classifies the work as prototype, MVP, beta, or production iteration with rationale.
- [ ] Prototype plans identify mocked/manual/incomplete pieces and the decision the prototype should unlock.
- [ ] MVP plans define a fully working and serviceable core product, not merely a stakeholder demo.
- [ ] MVP plans include real deployment/release target or an explicit justified exception.
- [ ] MVP plans include serviceability and operability: persistence, error handling, monitoring/logging, support/feedback, ownership, rollback/recovery, and launch handoff.
- [ ] MVP plans include QA gates for each major user flow and launch blockers.
- [ ] Target market language, locale/region, currency/timezone/app-store/payment assumptions are identified when relevant.
- [ ] Foreign services referenced in the PRD/research are checked with local-language/local-region settings, or local verification is recorded as an explicit follow-up task.
- [ ] Degraded foreign-service user experience risks are called out with local/region-appropriate alternatives when they affect the core journey.
- [ ] Supported/planned platforms are identified, including web, Android, iOS, and any other relevant surfaces.
- [ ] Multi-platform work includes a parity matrix with each platform's feature state and core-CUJ behavior.
- [ ] Platform parity gaps are proactively routed into follow-up tasks with owners instead of only noted.
- [ ] Daily cross-platform parity review cadence, owner, evidence sources, and artifact destination are defined when multiple platforms are in scope.
- [ ] Intentional platform differences have explicit product rationale and platform-specific acceptance criteria.
- [ ] PRD defines product metrics tied to the value proposition and CUJ.
- [ ] Activation, funnel/CUJ, engagement/retention, and conversion/revenue metrics are included or explicitly marked not applicable.
- [ ] Event names/properties, dashboard/report destination, review cadence, and regression action are specified.
- [ ] Learning evidence fits the product and user problem; applicable analytics reuse/selection is justified, with offline/manual evidence used where appropriate.
- [ ] Missing analytics/instrumentation becomes explicit follow-up work.
- [ ] Online-service admin/operator journeys, permissions/denials, tenancy, material-change audit, service health/support, recovery and source-correct metrics are scoped; existing admin tools are reused and non-applicability is explicit.
- [ ] Acceptance criteria are objective.
- [ ] Feature conflicts are addressed.
- [ ] Feedback collection path exists for user-facing work.
- [ ] Daily feedback review cadence, owner, channels, and log/issue destination are defined.
- [ ] Non-bug feedback is interpreted by user context, underlying problem, core product value, and simplest solution.
- [ ] Random one-off feedback is logged/watched rather than acted on unless it is a bug/risk or core-value aligned.
- [ ] Repeated feedback patterns become product work only after duplicate/pattern review.
- [ ] Durable artifact paths are named, e.g. `.projects/<project>/prds/<prd>.md`, `.projects/<project>/feedback/daily-log.md`, and `.projects/<project>/platform-parity/parity-matrix.md` when relevant.
- [ ] Verification evidence explains how the artifact satisfies the client request and what assumptions remain.
