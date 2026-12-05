# Admin/operator requirements for online services

Admin features let authorized people operate the service's core promise. They are product requirements, not an automatic new app, a generic CRUD generator or a NED dashboard registration. Start with real operator decisions and actions, not a list of database tables.

## Decide applicability and minimum scope

For an online service, identify its operator/support/moderator roles and the smallest journeys required to launch and recover the customer journey. Inspect existing admin areas, CMS, provider consoles, support tools and authorization first. Reuse them when adequate; prefer a small protected area of the existing product when a custom surface is needed. Architect selects the concrete component/deployment boundary. A feature PRD states the admin delta and compatibility rather than re-specifying a second console.

For a static site, local/offline app or library without service-side operations, record why a custom admin area is not applicable. Existing Git/CMS editorial operations may suffice. An offline product must not acquire accounts, remote telemetry or a server merely to satisfy this guidance. A prototype may use explicitly manual operations; an MVP's required operator journey must be usable and serviceable, with owner and recovery path.

## Capture the operator contract

For every necessary capability record actor, user/business outcome, evidence/data needed, allowed action, authorization/tenant boundary, resulting state, audit requirement, error/recovery behavior and testable acceptance criteria. Classify it must-ship, manual/internal or parking lot.

Typical needs to consider, only when relevant:
- Find and inspect service records needed for support, fulfillment or moderation; expose the minimum personal data, with bounded search/list access.
- Resolve the core operational exceptions: failed orders/bookings/jobs, content moderation or account assistance. Define legal state transitions, ownership and concurrent/stale changes. Do not add deletion, impersonation, unrestricted exports, refunds or billing controls without a concrete requirement and authority.
- See service health and actionable failures with freshness and responsibility; distinguish a successful page response from successful background processing.
- Restrict administration to authorized roles through server-side checks, deny ordinary/anonymous users, isolate tenants and avoid shared/public admin secrets. Support access revocation and audit material changes without recording secrets or unnecessary personal payloads.
- For consequential actions specify the product-level confirmation, duplicate/retry/uncertain-success behavior, failure message and recovery/rollback boundary. Architecture defines implementation; the PRD must state the observable outcome and who may authorize it.

Include happy, denied/other-tenant, invalid transition, stale/concurrent update, unavailable dependency and interrupted/retried-action acceptance cases where relevant. Mark genuinely inapplicable cases with rationale. Keep unknown business rules as decisions; never infer a refund policy or operator permission from a schema.

## Product metrics are one admin capability

Choose the small set of metrics that answers the product's actual learning questions. Reuse established analytics/reporting and metric definitions. Do not force DAU, conversions, retention, revenue, date presets, a chart library or a particular screen layout onto every service.

For each included measure define identity/account/anonymous limitations, qualifying activity, counting unit and period, conversion meaning when applicable, eligible denominator, reporting timezone, test/bot/internal exclusions, coverage, late-arrival policy, freshness and responsible owner. Request counts/page views are not people; sums of daily distinct users are user-days rather than period-unique users. Zero requires verified coverage; missing/failed/unconnected data is unknown; zero denominators are N/A. Label current-day partial data.

Keep data-through, last successful collection and current source/error status distinct. Do not fabricate live baselines. Metric collection uses read-only source permissions; admin mutations require their own narrow authority and audit. Source access should be least-privilege; use aggregates and minimize personal data. If collection/sync is needed, specify bounded duplicate-safe retry, late-event handling and last-good preservation as outcomes for architect/coder, not a new scheduled process created during PRD writing.

QA should reconcile a bounded authorized source sample independently, exercise exclusions/time boundaries/missing versus zero/source failure and verify authorization in the delivered admin journey. A polished graph, a written PRD or synthetic fixtures do not prove live product correctness.

## PRD handoff

Link existing product/admin capabilities and name the smallest changes for architect, UI design, project planning and QA. Define rollout/data-compatibility constraints and outstanding product decisions without choosing unnecessary infrastructure. Keep user/provider/publication authority separate from planning. Existing product dashboards, records, schedules and NED Dashboard transport are not removed when the old dashboard skills retire.
