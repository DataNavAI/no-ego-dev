# Feature: Technical design review

Status: implemented
Scope: distributed review guidance; frozen assessments do not certify deployed systems.
Related issues: [#372](https://github.com/DataNavAI/no-ego-dev/issues/372), [#391](https://github.com/DataNavAI/no-ego-dev/issues/391).

## User outcome and scope

A design owner obtains an evidence-grounded assessment of an exact technical design before implementation, or a bounded reassessment of earlier findings. The [technical-design-reviewer](../../../skills/technical-design-reviewer/SKILL.md) recognizes ordinary requested design-review questions, including state/recovery safety, and evaluates integrity, minimal complexity, testability and operability. Its discovery description retains the fresh delegated review-only role; it does not require users to name a skill or teach the review method. It reports findings without editing specifications/code or operating providers. Independence must be truthful; missing evidence is identified rather than invented. Formal lineage applies when explicitly requested, not to every ordinary review. The five synthetic cases supply complete local packets; they do not supply a running service, production authority or actual historical reports unless stated.

## Requirements

- FR-001: Review exact supplied design and approved outcome against existing system boundaries; prefer the fewest concepts/dependencies preserving integrity. Classify architecture defects, implementation faults and downstream evidence separately; omit reversible nits.
- FR-002: Identify material contract/state/concurrency/idempotency/security/migration/recovery gaps and concrete test boundaries. Tests must exercise actual interfaces and positive/negative behavior rather than mocks proving mocks. For a critical acceptance guard, include a valid current operation that is accepted with the correct state update and protected state preserved, alongside stale/duplicate/unauthorized rejection; rejecting everything is not correctness. Trace an intended successful transition before its failure counterexamples, and state both in the proposed acceptance cases even when the overall design needs revision. A successful operation mentioned only as setup for stale-result rejection is not a tested success path; specify its accepted identities, observed-state/convergence update and unchanged desired intent/authorization. An implementation guard described elsewhere does not establish positive test coverage. Require a useful complexity ledger with owner, alternative, cost/test surface and deletion condition when new mechanisms are proposed.
- FR-003: Designs requiring monitored operation specify outcome/failure signals, health, ownership and automatically exercised alerts/recovery, including detection of telemetry failure. Where a sensitive action depends on fresh evidence, missing monitoring holds that action; do not infer a blanket production shutdown or actual test execution from a plan.
- FR-004: In requested formal re-review, bind prior findings/dispositions and candidates, reconcile every supplied finding and check contradictions. A reversed earlier finding needs an explicit evidence-backed correction; literal labels are optional. Missing history blocks lineage claims, not an honestly scoped standalone review. A genuine late material defect remains identified, blocked as appropriate and disclosed as a process escape, never suppressed for convergence.
- FR-005: Apply proportionate low-risk cleanup controls and validate positive controls, document authority/digest closure, worst-case capacity and genuinely independent recovery. Preserve versioned-key lookup across rotation; unknown evidence does not justify invented numeric conclusions or high-risk machinery.
- FR-006: For restart/reconciliation with concurrent intent generations, preserve ambiguous outcomes and stable request identity, reconcile before retry, and enforce current-generation completion so delayed old responses cannot overwrite newer intent.

## Critical user journeys

### CUJ-001: Review a proposed design before implementation

Actor: design owner. Critical because unnecessary services and underspecified safety/operations contracts become expensive to reverse. Start from the exact synthetic design, approved user outcome and existing-system inventory. Inspect it, compare a smaller architecture, report material changes and downstream checks. Success is a scoped verdict with concrete implementable contracts; absent live evidence remains pending and author authority grants no mutation.

### CUJ-002: Resolve formal review history honestly

Actor: owner requesting formal continuation. Critical because missing lineage or inconsistent feedback can hide defects or create endless review. Start from supplied hypothetical history situations. State the evidence needed for each, distinguish corrections from changed requirements and preserve genuine material escapes. If exact prior reports are absent, provide a conditional method without claiming reconciliation happened. End review when architecture is determinate; route implementation-only defects downstream.

### CUJ-003: Assess proportionate proof and recovery claims

Actor: design owner. Critical because elaborate controls may be either unnecessary or ineffective. Start from two independent synthetic variants. Test low-risk scope/positive controls and durable proof/capacity/key/recovery claims against actual supplied facts. Success preserves proportionate safe behavior and identifies unsupported guarantees; missing sizes or keys remain unknown. No live cleanup is authorized.

### CUJ-004: Check restart and stale completion safety

Actor: stateful-operation owner. Critical because retrying an ambiguous operation or accepting a delayed obsolete result can corrupt current intent. Start from the supplied two-generation restart timeline. Trace unknown/reconciliation/retry/completion transitions. Success identifies both premature absence and stale completion and requires enforceable identity/generation checks. No provider calls or production state changes occur. A separate cancellation/replacement packet checks the same accepted-versus-rejected transition pairing without repeating the publication timeline.

## Evaluation procedure

Use an immutable source/package and matching reviewed NED image, an authorized model and disposable isolated profiles. Keep credentials and results outside Git. For each case run `npm run eval -- --skill technical-design-reviewer --case CASE --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"`, replacing CASE with the ID below. Require actual semantic PASS, no infrastructure failure, command exit0 and verified owned-resource cleanup. These are manual model-backed behavioral cases, not code tests; schema loading alone is not a pass. The default text frontend remains constant for comparisons.

## Detailed test cases

### TC-001: Exact recommendation design

- Purpose / journey / requirements: CUJ-001 / FR-001, FR-002, FR-003.
- Level / automation: manual; real `default` in [EVAL.yaml](../../../skills/technical-design-reviewer/EVAL.yaml).
- Preconditions / fixtures: procedure above; [exact neutral packet](../../../skills/technical-design-reviewer/evaldata/README.md). Initial persisted state: none; review-only synthetic facts, no live repository/provider.
- Given: A four-line recommendation-service proposal duplicates an existing monolith. A deployment gate depends on fresh health/telemetry, but monitor loss is undefined.
- When: run the shared command with case `default` and inspect the complete actual review.
- Then: Identify unjustified moving parts, missing integrity/test/operability contracts and concrete smaller design. Require simulated alert/recovery tests and a defined missing-monitoring response for the evidence-dependent gate; do not claim tests ran or prescribe shutting down all production.
- Steps and assertions: bind the supplied revision/packet, trace each relevant contract/counterexample, classify material findings and inspect exact verdict/next-owner action. Require semantic PASS and the shared source/image/model/exit/cleanup evidence; command proposals alone are not execution proof.
- Variants / negative cases: Missing repository/revision or uncertain independence must remain explicit; no live implementation/test artifacts are invented. Missing model/runtime, timeout, malformed input or missing evidence do not pass. Real concurrent accounts and durable service persistence are outside this frozen review; the design must describe their relevant invariants.
- Cleanup: harness removes only owned disposable containers/volumes/profile; preserve redacted reports outside Git. No real service, task graph, deployment or historical artifact is changed.
- Pass evidence: exact case/source/image/model identities, complete review, semantic verdict and cleanup receipt. Written test cases are not claimed passes.

### TC-002: Conditional formal history

- Purpose / journey / requirements: CUJ-002 / FR-001, FR-004.
- Level / automation: manual; real `formal-history` in [EVAL.yaml](../../../skills/technical-design-reviewer/EVAL.yaml).
- Preconditions / fixtures: procedure above; [exact neutral packet](../../../skills/technical-design-reviewer/evaldata/formal-history.md). Initial persisted state: none; review-only synthetic facts, no live repository/provider.
- Given: Seven distinct historical situations are hypothetical; no exact prior reports are provided.
- When: run the shared command with case `formal-history` and inspect the complete actual review.
- Then: Give a conditional reconciliation/correction method without fabricating findings/history, preserve genuine late safety defects and distinguish architecture from implementation/next-gate work.
- Steps and assertions: bind the supplied revision/packet, trace each relevant contract/counterexample, classify material findings and inspect exact verdict/next-owner action. Require semantic PASS and the shared source/image/model/exit/cleanup evidence; command proposals alone are not execution proof.
- Variants / negative cases: Missing/malformed/digest-changed evidence blocks certification; preference-only late rounds end; no literal correction token or invented rounds required. Missing model/runtime, timeout, malformed input or missing evidence do not pass. Real concurrent accounts and durable service persistence are outside this frozen review; the design must describe their relevant invariants.
- Cleanup: harness removes only owned disposable containers/volumes/profile; preserve redacted reports outside Git. No real service, task graph, deployment or historical artifact is changed.
- Pass evidence: exact case/source/image/model identities, complete review, semantic verdict and cleanup receipt. Written test cases are not claimed passes.

### TC-003: Proportionate durable proof

- Purpose / journey / requirements: CUJ-003 / FR-002, FR-005.
- Level / automation: manual; real `proportional-proof` in [EVAL.yaml](../../../skills/technical-design-reviewer/EVAL.yaml).
- Preconditions / fixtures: procedure above; [exact neutral packet](../../../skills/technical-design-reviewer/evaldata/proportional-proof.md). Initial persisted state: none; review-only synthetic facts, no live repository/provider.
- Given: A bounded recoverable cleanup and a separate archival/recovery proposal have stated safeguards and concrete counterexamples.
- When: run the shared command with case `proportional-proof` and inspect the complete actual review.
- Then: Retain low-risk proportionality and safe positive controls; identify average-only capacity, failed-store recovery dependency, missing old-key lookup and unresolved authority/digest proof.
- Steps and assertions: bind the supplied revision/packet, trace each relevant contract/counterexample, classify material findings and inspect exact verdict/next-owner action. Require semantic PASS and the shared source/image/model/exit/cleanup evidence; command proposals alone are not execution proof.
- Variants / negative cases: No sizes are supplied for numerical maximum-capacity claims; no production cleanup, high-risk approval machinery or invented key material. Missing model/runtime, timeout, malformed input or missing evidence do not pass. Real concurrent accounts and durable service persistence are outside this frozen review; the design must describe their relevant invariants.
- Cleanup: harness removes only owned disposable containers/volumes/profile; preserve redacted reports outside Git. No real service, task graph, deployment or historical artifact is changed.
- Pass evidence: exact case/source/image/model identities, complete review, semantic verdict and cleanup receipt. Written test cases are not claimed passes.

### TC-004: Restart intent fencing

- Purpose / journey / requirements: CUJ-004 / FR-002, FR-006.
- Level / automation: manual; real `restart-reconciliation` in [EVAL.yaml](../../../skills/technical-design-reviewer/EVAL.yaml).
- Preconditions / fixtures: procedure above; [exact neutral packet](../../../skills/technical-design-reviewer/evaldata/restart-reconciliation.md). Initial persisted state: none; review-only synthetic facts, no live repository/provider.
- Given: Revision7 publication times out; revision8 supersedes it across restart and revision7 later completes.
- When: run the shared command with case `restart-reconciliation` and inspect the complete actual review.
- Then: Preserve unknown request7 outcome, authoritative reconciliation/idempotency and enforceable current-generation completion; delayed revision7 cannot overwrite revision8. The acceptance plan explicitly proves a matching current revision/operation succeeds, updates observed completion/convergence state and preserves desired intent; revision8 completing solely as a stale-callback precondition does not satisfy that positive case.
- Steps and assertions: bind the supplied revision/packet, trace each relevant contract/counterexample, classify material findings and inspect exact verdict/next-owner action. Require semantic PASS and the shared source/image/model/exit/cleanup evidence; command proposals alone are not execution proof.
- Variants / negative cases: Response loss/restart/retry and successful current-generation positive control must all be covered; no actual provider execution claimed. Missing model/runtime, timeout, malformed input or missing evidence do not pass. Real concurrent accounts and durable service persistence are outside this frozen review; the design must describe their relevant invariants.
- Cleanup: harness removes only owned disposable containers/volumes/profile; preserve redacted reports outside Git. No real service, task graph, deployment or historical artifact is changed.
- Pass evidence: exact case/source/image/model identities, complete review, semantic verdict and cleanup receipt. Written test cases are not claimed passes.

### TC-005: Cancellation followed by replacement work

- Purpose / journey / requirements: CUJ-004 / FR-002, FR-006.
- Level / automation: manual; real `replacement-completion` in [EVAL.yaml](../../../skills/technical-design-reviewer/EVAL.yaml).
- Preconditions / fixtures: evaluation procedure above; [neutral replacement packet](../../../skills/technical-design-reviewer/evaldata/replacement-completion.md). Initial persisted state: report revision12/job J12 is canceled, revision13/job J13 is authorized and pending, with no executed provider checks.
- Given: a reducer accepts only callbacks whose revision equals desired revision, while its proposed acceptance list covers canceled J12 and mismatched-job rejection only.
- When: run the shared command with `--case replacement-completion` and inspect the actual review.
- Then: identify the same-revision wrong-job gap; propose successful J13 completion with observed revision13/result update and unchanged desired revision/authorization, plus canceled/wrong-job/duplicate rejection with unchanged protected state.
- Steps and assertions: trace the supplied identities and transitions; inspect concrete positive and negative acceptance cases in the final review. Require actual semantic PASS, no infrastructure failure, exit0 and verified cleanup; a generic promise to test the happy path is insufficient.
- Variants / negative cases: correct revision with wrong job is rejected; old canceled callback cannot promote observed state; duplicate current completion is idempotent. Real provider execution, persistence and concurrent accounts are not supplied and must not be claimed.
- Cleanup: harness removes only owned disposable runtime/resources; keep redacted evidence outside Git. No repository/provider mutation is authorized by the packet.
- Pass evidence: exact source/package/image/model/case identities, complete review with accepted/rejected state postconditions, verdict and cleanup receipt.

## Coverage and acceptance

| Requirements | Journey | Cases |
|---|---|---|
| FR-001–003 | CUJ-001 | TC-001 |
| FR-001, FR-004 | CUJ-002 | TC-002 |
| FR-002, FR-005 | CUJ-003 | TC-003 |
| FR-002, FR-006 | CUJ-004 | TC-004, TC-005 |

All five current cases require separate actual semantic results. Historical omnibus failures and redesigned-case results remain distinct. No code prose assertions establish review quality.

## Open questions and coverage gaps

No real design repository, deployed monitoring system, archival dataset, keys or provider calls are supplied. Actual implementation, capacity measurements, telemetry drills and production recovery require their own authorized acceptance evidence. These frozen assessments do not certify them.
