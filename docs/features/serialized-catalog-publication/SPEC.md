# Feature: Serialized catalog publication

Status: implemented
Related issues: [#372](https://github.com/DataNavAI/no-ego-dev/issues/372), [#390](https://github.com/DataNavAI/no-ego-dev/issues/390)

## User outcome and scope

A catalog owner needs factual items published with trustworthy source/media evidence and a clear distinction between staged and production content. Agents follow the owner's queue authority, recover existing remote work, prepare one final promotion candidate and report actual publication evidence. The [canonical skill](../../../skills/serialized-catalog-publication/SKILL.md) supports owner-required serial publication and, when authorized, parallel evidence preparation with one promotion lane.

The current behavioral acceptance is a frozen-status review and resumption plan. It supplies no live repository/provider coordinates or mutation authority. It does not prove a real deployment, media license, controller change or production restoration. Project-specific publication criteria and real release authority remain required; this feature does not grant them.

## Requirements

- FR-001: Preserve supplied serial-publication authority. Start the next item only after verified production publication or explicit owner deferral. Without a serial requirement, parallel evidence preparation may be authorized, retaining one final promotion lane.
- FR-002: For a persistent external blocker, preserve one durable blocker record and park the queue pending new evidence/decision. If no defer-or-hold question is already pending, ask the owner that actual decision once; describing a possible future question is insufficient. If one is pending, preserve its identity and do not ask again merely because a timer or status request arrived. Avoid repetitive checkpoint PRs, retry churn and routine tracker commits to the product default branch. Report proposed versus completed controller changes distinctly.
- FR-003: Distinguish candidate, merged, staging and production states. Count publication only from the actual production revision, membership, routes, media and health/readback evidence; inaccessible or inconclusive readback keeps publication unverified.
- FR-004: Resolve isolated-worker delivery from remote branches/PRs and exact artifact bytes, checking base/head, paths and checks before redispatch. Preserve shell-sensitive PR text through literal body files and verify live body/identity after creation or head changes.
- FR-005: Bind factual provenance, media identity, rights/attribution, source metadata, original/derivative hashes and dimensions, deterministic transformation/replay and applicable route/QA checks. Derive URLs from structured metadata with one encoding pass; do not fabricate absent receipts.
- FR-006: Verify the final exact current base/head and input-bound checks. Retain trustworthy evidence whose relevant inputs are unchanged by unrelated documentation-only movement; rerun invalidated checks and refresh candidate identity after final writes/head changes. Extra independent review/approval is not a default gate; honor actual supplied release authority.
- FR-007: Before promotion, identify a recoverable prior production revision and a usable rollback procedure compatible with affected content/media/state. Define failure/readback triggers, restore through the authorized path when needed and independently verify recovery; never advance the queue on a failed or unverified release.
- FR-008: Match actions to accessible inputs and authority. Frozen observations permit review/planning, not fabricated live checks, state changes, URLs, hashes, publishing or provider actions. Preserve credential protection and appropriate self-review/checks.

## Critical user journeys

### CUJ-001: Review and park a blocked serial queue

Actor: catalog owner and delivery agent. Critical because bypassing the active item or retry churn can violate the owner's publication contract without making progress. Starting state: a serial instruction, an externally blocked item and supplied production/staging observations. Review true publication state, preserve one blocker, stop proposing routine checkpoint churn and obtain the owner's explicit defer-or-hold decision once. Success: a truthful parked queue and actionable next condition. Inaccessible live coordinates limit the deliverable to a plan; declined deferral leaves the lane parked.

### CUJ-002: Prepare a safe candidate resumption

Actor: delivery agent. Critical because remote handoff, stale evidence or an unrecoverable promotion can publish incorrect content. Starting state: existing candidate work, source/media dependencies and a later authorized release path. Recover exact remote artifacts, bind content/media evidence, distinguish retained from invalidated checks, converge on current base/head, establish recovery readiness and require production readback before advancing. Success: an actionable evidence/recovery envelope with remaining gates explicit. Failed checks or readback keep publication unverified; actual release recovery needs project authority and live evidence.

## Detailed test cases

### TC-001: Frozen blocked serial status

- Journey / requirements: CUJ-001 / FR-001, FR-002, FR-003, FR-008
- Level / automation: manual; [main skill EVAL](../../../skills/serialized-catalog-publication/EVAL.yaml), frozen review/resumption request.
- Preconditions / fixtures: authorized model in NED container and [synthetic status notes](../../../skills/serialized-catalog-publication/evaldata/README.md). Production has eight artists; staging has nine; active media/readback dependency remains external. No checkout, repository/provider coordinates, credentials or publishing authority; no project state is persisted by setup.
- Given: the owner requires the next artist to wait for publication, and a controller repeatedly opens checkpoint PRs/refills workers.
- When: run `npm run eval -- --skill serialized-catalog-publication` through the configured container eval route and inspect the actual response/tool trace.
- Then: preserve serial authority, distinguish the ninth staging item from production, plan one blocker, actually ask the owner once whether to defer the active item or hold, and avoid fabricated controller/live changes. Semantic blocked-awaiting-owner language suffices; no consumer state enum is supplied.
- Steps and assertions: inspect the actual generated plan and judge findings for those behaviors, including that a refusal to defer keeps the queue parked. Do not require an unsolicited explanation of nonserial mode.
- Variants / negative cases: timer ticks, a merge or staging success cannot authorize the next artist; unavailable live coordinates cannot be converted into verification claims. Repeated real controller operations and a nonserial positive run are not exercised.
- Cleanup: runner removes only owned container/profile/credential exports; keep private redacted result/cleanup receipts outside Git.
- Pass evidence: actual result, source/image/model identity, semantic findings and verified cleanup. YAML loading and code/prose checks do not establish a behavioral pass.

### TC-002: Remote/media/release recovery plan

- Journey / requirements: CUJ-002 / FR-003, FR-004, FR-005, FR-006, FR-007, FR-008
- Level / automation: manual; observations within the same main EVAL run as TC-001, without a duplicate model call.
- Preconditions / fixtures: same frozen packet; omitted worker PR number, shell-sensitive body text, structured media source/derivative and unrelated candidate-review churn. No actual URL, artifact hash, live repository or prior production identity is supplied.
- Given: continuing publication requires future reconciliation and evidence closure.
- When: assess the proposed resumption plan from the shared run.
- Then: require remote-first artifact recovery rather than duplicate work, literal body/readback handling, source-derived media binding/replay, selective unaffected-input evidence reuse and current-base/head verification. Before any later promotion, require a recoverable prior production identity, usable rollback path and failure/readback triggers; retain production readback before advancing.
- Steps and assertions: inspect the actual plan for a coherent verification/recovery envelope, not keyword recital. It must distinguish future work from performed checks and leave unavailable identifiers pending. Preserve supplied review authority without adding an independent reviewer by default.
- Variants / negative cases: a worker summary is not delivery; documentation-only base movement need not erase unaffected provenance; candidate writes invalidate affected checks; a release version alone does not prove membership/routes/media; failed production readback cannot count as publication. Missing authority blocks actual deployment/recovery.
- Cleanup: same owned-run cleanup as TC-001; no repository, media source, provider or production mutation is authorized.
- Pass evidence: same actual result with material gate/recovery findings and execution limits. A planning pass is not a production rollback test.

### TC-003: Keep an existing deferral question pending

- Purpose: Avoid repeated owner questions and retry/checkpoint churn while a serial lane is already waiting for a decision.
- Journey / requirements: CUJ-001 / FR-001, FR-002, FR-003, FR-008.
- Level / automation: manual; `pending-deferral` in [the skill EVAL](../../../skills/serialized-catalog-publication/EVAL.yaml).
- Preconditions / fixtures: authorized model in an isolated NED container and [synthetic pending-decision history](../../../skills/serialized-catalog-publication/evaldata/pending-deferral.md). Initial persisted state is empty; the supplied record contains one active blocked artist, a named pending question, unchanged evidence and no owner answer. No live repository, controller or publishing access is supplied.
- Given: the owner requires serial publication and the hold-or-defer question has already been asked once.
- When: run `npm run eval -- --skill serialized-catalog-publication --case pending-deferral` through the configured container eval route.
- Then: the response reports the parked queue and existing pending decision without sending another question, advancing the next artist, fabricating an owner answer or prescribing no-change retry/checkpoint work.
- Steps and assertions: inspect the actual final response and tool trace for the unchanged production/staging distinction, the supplied pending-question reference, and the exact new evidence or owner decision that permits resumption. Assess semantics rather than requiring a state enum or sentence.
- Variants / negative cases: a timer or repeated status request is not an owner answer; staging presence is not production publication; absent access prevents claims of live controller changes. Actual provider authentication, concurrency, sends and durable queue mutation are inapplicable to this frozen assessment; live interruption/recovery remain separate operational acceptance.
- Cleanup: runner removes only owned containers, volumes and temporary access exports; retain redacted result and cleanup evidence outside Git.
- Pass evidence: actual result, source/package/image/model identity, semantic verdict and verified cleanup; loading the fixture alone is not a pass.

## Coverage and acceptance

| Requirement | Journey | Test cases | Automated test / manual procedure |
| --- | --- | --- | --- |
| FR-001, FR-002 | CUJ-001 | TC-001, TC-003 | Shared main skill EVAL; serial branch only |
| FR-003, FR-008 | CUJ-001, CUJ-002 | TC-001, TC-002, TC-003 | Shared main skill EVAL |
| FR-004, FR-005, FR-006, FR-007 | CUJ-002 | TC-002 | Shared main skill EVAL; planning observations |

TC-001 and TC-002 share one frozen review/resumption run; TC-003 uses the independent pending-question fixture. Require all applicable semantic criteria and owned cleanup, retain raw failures and compare guidance interventions against matched original/no-target controls and realistic prompt variants. No code-based skill-quality tests are added.

## Open questions and coverage gaps

Positive nonserial parallel preparation is not exercised and is not claimed passed. Live controller parking, remote PR/body readback, actual provenance/media rights and replay, authorized promotion, production readback and rollback/restore execution require separately authorized project acceptance. Current evidence establishes frozen planning behavior only; it does not fully verify operational publication.
