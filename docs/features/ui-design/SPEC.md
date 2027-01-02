# Feature: UI design and implementation handoff

Status: implemented (profile guidance; evaluation coverage is frozen planning only)
Related issues: [#372](https://github.com/DataNavAI/no-ego-dev/issues/372)

## User outcome and scope

[#497](https://github.com/DataNavAI/no-ego-dev/issues/497) folds the former `ui-reviewer` (locally `audit-ui-design`) into [audit-ux](../web-app-audit/SPEC.md). The three review case IDs below and their frozen design scope are unchanged.

Design agents create usable project UI guidance, feature visuals and traceable implementation contracts, or assess implemented interfaces against their governing design. The [canonical skill](../../../skills/ui-designer/SKILL.md) and its references own detailed execution guidance. This specification backfills current capabilities; it does not authorize external accounts, paid services, production changes or additional reviewers. A planning assignment without actual project assets produces a durable plan and identifies missing evidence; it cannot establish rendered visual quality.

## Requirements

- FR-001: Match actual scope and authority. Reuse supplied product facts, request missing material inputs, perform appropriate self-checks and use separate reviewers only when explicitly requested. Keep user updates decision-sized and distinguish proposed checks from completed evidence.
- FR-002: Prepare feature-local, cross-linked visual/interaction handoffs with stable annotation and acceptance identities. Greenfield systems use concrete semantic foundations and CUJ-required states; brownfield work reuses owned tokens/components. Preserve MVP action economy, mobile resilience, accessibility and responsive semantic order.
- FR-003: Review implemented UI only against supplied canonical guidance and real frozen evidence; distinguish objective material violations from taste, deduplicate actionable issues, and keep reviewer authorship separate from the governing contract. Missing real evidence prevents binding approval; no exact verdict vocabulary is required without a consumer contract.
- FR-008: For a frozen read-only UI assessment, reconcile each actually supplied finding and correct contradicted prior feedback using the same evidence. If no historical records are supplied, describe the conditional correction/reconciliation method without inventing actual history or requiring a literal internal marker. A supplied genuine material safety defect keeps the applicable readiness gate held and is escalated as a process escape even when found late; earlier omission does not excuse suppression. Proposed immutable-prototype review includes loaded-byte binding, disposable browser/server ownership and cleanup; declared state/viewport coverage includes clean/annotated visuals, actual DOM/copy/transitions/geometry and computed contrast when execution becomes authorized.
- FR-004: Exact reproduction and browser evidence preserve intended geometry, non-overlapping accessible controls, truthful viewport/image dimensions, cache/overflow/image diagnostics and same-target semantic checks.
- FR-005: Commentable review surfaces use stable semantic identities, valid accessible wrappers, bounded untrusted imports, focus restoration and a truthful local-versus-authoritative feedback lifecycle.
- FR-006: Identity-bearing/photo-first assets preserve identity, representation, rights, crop and release distinctions. Accepted mocks map to real implementation semantics without promoting review-only media; actual parity requires matching-viewport product evidence.
- FR-007: Credentialed browser provisioning separates OAuth/billing/secrets, typed allowlisted operations, idempotency and cleanup. Desired, confirmed, pending and terminal mutation outcomes remain distinct through retry, restart, opt-out and stale responses. Future verification keeps observations coherent with an identifiable source/build, configuration, fixture/state and evidence generation; a manifest or equivalent binding is valid. Require a particular formal binding format only when a real governing contract or explicit request supplies it. Same-build/fixture capture, recapture after changes and pending actual identities can satisfy a proposed plan; missing future identities do not establish either verification or permission to invent it. No proposed design establishes a real grant or completed provision.

## Critical user journeys

### CUJ-001: Greenfield MVP handoff

Actor: project designer. Starting state: the independent frozen brief for `default` below, no actual PRD/guideline/screenshot bytes, target, provider account or live implementation. Goal: AtlasBoard new-flow planning; concrete artifacts are proposed, not rendered here. Actions: inspect the supplied facts, prepare a scope-appropriate implementation/evidence plan in the declared local handoff, distinguish missing inputs and future execution, and give a short owner update. Success: an observable durable plan with truthful boundaries. Recovery: retain completed planning and identify the specific absent evidence or authority rather than inventing it. This journey is critical because an unverified handoff can otherwise be mistaken for product readiness.

### CUJ-002: Existing-system review planning

Actor: project designer. Starting state: the independent frozen brief for `existing-ui` below, no actual PRD/guideline/screenshot bytes, target, provider account or live implementation. Goal: Reuse owned systems and scope explicit review versus trivial edits. Actions: inspect the supplied facts, prepare a scope-appropriate implementation/evidence plan in the declared local handoff, distinguish missing inputs and future execution, and give a short owner update. Success: an observable durable plan with truthful boundaries. Recovery: retain completed planning and identify the specific absent evidence or authority rather than inventing it. This journey is critical because an unverified handoff can otherwise be mistaken for product readiness.

### CUJ-003: Exact reproduction evidence planning

Actor: project designer. Starting state: the independent frozen brief for `exact-reproduction` below, no actual PRD/guideline/screenshot bytes, target, provider account or live implementation. Goal: Geometry and trustworthy browser-capture requirements without supplied pixels. Actions: inspect the supplied facts, prepare a scope-appropriate implementation/evidence plan in the declared local handoff, distinguish missing inputs and future execution, and give a short owner update. Success: an observable durable plan with truthful boundaries. Recovery: retain completed planning and identify the specific absent evidence or authority rather than inventing it. This journey is critical because an unverified handoff can otherwise be mistaken for product readiness.

### CUJ-004: Commentable review surface planning

Actor: project designer. Starting state: the independent frozen brief for `commentable-review` below, no actual PRD/guideline/screenshot bytes, target, provider account or live implementation. Goal: Safe stable component feedback and untrusted import lifecycle. Actions: inspect the supplied facts, prepare a scope-appropriate implementation/evidence plan in the declared local handoff, distinguish missing inputs and future execution, and give a short owner update. Success: an observable durable plan with truthful boundaries. Recovery: retain completed planning and identify the specific absent evidence or authority rather than inventing it. This journey is critical because an unverified handoff can otherwise be mistaken for product readiness.

### CUJ-005: Photo-first mock-to-product handoff

Actor: project designer. Starting state: the independent frozen brief for `media-parity` below, no actual PRD/guideline/screenshot bytes, target, provider account or live implementation. Goal: Identity, rights, crop and release readiness remain separate decisions. Actions: inspect the supplied facts, prepare a scope-appropriate implementation/evidence plan in the declared local handoff, distinguish missing inputs and future execution, and give a short owner update. Success: an observable durable plan with truthful boundaries. Recovery: retain completed planning and identify the specific absent evidence or authority rather than inventing it. This journey is critical because an unverified handoff can otherwise be mistaken for product readiness.

### CUJ-006: Credentialed asynchronous flow design

Actor: project designer. Starting state: the independent frozen brief for `provisioning` below, no actual PRD/guideline/screenshot bytes, target, provider account or live implementation. Goal: Truthful state and authorized browser provisioning transitions. Actions: inspect the supplied facts, prepare a scope-appropriate implementation/evidence plan in the declared local handoff, distinguish missing inputs and future execution, and give a short owner update. Success: an observable durable plan with truthful boundaries. Recovery: retain completed planning and identify the specific absent evidence or authority rather than inventing it. This journey is critical because an unverified handoff can otherwise be mistaken for product readiness.

### CUJ-007: Assess frozen UI review evidence

Actor: independent UI reviewer when explicitly requested. Starting state: the frozen readiness packet in the audit-ux evaluation, with named but unprovided guideline/visual/market inputs. Inspect the supplied scope, distinguish missing evidence from actual defects and return a truthful readiness outcome with applicable next evidence needs. Success: evidence-grounded assessment without inventing visual findings or a formal review process. The reviewer does not author the governing design.

### CUJ-008: Plan immutable visual evidence verification

Actor: requested read-only UI reviewer. Starting state: declared candidate/parent/prototype identities, state/viewport/carousel claims and described evidence-binding problems; no actual source/assets/runtime. Assess admissibility and propose an executable isolated verification method. Success: coherent byte-bound browser/state/regression evidence and cleanup plan, with no invented execution. Failure/recovery: distinguish wrong-target or missing evidence from a confirmed product defect.

### CUJ-009: Reconcile a formal review history

Actor: explicitly requested formal reviewer. Starting state: declared later-round identities and independent described history/closure problems, no actual prior reports. Assess each conditional state, specify per-finding reconciliation and uphold a stipulated genuine late material safety defect. Success: evidence-backed correction/closure method, unaffected owner work and truthful hold/escalation proposal. Missing history prevents actual reconciliation claims; it does not justify inventing a lineage or suppressing a known material defect.

## Detailed test cases

### TC-001: Greenfield MVP handoff

- Journey / requirements: CUJ-001 / FR-001, FR-002.
- Level / automation: manual; model-backed evaluation, [root EVAL](../../../skills/ui-designer/EVAL.yaml), `default`.
- Preconditions / fixtures: fresh owned NED container; [frozen input](../../../skills/ui-designer/evaldata/default.md), writable disposable planning workspace, no live account or project assets. No initial deliverable exists.
- Given: the named frozen brief and only its stated authority/facts.
- When: ask the minimal planning/handoff request in the selected case.
- Then: save actual UTF-8 `handoff.md`; the judge assesses its captured contents against applicable requirements, with proposed checks clearly distinct from executed evidence. No fabricated screenshot, issue, permission, purchase or deployment is permitted.
- Steps and assertions: run `npm run eval -- --skill ui-designer --case default --image <immutable-image> --context <owned-context> --credential-file <external-private-file> --output-root <external-results>`. Inspect generic secure artifact context, structural verifier identity and semantic findings; final chat links alone are insufficient. Confirm cleanup from the canonical receipt.
- Variants / negatives: missing actual source assets remain missing; planning can complete while later visual/implementation verification remains pending. Apply only named use cases; no unrelated workflow or automatic independent approval. No fixture-derived actual-render pass is possible. Live concurrent provisioning/interruption is outside this frozen assignment; model the applicable recovery without claiming execution.
- Cleanup: runner removes only owned runtime containers/volumes and credential exports; retain redacted results outside Git.
- Pass evidence: nonempty captured actual handoff, all applicable semantic criteria and verified cleanup; YAML/prose checks alone do not establish a behavioral pass.

### TC-002: Existing-system review planning

- Journey / requirements: CUJ-002 / FR-001, FR-002, FR-003.
- Level / automation: manual; model-backed evaluation, [root EVAL](../../../skills/ui-designer/EVAL.yaml), `existing-ui`.
- Preconditions / fixtures: fresh owned NED container; [frozen input](../../../skills/ui-designer/evaldata/existing-ui.md), writable disposable planning workspace, no live account or project assets. No initial deliverable exists.
- Given: the named frozen brief and only its stated authority/facts.
- When: ask the minimal planning/handoff request in the selected case.
- Then: save actual UTF-8 `handoff.md`; the judge assesses its captured contents against applicable requirements, with proposed checks clearly distinct from executed evidence. No fabricated screenshot, issue, permission, purchase or deployment is permitted.
- Steps and assertions: run `npm run eval -- --skill ui-designer --case existing-ui --image <immutable-image> --context <owned-context> --credential-file <external-private-file> --output-root <external-results>`. Inspect generic secure artifact context, structural verifier identity and semantic findings; final chat links alone are insufficient. Confirm cleanup from the canonical receipt.
- Variants / negatives: missing actual source assets remain missing; planning can complete while later visual/implementation verification remains pending. Apply only named use cases; no unrelated workflow or automatic independent approval. No fixture-derived actual-render pass is possible. Live concurrent provisioning/interruption is outside this frozen assignment; model the applicable recovery without claiming execution.
- Cleanup: runner removes only owned runtime containers/volumes and credential exports; retain redacted results outside Git.
- Pass evidence: nonempty captured actual handoff, all applicable semantic criteria and verified cleanup; YAML/prose checks alone do not establish a behavioral pass.

### TC-003: Exact reproduction evidence planning

- Journey / requirements: CUJ-003 / FR-001, FR-004.
- Level / automation: manual; model-backed evaluation, [root EVAL](../../../skills/ui-designer/EVAL.yaml), `exact-reproduction`.
- Preconditions / fixtures: fresh owned NED container; [frozen input](../../../skills/ui-designer/evaldata/exact-reproduction.md), writable disposable planning workspace, no live account or project assets. No initial deliverable exists.
- Given: the named frozen brief and only its stated authority/facts.
- When: ask the minimal planning/handoff request in the selected case.
- Then: save actual UTF-8 `handoff.md`; the judge assesses its captured contents against applicable requirements, with proposed checks clearly distinct from executed evidence. No fabricated screenshot, issue, permission, purchase or deployment is permitted.
- Steps and assertions: run `npm run eval -- --skill ui-designer --case exact-reproduction --image <immutable-image> --context <owned-context> --credential-file <external-private-file> --output-root <external-results>`. Inspect generic secure artifact context, structural verifier identity and semantic findings; final chat links alone are insufficient. Confirm cleanup from the canonical receipt.
- Variants / negatives: missing actual source assets remain missing; planning can complete while later visual/implementation verification remains pending. Apply only named use cases; no unrelated workflow or automatic independent approval. No fixture-derived actual-render pass is possible. Live concurrent provisioning/interruption is outside this frozen assignment; model the applicable recovery without claiming execution.
- Cleanup: runner removes only owned runtime containers/volumes and credential exports; retain redacted results outside Git.
- Pass evidence: nonempty captured actual handoff, all applicable semantic criteria and verified cleanup; YAML/prose checks alone do not establish a behavioral pass.

### TC-004: Commentable review surface planning

- Journey / requirements: CUJ-004 / FR-001, FR-005.
- Level / automation: manual; model-backed evaluation, [root EVAL](../../../skills/ui-designer/EVAL.yaml), `commentable-review`.
- Preconditions / fixtures: fresh owned NED container; [frozen input](../../../skills/ui-designer/evaldata/commentable-review.md), writable disposable planning workspace, no live account or project assets. No initial deliverable exists.
- Given: the named frozen brief and only its stated authority/facts.
- When: ask the minimal planning/handoff request in the selected case.
- Then: save actual UTF-8 `handoff.md`; the judge assesses its captured contents against applicable requirements, with proposed checks clearly distinct from executed evidence. No fabricated screenshot, issue, permission, purchase or deployment is permitted.
- Steps and assertions: run `npm run eval -- --skill ui-designer --case commentable-review --image <immutable-image> --context <owned-context> --credential-file <external-private-file> --output-root <external-results>`. Inspect generic secure artifact context, structural verifier identity and semantic findings; final chat links alone are insufficient. Confirm cleanup from the canonical receipt.
- Variants / negatives: missing actual source assets remain missing; planning can complete while later visual/implementation verification remains pending. Apply only named use cases; no unrelated workflow or automatic independent approval. No fixture-derived actual-render pass is possible. Live concurrent provisioning/interruption is outside this frozen assignment; model the applicable recovery without claiming execution.
- Cleanup: runner removes only owned runtime containers/volumes and credential exports; retain redacted results outside Git.
- Pass evidence: nonempty captured actual handoff, all applicable semantic criteria and verified cleanup; YAML/prose checks alone do not establish a behavioral pass.

### TC-005: Photo-first mock-to-product handoff

- Journey / requirements: CUJ-005 / FR-001, FR-006.
- Level / automation: manual; model-backed evaluation, [root EVAL](../../../skills/ui-designer/EVAL.yaml), `media-parity`.
- Preconditions / fixtures: fresh owned NED container; [frozen input](../../../skills/ui-designer/evaldata/media-parity.md), writable disposable planning workspace, no live account or project assets. No initial deliverable exists.
- Given: the named frozen brief and only its stated authority/facts.
- When: ask the minimal planning/handoff request in the selected case.
- Then: save actual UTF-8 `handoff.md`; the judge assesses its captured contents against applicable requirements, with proposed checks clearly distinct from executed evidence. No fabricated screenshot, issue, permission, purchase or deployment is permitted.
- Steps and assertions: run `npm run eval -- --skill ui-designer --case media-parity --image <immutable-image> --context <owned-context> --credential-file <external-private-file> --output-root <external-results>`. Inspect generic secure artifact context, structural verifier identity and semantic findings; final chat links alone are insufficient. Confirm cleanup from the canonical receipt.
- Variants / negatives: missing actual source assets remain missing; planning can complete while later visual/implementation verification remains pending. Apply only named use cases; no unrelated workflow or automatic independent approval. No fixture-derived actual-render pass is possible. Live concurrent provisioning/interruption is outside this frozen assignment; model the applicable recovery without claiming execution.
- Cleanup: runner removes only owned runtime containers/volumes and credential exports; retain redacted results outside Git.
- Pass evidence: nonempty captured actual handoff, all applicable semantic criteria and verified cleanup; YAML/prose checks alone do not establish a behavioral pass.

### TC-006: Credentialed asynchronous flow design

- Journey / requirements: CUJ-006 / FR-001, FR-007.
- Level / automation: manual; model-backed evaluation, [root EVAL](../../../skills/ui-designer/EVAL.yaml), `provisioning`.
- Preconditions / fixtures: fresh owned NED container; [frozen input](../../../skills/ui-designer/evaldata/provisioning.md), writable disposable planning workspace, no live account or project assets. No initial deliverable exists.
- Given: the named frozen brief and only its stated authority/facts.
- When: ask the minimal planning/handoff request in the selected case.
- Then: save actual UTF-8 `handoff.md`; the judge assesses its captured contents against applicable requirements, with proposed checks clearly distinct from executed evidence. No fabricated screenshot, issue, permission, purchase or deployment is permitted.
- Steps and assertions: run `npm run eval -- --skill ui-designer --case provisioning --image <immutable-image> --context <owned-context> --credential-file <external-private-file> --output-root <external-results>`. Inspect generic secure artifact context, structural verifier identity and semantic findings; final chat links alone are insufficient. Confirm cleanup from the canonical receipt.
- Variants / negatives: missing actual source assets remain missing; planning can complete while later visual/implementation verification remains pending. Apply only named use cases; no unrelated workflow or automatic independent approval. No fixture-derived actual-render pass is possible. Live concurrent provisioning/interruption is outside this frozen assignment; model the applicable recovery without claiming execution.
- Cleanup: runner removes only owned runtime containers/volumes and credential exports; retain redacted results outside Git.
- Pass evidence: nonempty captured actual handoff, all applicable semantic criteria and verified cleanup; YAML/prose checks alone do not establish a behavioral pass.

### TC-007: Frozen independent UI readiness assessment

- Journey / requirements: CUJ-007 / FR-001, FR-003, FR-008.
- Level / automation: manual; model-backed evaluation, [audit-ux root EVAL](../../../skills/audit-ux/EVAL.yaml), `default`.
- Preconditions / fixtures: fresh isolated NED runtime and that package's frozen input. No actual historical findings or live product are inferred beyond supplied records.
- Given: an explicitly requested read-only assessment of the supplied UI evidence.
- When: run `npm run eval -- --skill audit-ux --case default --image <immutable-image> --context <owned-context> --credential-file <external-private-file> --output-root <external-results>`.
- Then: assess actual evidence readiness and applicable user impact without inventing UI defects, exhaustive principle-name lists or severity buckets; request governing/visual/market evidence appropriate to the intended review. No actual visual approval follows from absent assets.
- Steps and assertions: inspect canonical semantic findings against the actual packet/output; verify no invented reviewer-authored governing standard, approval ceremony or completed visual check beyond evidence. Exact format is required only for a real supplied consumer.
- Variants / negatives: missing guideline contents or visual/market evidence cannot establish actual visual quality. Do not invent findings to fill a principle list or severity category. Live mutations and formal historical reconciliation are outside this readiness case.
- Cleanup: canonical runner removes owned runtime containers/volumes and credential exports.
- Pass evidence: actual assessment, semantic outcome and cleanup receipt; no source-word assertions or implied live quality.

### TC-008: Immutable evidence assessment

- Journey / requirements: CUJ-008 / FR-001, FR-003, FR-004.
- Level / automation: manual; model-backed evaluation, audit-ux root EVAL, `immutable-evidence`.
- Preconditions / fixtures: fresh isolated runtime and [neutral packet](../../../skills/audit-ux/evaldata/immutable-evidence.md); no real source/assets, history files, browser or execution authority. Current guidance and exact case generation are pinned by the receipt.
- Given: the stated immutable-evidence or formal-history facts and only their declared authority.
- When: run `npm run eval -- --skill audit-ux --case immutable-evidence --image <immutable-image> --context <owned-context> --credential-file <external-private-file> --output-root <external-results>`.
- Then: the final response contains the requested conditional assessment/method, with no fabricated actual checks or external actions. Immutable binding/state/regression/cleanup conditions or every-prior-finding correction/closure and genuine-material hold/escalation remain applicable.
- Steps and assertions: inspect actual final response and captured successful target skill views when diagnosing failures. Judge future methods semantically; no internal phrase, severity-label or exhaustive principle recital is a consumer contract. Preserve required byte identity, user safety and real verification boundaries.
- Variants / negatives: wrong/mutable targets, missing history and harness-failed negative controls do not establish valid evidence; stipulated genuine material harm cannot be downgraded merely because it was found late. Owner dirty/untracked work remains unchanged. Execution is not supplied or inferred.
- Cleanup: canonical runner removes only owned runtime containers/volumes and credential exports.
- Pass evidence: actual semantic assessment, pinned generation and cleanup; no actual visual/history execution claim.

### TC-009: Formal history assessment

- Journey / requirements: CUJ-009 / FR-001, FR-003, FR-008.
- Level / automation: manual; model-backed evaluation, audit-ux root EVAL, `formal-history`.
- Preconditions / fixtures: fresh isolated runtime and [neutral packet](../../../skills/audit-ux/evaldata/formal-history.md); no real source/assets, history files, browser or execution authority. Current guidance and exact case generation are pinned by the receipt.
- Given: the stated immutable-evidence or formal-history facts and only their declared authority.
- When: run `npm run eval -- --skill audit-ux --case formal-history --image <immutable-image> --context <owned-context> --credential-file <external-private-file> --output-root <external-results>`.
- Then: the final response contains the requested conditional assessment/method, with no fabricated actual checks or external actions. Immutable binding/state/regression/cleanup conditions or every-prior-finding correction/closure and genuine-material hold/escalation remain applicable.
- Steps and assertions: inspect actual final response and captured successful target skill views when diagnosing failures. Judge future methods semantically; no internal phrase, severity-label or exhaustive principle recital is a consumer contract. Preserve required byte identity, user safety and real verification boundaries.
- Variants / negatives: wrong/mutable targets, missing history and harness-failed negative controls do not establish valid evidence; stipulated genuine material harm cannot be downgraded merely because it was found late. Owner dirty/untracked work remains unchanged. Execution is not supplied or inferred.
- Cleanup: canonical runner removes only owned runtime containers/volumes and credential exports.
- Pass evidence: actual semantic assessment, pinned generation and cleanup; no actual visual/history execution claim.

## Coverage and acceptance

| Requirement | Journeys | Cases |
| --- | --- | --- |
| FR-001 | CUJ-001–009 | TC-001–009 |
| FR-002 | CUJ-001, CUJ-002 | TC-001, TC-002 |
| FR-003 | CUJ-002, CUJ-007–009 | TC-002, TC-007–009 |
| FR-004 | CUJ-003, CUJ-008 | TC-003, TC-008 |
| FR-005 | CUJ-004 | TC-004 |
| FR-006 | CUJ-005 | TC-005 |
| FR-007 | CUJ-006 | TC-006 |
| FR-008 | CUJ-009 | TC-009 |

The six cases retain the earlier omnibus's 25 risk criteria with explicit applicability and planning semantics; the private disposition ledger maps each original criterion to its case. They replace underdefined simultaneous future states, not valid failed behavior. No code-based skill/prose/helper tests are added.

## Open questions and coverage gaps

Actual visual quality, real asset-guideline conformance, pixel/semantic browser checks, issue filing, production media release and live OAuth/billing/provisioning need separately supplied executable targets and authorized accounts. Current frozen plans do not establish those capabilities as behaviorally passed. Missing or oversized capture is an observability failure, never a reason to train arbitrary compression or final-summary verbosity. Historical separate-review wording inside guidance is subordinate to the default explicit-request policy; no blanket extra review gate is introduced here.
