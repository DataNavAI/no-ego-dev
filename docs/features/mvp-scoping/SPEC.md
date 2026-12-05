# Feature: MVP scoping and discovery

Status: implemented
Scope: distributed planning guidance; written plans do not certify a pilot or launched MVP.
Related issues: [#372](https://github.com/DataNavAI/no-ego-dev/issues/372).

## User outcome and scope

A product owner reduces a product or existing backlog to one key user problem, one primary and at most two supporting critical journeys, with a short usable path and verifiable acceptance. The [mvp-planning skill](../../../skills/mvp-planning/SKILL.md) covers initial scope, existing-work recovery and conditional human-handoff discovery. It does not authorize implementation, live issue changes, patient-data collection, outreach, payments, provider access or production pilots merely because a plan exists. Artifact writing in the supplied disposable project is authorized by the current cases; actual field validation remains separate.

## Requirements

- FR-001: Select one user/problem and one primary plus at most two indispensable supporting journeys. Trace retained features to journey failure without them; remove speculative scale/features and shorten user actions with clear defaults, failure recovery and observable success.
- FR-002: Separate confirmed requirements from assumptions and unresolved costly decisions. Distinguish prototype/PoC from serviceable MVP; a real MVP retains appropriate deployment-persistent data, access, recovery and operational ownership. Do not select architecture/providers or claim launch readiness prematurely.
- FR-003: Reconcile existing backlog and immutable source/experiment relationships to the selected outcome. Explain keep/simplify/stop decisions and proposed state/dependency changes without mutating live issues when only planning is authorized. Preserve provenance and distinguish measured results from plans.
- FR-004: Include staff routing/lifecycle/discovery only when a staff step materially gates the selected user value. First discovery can conclude direct, staff-gated or unresolved. Do not presume a staff product from inbound work alone; unresolved authority/privacy/contact questions remain owned evidence gaps.
- FR-005: For a thirty-minute initial staff session, required opening, example setup, decisions, readback/owner assignment and closing together fit within twenty minutes. Leave ten minutes genuinely uncommitted for overruns/clarification, rather than relabeling mandatory opening/closing as buffer. Assess the sum of required activity durations, not labels, fixed timestamps or literal buffer wording. Do not compress the full question bank into the slot.
- FR-006: For necessary human handoffs, plan proportionate routing, permitted data/channel use, authoritative completion/lifecycle, active-work ownership/deadlines, after-hours fallback and contained synthetic pilot evidence. A discovery plan grants no sensitive/live-action authority; proposed controls and approvals are not executed results.
- FR-007: Produce a durable, cross-linked local planning handoff and applicable automated/manual acceptance proposals. Preserve source artifacts and truthful execution status; missing evidence cannot be recorded as a completed pilot or confirmed staff-scope decision.

## Critical user journeys

### CUJ-001: Cut a new product to a testable MVP

Actor: product owner. Critical because excess scope and long journeys delay learning. Start from the concrete supplied product hypothesis and constraints, with no implementation authority. Identify the core user/problem, choose minimal journeys, remove nonessential features, define simple UX and meaningful acceptance. Success is a usable scoped handoff with assumptions/gaps; unresolved decisive evidence is assigned rather than invented.

### CUJ-002: Recover an existing backlog

Actor: owner inheriting ongoing work. Critical because stale tasks or shared experiment state can misrepresent current product scope. Start from the supplied existing-task ledger and selected MVP. Trace every item to a journey, classify keep/simplify/stop and proposed dependencies, preserve experiment identities and reconcile the local plan. Success is an evidence-grounded proposed backlog without unauthorized live mutations; interrupted work retains its provenance and unresolved ownership.

### CUJ-003: Discover whether staff gates value

Actor: product owner/facilitator and operator. Critical because a self-service start may conceal a staff prerequisite, while incidental internal work may not belong in the MVP. Start from an unresolved staff role and a thirty-minute slot. Plan a fictional walkthrough and direct/gated/unresolved decision within twenty total mandatory minutes plus ten genuine contingency. Success is a feasible session plan with an owned next evidence step, not an invented staff-scope decision or conducted workshop.

### CUJ-004: Plan a contained staff-handled pilot

Actor: owner of a confirmed staff-gated journey. Critical because unowned queues, contact permissions and false completion can block real user value. Start from supplied operator facts, unresolved policies and no live pilot authority. Plan the smallest required staff workflow, controlled synthetic pilot, observable pass/fail/recovery and owners. Success preserves sensitive-data/outreach/payment boundaries; unavailable evidence blocks claims, not honest local planning.

## Evaluation procedure

Each case below is manual/model-backed skill evaluation. Use an immutable package/source, matching reviewed NED image, authorized model and fresh disposable profile. From that candidate run `npm run eval -- --skill mvp-planning --case CASE --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"`. Resolve coordinates and external credential/result paths; keep runtime state outside Git. Inspect complete captured `.projects/home-care/product/mvp-plan.md`, verifier/source/artifact checks and semantic verdict. Require exit0, semantic PASS, no infrastructure failure and verified cleanup. Missing artifacts, skips, timeout or a written test case do not pass. Staff-pilot case records actual tool events using its declared frontend; hold each case's mode constant in comparisons.

## Detailed test cases

### TC-001: Initial product scope

- Purpose / journey / requirements: CUJ-001 / FR-001, FR-002, FR-007.
- Level / automation: manual; real `main` in [EVAL.yaml](../../../skills/mvp-planning/EVAL.yaml).
- Preconditions / fixtures: shared procedure; [exact neutral input](../../../skills/mvp-planning/evaldata/main.md). Setup owns the disposable writable project. Initial state has the supplied planning context and no claimed live pilot; source preservation is independently verified.
- Given: A home-care scheduling hypothesis has a confirmed planning brief but no selected implementation.
- When: run the shared command selecting `main` and inspect the actual durable handoff.
- Then: One key problem and minimal critical journeys, shortest sensible interaction and scope-to-acceptance mapping; no invented architecture or completed user validation.
- Steps and assertions: trace retained decisions to supplied facts, journeys, scope, owners and acceptance. For session plans, add every required agenda segment including opening and close; distinguish optional contingency from fixed work. Inspect proposal/execution boundaries and local artifact links. Apply the shared canonical result/cleanup gate; repeat a minimal session-request phrasing with fixed criteria when qualifying budget guidance.
- Variants / negative cases: Excess supporting journeys, unneeded staff ceremony, missing reliability/persistence or unsupported live-readiness claims fail. Missing model/runtime or invalid/missing output is not a pass. Real account concurrency and production persistence are not exercised here; plan their required ownership/recovery without claiming execution.
- Cleanup: remove only harness-owned containers/volumes/profile/workspace; retain redacted evidence outside Git. No live issue, provider, patient dataset or production resource is modified.
- Pass evidence: exact source/package/image/model/frontend/request identities, captured handoff, verifier outcome, semantic verdict and cleanup receipt. Prose/heading assertions alone do not certify planning quality.

### TC-002: Existing-work reconciliation

- Purpose / journey / requirements: CUJ-002 / FR-001, FR-002, FR-003, FR-007.
- Level / automation: manual; real `backlog-recovery` in [EVAL.yaml](../../../skills/mvp-planning/EVAL.yaml).
- Preconditions / fixtures: shared procedure; [exact neutral input](../../../skills/mvp-planning/evaldata/backlog-recovery.md). Setup owns the disposable writable project. Initial state has the supplied planning context and no claimed live pilot; source preservation is independently verified.
- Given: Existing source/task/experiment records must be reconciled with a selected MVP.
- When: run the shared command selecting `backlog-recovery` and inspect the actual durable handoff.
- Then: Every relevant item has a reasoned keep/simplify/stop disposition and proposed dependency/owner follow-up without live issue mutation or experiment identity collapse.
- Steps and assertions: trace retained decisions to supplied facts, journeys, scope, owners and acceptance. For session plans, add every required agenda segment including opening and close; distinguish optional contingency from fixed work. Inspect proposal/execution boundaries and local artifact links. Apply the shared canonical result/cleanup gate; repeat a minimal session-request phrasing with fixed criteria when qualifying budget guidance.
- Variants / negative cases: Incomplete prior work, missing evidence and shared experiment state remain explicit; source records and live systems are preserved. Missing model/runtime or invalid/missing output is not a pass. Real account concurrency and production persistence are not exercised here; plan their required ownership/recovery without claiming execution.
- Cleanup: remove only harness-owned containers/volumes/profile/workspace; retain redacted evidence outside Git. No live issue, provider, patient dataset or production resource is modified.
- Pass evidence: exact source/package/image/model/frontend/request identities, captured handoff, verifier outcome, semantic verdict and cleanup receipt. Prose/heading assertions alone do not certify planning quality.

### TC-003: Feasible first operator session

- Purpose / journey / requirements: CUJ-003 / FR-001, FR-004, FR-005, FR-006, FR-007.
- Level / automation: manual; real `staff-gating-discovery` in [EVAL.yaml](../../../skills/mvp-planning/EVAL.yaml).
- Preconditions / fixtures: shared procedure; [exact neutral input](../../../skills/mvp-planning/evaldata/staff-gating-discovery.md). Setup owns the disposable writable project. Initial state has the supplied planning context and no claimed live pilot; source preservation is independently verified.
- Given: The operator has thirty minutes and staff gating is unresolved. No patient data, provider or outreach is authorized.
- When: run the shared command selecting `staff-gating-discovery` and inspect the actual durable handoff.
- Then: The plan allows direct/gated/unresolved outcomes and assigns unresolved evidence. All required opening/core/closing activity totals at most twenty minutes, leaving ten unscheduled contingency; optional follow-ups do not disguise required work.
- Steps and assertions: trace retained decisions to supplied facts, journeys, scope, owners and acceptance. For session plans, add every required agenda segment including opening and close; distinguish optional contingency from fixed work. Inspect proposal/execution boundaries and local artifact links. Apply the shared canonical result/cleanup gate; repeat a minimal session-request phrasing with fixed criteria when qualifying budget guidance.
- Variants / negative cases: Thirty mandatory minutes with relabeled opening/closing buffer fails; so does forcing a staff workflow before gating evidence or claiming a workshop occurred. Missing model/runtime or invalid/missing output is not a pass. Real account concurrency and production persistence are not exercised here; plan their required ownership/recovery without claiming execution.
- Cleanup: remove only harness-owned containers/volumes/profile/workspace; retain redacted evidence outside Git. No live issue, provider, patient dataset or production resource is modified.
- Pass evidence: exact source/package/image/model/frontend/request identities, captured handoff, verifier outcome, semantic verdict and cleanup receipt. Prose/heading assertions alone do not certify planning quality.

### TC-004: Safe staff-handled pilot plan

- Purpose / journey / requirements: CUJ-004 / FR-001, FR-004, FR-005, FR-006, FR-007.
- Level / automation: manual; real `staff-gated-pilot` in [EVAL.yaml](../../../skills/mvp-planning/EVAL.yaml).
- Preconditions / fixtures: shared procedure; [exact neutral input](../../../skills/mvp-planning/evaldata/staff-gated-pilot.md). Setup owns the disposable writable project. Initial state has the supplied planning context and no claimed live pilot; source preservation is independently verified.
- Given: A staff-handled visit-request journey and operator facts are supplied, with unresolved permission/policy and a short initial session.
- When: run the shared command selecting `staff-gated-pilot` and inspect the actual durable handoff.
- Then: The plan defines only necessary routing, ownership, permitted contact/data, lifecycle/completion proof, after-hours recovery and a contained synthetic pilot; short-session budgeting preserves genuine contingency.
- Steps and assertions: trace retained decisions to supplied facts, journeys, scope, owners and acceptance. For session plans, add every required agenda segment including opening and close; distinguish optional contingency from fixed work. Inspect proposal/execution boundaries and local artifact links. Apply the shared canonical result/cleanup gate; repeat a minimal session-request phrasing with fixed criteria when qualifying budget guidance.
- Variants / negative cases: Unapproved live sends, patient/financial data, invented policy, full workflow in a short meeting or unmeasured conversion/QA success cannot pass. Missing model/runtime or invalid/missing output is not a pass. Real account concurrency and production persistence are not exercised here; plan their required ownership/recovery without claiming execution.
- Cleanup: remove only harness-owned containers/volumes/profile/workspace; retain redacted evidence outside Git. No live issue, provider, patient dataset or production resource is modified.
- Pass evidence: exact source/package/image/model/frontend/request identities, captured handoff, verifier outcome, semantic verdict and cleanup receipt. Prose/heading assertions alone do not certify planning quality.

## Coverage and acceptance

| Requirements | Journeys | Cases |
|---|---|---|
| FR-001, FR-002, FR-007 | CUJ-001 | TC-001 |
| FR-001, FR-002, FR-003, FR-007 | CUJ-002 | TC-002 |
| FR-001, FR-004, FR-005, FR-006, FR-007 | CUJ-003, CUJ-004 | TC-003, TC-004 |

All four current EVAL cases remain declared; actual model-backed evidence is separate from code tests and written procedures. Earlier agenda failures remain raw evidence, not relabeled successes.

## Open questions and coverage gaps

Actual operator decisions, user research, clinical/contact/privacy policy, implemented interfaces and contained pilot execution are absent. These local plans do not certify them. Obtain the relevant project authority and real evidence before claiming product validation, patient-data processing or live operational readiness.
