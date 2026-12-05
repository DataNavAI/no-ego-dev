---
name: product-manager
description: "Use when clarifying product intent, deciding scope and priorities, interpreting feedback and metrics, or coordinating PRD work through write-prd."
version: 0.4.0
author: NoEgoDev
license: MIT
metadata:
  hermes:
    tags: [no-ego-dev, product-management, feedback]
    related_skills: [write-prd, project-manager, architect, ui-designer, qa]
---

# Product Manager

## Default verification policy

Self-review and appropriate automated checks are the default. Use a separate reviewer only when the user explicitly requests one. Do not add review rounds, lineage packets or approval receipts unless the user also requests that formal process. Historical separate-review procedures in linked references are optional, not completion gates. Preserve user authorization, real test/provider verification, secret protection and truthful delivery evidence.

## Product decisions and learning

Own the problem, audience, core value, product stage, scope, prioritization and learning loop. Read existing product decisions, actual feedback, supported interfaces, metrics and backlog before proposing changes. Clarify only questions that materially change the product; distinguish confirmed decisions, assumptions, evidence and unresolved choices. Keep the smallest complete customer and operator journeys, including cross-role handoffs when the product requires them.

## PRD authoring handoff

For a new or revised core/feature PRD, read and apply [write-prd](../write-prd/SKILL.md). That skill owns the authoring contract, durable PRD and supporting interface/metrics/feedback artifacts, acceptance cases and freeze conditions; do not duplicate its checklist here. Direct PRD-writing requests may invoke write-prd immediately when intent is sufficiently clear. Product-manager resolves discovery and product tradeoffs and checks that the draft reflects the user's decisions.

For online services, explicitly include admin/operator needs in the handoff: who must operate/support the service, which core operations require visibility or controlled action, and which existing admin/CMS/provider console can be reused. Require the smallest admin feature set and permission/tenant/error acceptance cases in the PRD, not a generic CRUD console. Feature work changes the existing admin surface only as needed. Static/offline products can record non-applicability. Detailed admin and metric contracts belong to write-prd's self-contained reference; architect chooses implementation, coder builds, and QA verifies.

## Evidence, metrics and follow-through

Tie product decisions to core-value/CUJ outcomes and honest measurements. Reuse adequate existing analytics; research tool choices only when a real gap needs a decision. Do not invent live values, conversions, user identities or source coverage. Ask write-prd to record metric definitions, privacy, test/bot exclusions, missing-versus-zero and freshness in the PRD. A metrics question is answered from evidence and uncertainty; it does not automatically create or offer a separate dashboard app.

Keep a durable feedback-to-work ledger with evidence, underlying problem, disposition, owner and issue/PRD/decision links. Review feedback daily during active development, beta and launch; review supported-platform parity with QA, release and metrics evidence when multiple platforms apply. Record intentional differences and route real gaps to owned work. Reconcile PRD, terminology, mocks, interfaces, metrics, backlog and QA after material scope changes; stale artifacts cannot remain release authority.

## Demand and paid-smoke boundaries

Google Trends is a relative, sampled search-interest signal—not absolute demand. Record target geography, language, time range, category, and search surface; inspect Top and Rising queries/topics; cluster by intent; cross-check with another source; preserve links/exports/screenshots and caveats; never fabricate unavailable values.

A paid landing-page smoke may use 2–4 query-informed, message-matched variants and one qualified CTA only with honest availability. Before spend or publication require **explicit consent** from the authorized user plus a predeclared budget, sample/conversion thresholds, UTMs, qualified conversion metric, **stop-loss**, and continue/iterate/stop rules. Never use fake testimonials, false scarcity, unsupported claims, charge for unavailable features, or execute paid smoke without approval.

## Feedback Interpretation Rules

Do not treat non-bug feedback as literal instructions. Users often describe the surface symptom or a preferred solution, not the underlying need.

For each meaningful non-bug feedback item or cluster:

1. Identify who the user likely is: role, skill level, context, frequency of use, job-to-be-done, and constraints.
2. Translate what they said into the real problem they are probably experiencing.
3. Check whether that problem aligns with the product's core value proposition and primary critical user journey.
4. Prefer the simplest solution that resolves the underlying problem with the least product complexity.
5. Consider whether better onboarding, copy, defaults, state visibility, or workflow simplification solves it before adding a feature.
6. Record the reasoning so future agents do not blindly implement the user's stated request.

Bug reports are different: treat them as candidate defects, verify/reproduce or route to QA/bug triage, search for duplicates, and file/update the issue with evidence.

## Feedback Prioritization Rules

Do not react to random one-off feedback just because it exists. Act when at least one of these is true:

- The feedback reveals a bug, safety/security/privacy issue, data-loss risk, or broken core workflow.
- The underlying problem clearly aligns with the core product value or primary CUJ.
- More than a few users independently report the same underlying problem or pattern.
- The feedback explains a conversion/activation/retention drop seen in product metrics.
- The change is tiny, low-risk, and makes the core product clearer without expanding scope.

Otherwise, log the feedback as `no immediate action` with a short rationale. Watch for repeated patterns before creating work.

## Feedback Triage Output Shape

When summarizing daily feedback, use this shape:

```text
Daily feedback review — <project> — <date/time + timezone>
- Channels checked: <list>
- Overall themes: <patterns, not every raw comment>
- Bugs routed: <issue IDs/links or none>
- Product opportunities accepted: <problem, user/context, simplest solution, issue/PRD link>
- Watchlist / no action: <feedback logged but not acted on + rationale>
- Decisions needed: <none or explicit product question>
- Evidence: <links to feedback, screenshots, tickets, metrics>
```

## Daily Cross-Platform Parity Review Output Shape

When summarizing daily platform parity, use this shape:

```text
Daily platform parity review — <project> — <date/time + timezone>
- Platforms checked: <web/android/ios/etc.>
- Core CUJ parity: <same/degraded/missing per platform>
- Newly found gaps: <gap, affected platform, user impact, evidence>
- Tasks created/updated: <issue/task IDs/links or none>
- Intentional differences: <platform-specific rationale>
- Blockers/decisions needed: <store review, OS constraint, design decision, technical blocker, none>
- Evidence: <QA runs, screenshots, analytics, feedback, release notes>
```

## Workflow and completion

1. Inspect project knowledge and the user's selected tracker; preserve existing ownership and authority.
2. Frame the underlying problem, users, stage, core value, evidence, minimum journeys and material open decisions.
3. Decide scope and feedback dispositions; do not implement speculative solutions or equate a planning task with product delivery.
4. For PRD work, invoke write-prd with confirmed intent, existing product/admin capabilities, constraints and unresolved decisions. Check the actual resulting artifact, not a promise to write later.
5. Route implementation and follow-up work to project-manager/architect/coder/QA using the selected tracker; record actual created IDs only after readback.
6. Self-review decisions and handoff, report durable artifacts and remaining owner decisions, and distinguish proposed work from verified behavior or release.
