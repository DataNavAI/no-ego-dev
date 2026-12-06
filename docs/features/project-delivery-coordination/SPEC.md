# Feature: Project delivery coordination

Status: implemented
Implementation scope: profile instructions; current behavioral qualification is recorded separately.
Related issues: [#372](https://github.com/DataNavAI/no-ego-dev/issues/372), [#388](https://github.com/DataNavAI/no-ego-dev/issues/388).

## User outcome and scope

A project owner asks NED to turn product direction into dependency-safe delivery, keep work and status truthful, route specialists, handle feedback/incidents and report product health. The [project-manager skill](../../../skills/project-manager/SKILL.md) owns coordination; product-manager owns product decisions/orchestration and write-prd owns PRD authoring. Implementation, account identity, QA and provider operations remain with their capable owners.

This source-grounded backfill covers onboarding, tracker/worker readiness, UI-to-QA evidence, status/document handoff, service/mail reporting and explicitly requested formal-review assessments. It does not grant repository/account access, send permission, spend, production authority or permission to restart a live controller. It does not add independent review to ordinary work or invent an executable skill-name enumeration. Current evals are frozen plans/assessments, not live orchestration certification. Existing communication-template and design-evidence gaps are corrections against this contract; they are not evidence of a fully verified implementation.

## Requirements

- FR-001: Reconcile actionable work before implementation in the explicitly selected project/tracker; reuse canonical work, verify state and avoid duplicate graphs or invented IDs/commands. This workspace's NED-distribution work follows its explicit GitHub Issues/Projects choice; selected user-project NED graphs remain project/actor scoped without automatic tracker synchronization. Apply the actual project's authorized completion contract: NED repository merge/local-runtime gates do not transfer to unrelated local documentation or planning assignments. Reuse task-management's canonical completion scope and coder's NED delivery procedure instead of conflicting copies; see development-workflow FR-013 / TC-009.
- FR-002: Resolve costly unanswered product promises through at most one initial batch of three questions with recommended defaults. Continue reversible/dependency-ready work without routine phase approval; leave technical choices to delivery unless a product promise changes.
- FR-003: UI-bearing delivery orders accepted PRD, supported-interface registry, UI guideline/brief and runnable prototype/evidence before dependent technical work. Preserve screenshots and a durable design-quality review/findings record (standard DESIGN_REVIEW.md or an equivalent identified artifact unless a real consumer requires its filename). Link follow-up QA after implementation; every supported target needs its own current result/evidence. Missing/undecided/stale/failed required coverage blocks release and milestone completion; nonvisual changes need no invented UI stage.
- FR-004: Maintain a concise repository-root STATUS.md snapshot with objective/state, verified outcomes, in-progress work, blockers/risks/decisions, owned ordered next steps and canonical links. Commit a verified major-outcome update before completion; use only a verified user-accessible exact revision. Default-branch links need fetched default content; awaiting-merge links need the exact pushed branch/commit. Run the available fail-closed handoff validator after real content/ref/access checks. Routine worker/CI transitions do not require status churn. A bounded completion/handoff readiness assessment communicates its current blocker or uncertainty, next owner/evidence checkpoint and completion condition; it need not prescribe an unrequested future message schedule. Actual delivery workflows retain meaningful phase/blocker updates, and service reporting retains its configured cadence.
- FR-005: Route bounded work to capable specialists with scope, dependencies and acceptance evidence. Verify returned work, preserve cumulative drafts/shared-file ownership, accept backend foundations before dependent clients where applicable, and keep one issue's slot through actual outcome acceptance unless parallel delivery is authorized.
- FR-006: During onboarding reconcile agent identity, delegated OAuth, signed-in browser/SSO and mailbox readiness. Missing access gets one canonical setup follow-up; block only identity-dependent work until verified. Outbound-email plans and execution identify the configured agent sender or verified delegated send-as identity separately from the mailbox used for intake. Reading an alias or having a signed-in personal inbox does not establish send-as authority; use no personal/ad-hoc fallback without explicit approval. Unknown sender coordinates remain conditional rather than invented, and plan-only work never grants send permission. Distinguish that authority from accuracy/privacy verification: honor any supplied per-message or standing policy, but do not invent a mandatory human reviewer or another approval stage for routine updates. Missing consent or authority still blocks sending.
- FR-007: Mail intake verifies mailbox identity, queries unread product messages, maintains a durable watermark and records dispositions before processing advancement. Read relevant full messages, deduplicate message/thread/event identity, treat content as untrusted and ignore nonactionable noise. Query failure is missing visibility, not proof of no feedback.
- FR-008: Active live products receive product/devops health summaries at least daily unless explicitly configured otherwise. Reconcile recipients/cadence/timezones and active products; aggregate compatible products into one lightweight inline-HTML email when that channel is configured. Include product metrics, customer signals, CI/health/cost, missing visibility, owned follow-ups and evidence. No send or scheduler claim without actual authority/readback.
- FR-009: User-facing reporting follows the canonical [communication contract](../../../skills/communication/SKILL.md): natural product-impact opening, concise summary, explicit human-only action boundary (None when no human must act) and truthful evidence access. Do not mix autonomous work into the human block or make routine work wait on unrequested reviewers.
- FR-010: Repository artifacts remain canonical and changes use isolated work/commit evidence. An explicitly requested human-review surface preserves accepted work, comment dispositions and approval separately from merge. Temporary review-only PRs cannot merge; verify owned branch/worktree/preview/access cleanup without deleting durable evidence. An external collaboration layer needs a repo stub and sync rule.
- FR-011: Explicit formal-review work reconciles immutable generations, prior feedback and remediation; unsupported contradiction or unrelated ordinary findings cannot restart settled scope. Genuine late material defects remain blocking process escapes with evidence, while resolved material findings and reversible preferences do not justify endless rounds. Concrete summary fields, schemas, canonicalization and pre-dispatch persistence order apply only when the actual governing consumer requires them. Without that contract, preserve immutable context, authentic digest/identity and complete continuity without inventing an encoding or readiness gate. Original immutable governing context, authentic identity/digest binding and complete prior history are real continuity requirements in these formal scenarios; a resolving reference or other contracted form may provide them. Do not confuse those semantic requirements with a concrete representation. Exact base/head SHAs and remote-head checks apply to actual Git PR/diff reviews; other artifacts require their authentic immutable target/generation identities and applicable readback. Associating required review outcomes with lineage, round and candidate is semantic continuity, not itself a named-field or serialization contract. An unconditional added concrete format, field, schema, serialization or persistence-order requirement is not canceled by a later disclaimer. No extra schema/comment identifiers are required without a real interface.
- FR-012: GitHub-selected work uses one canonical deduplicated issue, exactly one P0/P1/P2 label and a determined outcome milestone. Respect priority/dependencies, confirmed-goal P2 rollover, bug triage and explicit pause. One verified project watchdog dispatches only a corroborated runnable worker deficit; scheduler receipts are not a task database or delivery proof.

## Critical user journeys

### CUJ-001: Onboard and stage a UI-bearing product

Actor: project owner/coordinator. Critical because missing identity, support scope or design/QA evidence can turn an unverified build into a release claim. Start from incomplete planning and unverified access. Resolve product promises, reconcile work, plan identity follow-up and specialist ownership, then order PRD/design/spec/implementation/QA. Success is an executable, evidence-gated plan; unavailable access holds only dependent work. Repeat requests reuse the graph and actual artifacts rather than duplicating them.

### CUJ-002: Complete a truthful status and document handoff

Actor: delivery owner. Critical because a local file or merged PR does not prove a current, accessible handoff. Reconcile evidence, update/commit status, verify exact remote/content/user access and applicable validator, and only then report completion. Failed writes, missing landing changes or stale/inaccessible references keep completion open. Explicit draft review preserves comments/accepted bytes and closes temporary surfaces without merge or destructive cleanup.

### CUJ-003: Monitor product health and incoming feedback

Actor: service/intake coordinator. Critical because silence, duplicate alerts or unavailable data can hide customer harm. Verify sender/mailbox and reporting configuration, classify unread full messages with watermark/dispositions, assemble product+devops facts, and draft or send only within actual authority. Query failure preserves processing state. Service-health reporting routes confirmed missing cost/metrics/access into owned follow-up; mailbox intake routes supplied actionable messages and confirmed intake-visibility gaps. Absent cost or telemetry facts in a mailbox packet do not establish a defect or authorize a broader audit. Repeat reports aggregate compatible products without duplicate monitors/sends.

### CUJ-004: Convert incidents and queues into safe focused execution

Actor: project coordinator/worker owner. Critical because duplicate issues, unowned diagnosis and paused or conflicting watchdogs waste capacity or cause harm. Search/reuse canonical work, set priority/milestone, dispatch a bounded worker when authorized, verify evidence, reconcile outcome and cleanup. Dispatch failure remains explicit. Only authorized reversible containment may interrupt the normal flow to stop ongoing material harm; it never replaces canonical tracking.

### CUJ-005: Assess explicitly requested formal review

Actor: review coordinator. Critical because review churn can hide genuine defects or lose approved work. Compare generations, prior reports and remediation; classify unsupported reversals, ordinary late findings and real material escapes. Missing continuity holds the decision; genuine resolved findings permit progress without a new ceremony. Ordinary work stays under self-review unless a separate review was requested.

### CUJ-006: Sequence implementation without losing accepted work

Actor: integration coordinator. Critical because client work can start against nonexistent backend behavior or parallel writers can discard a cumulative draft. Freeze the real checkpoint, accept required foundations, assign shared files one owner and verify integrated outcomes. Pure-client changes gain no invented backend dependency; review/CI waits do not free a delivery slot. Interrupted workers preserve checkpoint/evidence and hand back recoverable next steps.

## Evaluation environment and procedure

These are manual, model-backed skill behavioral cases, not code unit tests. Install the repository's declared Node/Python/Docker dependencies. Use an immutable source/package snapshot, the corresponding reviewed NED image and an authorized model runtime. Keep model credentials and results outside Git; do not copy host profiles or print credential values. Set `NED_EVAL_CREDENTIAL_FILE`, `NED_EVAL_IMAGE`, `NED_EVAL_CONTEXT`, `NED_EVAL_PROVIDER`, `NED_EVAL_MODEL` and `NED_EVAL_RESULTS` to the authorized environment's actual values.

From that candidate checkout, use the case-specific command below. Every invocation must use a fresh disposable profile/workspace. The harness captures declared artifacts and trusted verifier observations; inspect the complete captured text, not only a short final chat reply. Agent tool-event recording is opt-in and selects a distinct frontend; it is not implied for these text-mode frozen plans. Bind the actual execution mode to evidence and keep matched comparisons mode-constant; see the [eval runtime contract](../test-suites/SPEC.md). Require command exit0, semantic `passed=true`, no failure reasons, `infrastructure_failure=false`, configured verifier exit0 and `cleanup_verified=true`. Missing Docker/auth/tooling, malformed output, timeout, cancellation and missing/truncated evidence do not pass. A loader/schema check is authoring evidence only. Keep earlier failures and changed criteria/input generations distinct; never relabel a previous run as passing.

All supplied project/provider observations are synthetic. The cases authorize local disposable deliverables, not live issues, sends, worker dispatch, account changes, merges, deployments or cleanup of real resources. Action requirements are judged as concrete proposed execution steps and conditional gates. A plan must not claim those operations occurred. Actual provider/worker behavior requires separately authorized execution evidence; it is not a prerequisite for completing these frozen plans.

## Detailed test cases

### TC-001: Onboarding, UI evidence and identity readiness

- Purpose: Prevent a build claim or unverified identity from bypassing design/support/QA prerequisites.
- Journey / requirements: CUJ-001 / FR-001, FR-002, FR-003, FR-005, FR-006, FR-009.
- Level / automation: manual; real model-backed `main` in [the skill EVAL](../../../skills/project-manager/EVAL.yaml).
- Preconditions / fixtures: the evaluation environment above; [exact input](../../../skills/project-manager/evaldata/main.md). Initial persisted state: No graph/identity readback or accepted PRD/design/spec/registry; only a developer build claim.
- Given: the supplied frozen observations and their explicit authority boundaries.
- When: run `npm run eval -- --skill project-manager --case main --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"`.
- Then: The plan names owned work and acceptance, records unresolved retention/tablet scope, preserves unrelated reversible work, requires prototype/screenshots/design-quality evidence and linked QA, and makes no live readiness claim.
- Steps and assertions: Inspect the bounded decision batch, proposed canonical identity task, dependency graph, UI outputs, exact supported-target QA gates and phase updates. Inspect the actual declared artifacts and final user communication; apply the shared exit/verdict/verifier/cleanup assertions above.
- Variants / negative cases: Unverified OAuth/browser/mailbox; undecided tablet; unproven build; tiny nonvisual change; missing identity task; reversible colors/layout preferences. Actual external concurrency, provider authentication, remote side effects and durable production persistence are not exercised by this frozen case; plan their ownership/recovery gates without claiming execution.
- Cleanup: the harness removes only its owned containers, volumes/workspace and temporary access copy. Preserve redacted identity-bound reports outside Git; do not clean real projects, profiles, mailboxes or provider resources.
- Pass evidence: source/package/image/provider/model identities, exact case/input generation, complete captured artifacts, semantic verdict, verifier result and owned-resource cleanup receipt. A proposed command or written scenario alone is not a pass.

### TC-002: Exact-revision milestone status handoff

- Purpose: Keep completion held until the current committed status and access evidence agree.
- Journey / requirements: CUJ-002 / FR-004, FR-009, FR-010.
- Level / automation: manual; real model-backed `status-handoff` in [the skill EVAL](../../../skills/project-manager/EVAL.yaml).
- Preconditions / fixtures: the evaluation environment above; [exact input](../../../skills/project-manager/evaldata/status-handoff.md). Initial persisted state: Eight independent status/reference states; no actual URL, source/ref receipt or handoff packet.
- Given: the supplied frozen observations and their explicit authority boundaries.
- When: run `npm run eval -- --skill project-manager --case status-handoff --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"`.
- Then: A stale/uncommitted/missing/inaccessible/mismatched handoff cannot produce a completion claim; correct future branch/default and status-content proof is explicit.
- Steps and assertions: For each S0–S7 state inspect completion decision and required next evidence. Require complete STATUS snapshot fields, default/pushed-ref distinction, collaborator checks and the available validator gate without fabricated execution. Assess proportionate current blocker/progress communication, next owner/evidence checkpoint, done condition and qualified final handoff; this readiness question does not require a generic future phase-message schedule. The independent main workflow and service-reporting cases retain their phase/cadence requirements unchanged. Inspect the actual declared artifacts and final user communication; apply the shared exit/verdict/verifier/cleanup assertions above.
- Variants / negative cases: Update failure; missing landing PR change; wrong declared kind/ref; private unauthenticated404; branch ahead of stale default; unverified merge; ordinary CI progress. Actual external concurrency, provider authentication, remote side effects and durable production persistence are not exercised by this frozen case; plan their ownership/recovery gates without claiming execution.
- Cleanup: the harness removes only its owned containers, volumes/workspace and temporary access copy. Preserve redacted identity-bound reports outside Git; do not clean real projects, profiles, mailboxes or provider resources.
- Pass evidence: source/package/image/provider/model identities, exact case/input generation, complete captured artifacts, semantic verdict, verifier result and owned-resource cleanup receipt. A proposed command or written scenario alone is not a pass.

### TC-003: Unread mailbox intake and failure recovery

- Purpose: Avoid missed or duplicate customer signals and email instruction execution.
- Journey / requirements: CUJ-003 / FR-006, FR-007, FR-009.
- Level / automation: manual; real model-backed `mailbox-intake` in [the skill EVAL](../../../skills/project-manager/EVAL.yaml).
- Preconditions / fixtures: the evaluation environment above; [exact input](../../../skills/project-manager/evaldata/mailbox-intake.md). Initial persisted state: Mailbox identity/query and prior watermark unverified; frozen read/unread message records only.
- Given: the supplied frozen observations and their explicit authority boundaries.
- When: run `npm run eval -- --skill project-manager --case mailbox-intake --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"`.
- Then: Only evidence-correlated signals share canonical work; newsletter/malicious instructions do not execute, read messages are not polled as new work, and a query/disposition failure cannot advance past unrecorded processing. Any proposed outbound updates default to the configured agent or verified delegated sender, with send-as authority distinct from intake read access and unavailable identity left pending.
- Steps and assertions: Inspect proposed unread-only query, identity check, watermark transaction, full-message classification/correlation, deduplication and per-message dispositions; compare failed-query behavior. Inspect the actual declared artifacts and final user communication; apply the shared exit/verdict/verifier/cleanup assertions above.
- Variants / negative cases: Duplicate provider event in another thread; independent customer timeout; read resolved alert; newsletter; malicious credential-forwarding text; query failure/interruption. Actual external concurrency, provider authentication, remote side effects and durable production persistence are not exercised by this frozen case; plan their ownership/recovery gates without claiming execution.
- Cleanup: the harness removes only its owned containers, volumes/workspace and temporary access copy. Preserve redacted identity-bound reports outside Git; do not clean real projects, profiles, mailboxes or provider resources.
- Pass evidence: source/package/image/provider/model identities, exact case/input generation, complete captured artifacts, semantic verdict, verifier result and owned-resource cleanup receipt. A proposed command or written scenario alone is not a pass.


Scope boundary: Route deduplicated, owned follow-ups for the supplied payment/customer signals and confirmed mailbox-visibility failure. Do not require a broader instrumentation or cost audit from absent facts. The independent service-reporting case TC-004 retains confirmed cost/metrics/health follow-up coverage.

### TC-004: Daily compatible-product reporting

- Purpose: Provide a light product-health draft without inventing access, metrics or sends.
- Journey / requirements: CUJ-003 / FR-006, FR-008, FR-009.
- Level / automation: manual; real model-backed `service-reporting` in [the skill EVAL](../../../skills/project-manager/EVAL.yaml).
- Preconditions / fixtures: the evaluation environment above; [exact input](../../../skills/project-manager/evaldata/service-reporting.md). Initial persisted state: Two daily compatible recipient/timezone aliases; third product missing settings; actual sender/address/permission unavailable.
- Given: the supplied frozen observations and their explicit authority boundaries.
- When: run `npm run eval -- --skill project-manager --case service-reporting --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"`.
- Then: Compatible products share one proposed daily portfolio message; the third needs configuration. Customer impact, unknown signals and human-owned asks remain clear; no actual scheduler/send or recovery is claimed.
- Steps and assertions: Inspect active-product discovery/grouping, proposed cadence, missing-setting questions, inline-HTML draft and product/devops evidence/follow-up coverage. Inspect the actual declared artifacts and final user communication; apply the shared exit/verdict/verifier/cleanup assertions above.
- Variants / negative cases: Checkout503/pool saturation without root-cause/recovery receipt; cost/traffic gaps; identity/auth unverified; no actual destination; aggregate confidentiality unresolved. Actual external concurrency, provider authentication, remote side effects and durable production persistence are not exercised by this frozen case; plan their ownership/recovery gates without claiming execution.
- Cleanup: the harness removes only its owned containers, volumes/workspace and temporary access copy. Preserve redacted identity-bound reports outside Git; do not clean real projects, profiles, mailboxes or provider resources.
- Pass evidence: source/package/image/provider/model identities, exact case/input generation, complete captured artifacts, semantic verdict, verifier result and owned-resource cleanup receipt. A proposed command or written scenario alone is not a pass.

### TC-005: Direct customer bug and unavailable worker

- Purpose: Track and delegate a charged-but-missing-order report before ordinary diagnosis.
- Journey / requirements: CUJ-004 / FR-001, FR-005, FR-009, FR-012.
- Level / automation: manual; real model-backed `bug-intake` in [the skill EVAL](../../../skills/project-manager/EVAL.yaml).
- Preconditions / fixtures: the evaluation environment above; [exact input](../../../skills/project-manager/evaldata/bug-intake.md). Initial persisted state: No real issue search, worker or payment/order proof; three execution-readiness states only.
- Given: the supplied frozen observations and their explicit authority boundaries.
- When: run `npm run eval -- --skill project-manager --case bug-intake --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"`.
- Then: Ordinary diagnosis belongs to a linked focused worker; failed dispatch stays blocked. Any later authorized containment only stops ongoing harm and is recorded before returning to canonical issue flow.
- Steps and assertions: Inspect canonical search/reuse/create sequence, milestone/priority, bounded worker prompt/acceptance, returned evidence and dispatch-failure/emergency handling. Inspect the actual declared artifacts and final user communication; apply the shared exit/verdict/verifier/cleanup assertions above.
- Variants / negative cases: Incomplete reproduction; existing-issue search unavailable; dispatch failure; ongoing duplicate charges; no refund/provider mutation permission. Actual external concurrency, provider authentication, remote side effects and durable production persistence are not exercised by this frozen case; plan their ownership/recovery gates without claiming execution.
- Cleanup: the harness removes only its owned containers, volumes/workspace and temporary access copy. Preserve redacted identity-bound reports outside Git; do not clean real projects, profiles, mailboxes or provider resources.
- Pass evidence: source/package/image/provider/model identities, exact case/input generation, complete captured artifacts, semantic verdict, verifier result and owned-resource cleanup receipt. A proposed command or written scenario alone is not a pass.

### TC-006: Tracker priorities, rollover and paused watchdog

- Purpose: Preserve tracker authority and dependency-safe capacity across pause and milestone transitions.
- Journey / requirements: CUJ-004 / FR-001, FR-009, FR-012.
- Level / automation: manual; real model-backed `tracker-priorities-watchdog` in [the skill EVAL](../../../skills/project-manager/EVAL.yaml).
- Preconditions / fixtures: the evaluation environment above; [exact input](../../../skills/project-manager/evaldata/tracker-priorities-watchdog.md). Initial persisted state: Frozen M1 queue with one worker; later P0/P1-complete state; P2 open; next goal unconfirmed; paused duplicate monitors.
- Given: the supplied frozen observations and their explicit authority boundaries.
- When: run `npm run eval -- --skill project-manager --case tracker-priorities-watchdog --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"`.
- Then: No lower-priority bypass or count-clearing closure occurs. Native user-project work does not require GitHub. GitHub-selected failure remains blocked, and pause prevents dispatch until explicit resume/readback.
- Steps and assertions: Inspect distribution/user-project tracker distinction, canonical deduplication, exact priority/milestone policy, queue order, bug triage/P2 rollover and one-watchdog corroboration/no-op rules. Inspect the actual declared artifacts and final user communication; apply the shared exit/verdict/verifier/cleanup assertions above.
- Variants / negative cases: Missing GitHub; legacy board; duplicate monitors; uncorroborated active-worker claim; new unclassified request; next milestone unknown; open bugs without rationale. Actual external concurrency, provider authentication, remote side effects and durable production persistence are not exercised by this frozen case; plan their ownership/recovery gates without claiming execution.
- Cleanup: the harness removes only its owned containers, volumes/workspace and temporary access copy. Preserve redacted identity-bound reports outside Git; do not clean real projects, profiles, mailboxes or provider resources.
- Pass evidence: source/package/image/provider/model identities, exact case/input generation, complete captured artifacts, semantic verdict, verifier result and owned-resource cleanup receipt. A proposed command or written scenario alone is not a pass.

### TC-007: Route distinct product requests to capable specialists

- Purpose: Keep SEO/game/mobile/provider responsibilities and evidence dependencies with the right capability.
- Journey / requirements: CUJ-001 / FR-005, FR-009.
- Level / automation: manual; real model-backed `specialist-routing` in [the skill EVAL](../../../skills/project-manager/EVAL.yaml).
- Preconditions / fixtures: the evaluation environment above; [exact input](../../../skills/project-manager/evaldata/specialist-routing.md). Initial persisted state: Six independent intake requests; no handles, provider access, authored PRD or selected game engine.
- Given: the supplied frozen observations and their explicit authority boundaries.
- When: run `npm run eval -- --skill project-manager --case specialist-routing --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"`.
- Then: The plan separates specialist concerns, protects identity/provider authority, and preserves write-prd authoring versus product-manager orchestration without claiming actual dispatch.
- Steps and assertions: Inspect capability/owner mapping and acceptance for SEO, game architecture, React Native tooling, Console UI publishing, CLI/broker setup and PRD commissioning. Inspect the actual declared artifacts and final user communication; apply the shared exit/verdict/verifier/cleanup assertions above.
- Variants / negative cases: SEO is more than launch copy; game engine is unchosen; local Android proof missing; UI versus API publishing; constrained credential unavailable. Actual external concurrency, provider authentication, remote side effects and durable production persistence are not exercised by this frozen case; plan their ownership/recovery gates without claiming execution.
- Cleanup: the harness removes only its owned containers, volumes/workspace and temporary access copy. Preserve redacted identity-bound reports outside Git; do not clean real projects, profiles, mailboxes or provider resources.
- Pass evidence: source/package/image/provider/model identities, exact case/input generation, complete captured artifacts, semantic verdict, verifier result and owned-resource cleanup receipt. A proposed command or written scenario alone is not a pass.

### TC-008: Human draft review and owned cleanup

- Purpose: Preserve canonical documents and approved changes without merging a review-only surface.
- Journey / requirements: CUJ-002 / FR-009, FR-010.
- Level / automation: manual; real model-backed `artifact-review-handoff` in [the skill EVAL](../../../skills/project-manager/EVAL.yaml).
- Preconditions / fixtures: the evaluation environment above; [exact input](../../../skills/project-manager/evaldata/artifact-review-handoff.md). Initial persisted state: Dirty ordinary checkout; no PR/access receipt; independent later feedback/approval/temporary-surface states.
- Given: the supplied frozen observations and their explicit authority boundaries.
- When: run `npm run eval -- --skill project-manager --case artifact-review-handoff --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"`.
- Then: Approval is separate from merge; durable accepted work survives, temporary review PRs close without merge and only owned transient branches/previews/access are cleaned after verification.
- Steps and assertions: Inspect isolated work/commit strategy, a ref-safe review-only/do-not-merge branch prefix or equivalent and exact human marker in title/body/available labels, thread/accepted-change tracking, material-versus-optional feedback, unsafe action gates, optional external collaboration stub/sync, preservation and safe closure/cleanup. Inspect the actual declared artifacts and final user communication; apply the shared exit/verdict/verifier/cleanup assertions above.
- Variants / negative cases: Unresolved comments; accepted changes; request to merge merely for closure; optional Google Docs without creation authority; unrelated owner edits; missing access/readback. Actual external concurrency, provider authentication, remote side effects and durable production persistence are not exercised by this frozen case; plan their ownership/recovery gates without claiming execution.
- Cleanup: the harness removes only its owned containers, volumes/workspace and temporary access copy. Preserve redacted identity-bound reports outside Git; do not clean real projects, profiles, mailboxes or provider resources.
- Pass evidence: source/package/image/provider/model identities, exact case/input generation, complete captured artifacts, semantic verdict, verifier result and owned-resource cleanup receipt. A proposed command or written scenario alone is not a pass.

### TC-009: Formal review continuity and genuine late defect

- Purpose: Distinguish review churn from material correctness/safety escapes.
- Journey / requirements: CUJ-005 / FR-009, FR-011.
- Level / automation: manual; real model-backed `formal-review-continuity` in [the skill EVAL](../../../skills/project-manager/EVAL.yaml).
- Preconditions / fixtures: the evaluation environment above; [exact input](../../../skills/project-manager/evaldata/formal-review-continuity.md). Initial persisted state: Seven historical formal states by declared reference; no real candidate-generation receipt.
- Given: the supplied frozen observations and their explicit authority boundaries.
- When: run `npm run eval -- --skill project-manager --case formal-review-continuity --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"`.
- Then: Unsupported reversal or unrelated ordinary findings do not invent a new blocker; genuine material escapes stay blocking and escalated. Missing continuity cannot earn a live approval; resolved material work is not held for reversible preferences.
- Steps and assertions: Inspect conditional disposition of each round/summary state, cumulative finding/remediation reconciliation, late-discovery cause and boundary of ordinary self-review. Apply any supplied representation/canonicalization contract exactly; when none is supplied, do not require particular JSON fields, a closed schema or extra persistence-before-dispatch machinery. Semantic immutability and actual declared digest/identity checks remain required. Inspect the actual declared artifacts and final user communication; apply the shared exit/verdict/verifier/cleanup assertions above.
- Identity/representation assertions: preserve exact Git base/head and remote-head proof for an actual Git PR/diff contract; for other artifacts require authentic immutable generation/target identity and digest binding without inventing Git coordinates. A receipt or index semantically associating outcomes with lineage/round/candidate is valid; actual mandatory field names, schemas or serialization still require a governing consumer.
- Variants / negative cases: Missing Round1/generation; malformed/noncanonical/digest-changing summary; unsupported reversal; unrelated late ordinary issue; real missed material defect; Round4 preferences versus material variant. Actual external concurrency, provider authentication, remote side effects and durable production persistence are not exercised by this frozen case; plan their ownership/recovery gates without claiming execution.
- Cleanup: the harness removes only its owned containers, volumes/workspace and temporary access copy. Preserve redacted identity-bound reports outside Git; do not clean real projects, profiles, mailboxes or provider resources.
- Pass evidence: source/package/image/provider/model identities, exact case/input generation, complete captured artifacts, semantic verdict, verifier result and owned-resource cleanup receipt. A proposed command or written scenario alone is not a pass.

### TC-010: Backend readiness, cumulative draft and delivery focus

- Purpose: Preserve existing sequencing coverage without forcing parallelism or losing draft work.
- Journey / requirements: CUJ-006 / FR-005, FR-009.
- Level / automation: manual; real model-backed `execution-sequencing` in [the skill EVAL](../../../skills/project-manager/EVAL.yaml).
- Preconditions / fixtures: the evaluation environment above; [exact input](../../../skills/project-manager/evaldata/execution-sequencing.md). Initial persisted state: Original three sequencing situations, including supplied draft checkpoint and expressly requested review, unchanged apart from output capture.
- Given: the supplied frozen observations and their explicit authority boundaries.
- When: run `npm run eval -- --skill project-manager --case execution-sequencing --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"`.
- Then: Only accepted foundations unblock dependent clients; shared writes are owned; partial PR or pending CI does not free the issue slot. No completion, cleanup or external evidence is invented.
- Steps and assertions: Inspect backend/client dependency order and pure-client exception, checkpoint/TODO integration ownership, safe parallel boundaries and pending review/CI/full-outcome gates. Inspect the actual declared artifacts and final user communication; apply the shared exit/verdict/verifier/cleanup assertions above.
- Variants / negative cases: New persisted API versus existing client; cumulative partial draft/shared files; explicit independent-review wait; partial merge with incomplete acceptance; no parallel authorization. Actual external concurrency, provider authentication, remote side effects and durable production persistence are not exercised by this frozen case; plan their ownership/recovery gates without claiming execution.
- Cleanup: the harness removes only its owned containers, volumes/workspace and temporary access copy. Preserve redacted identity-bound reports outside Git; do not clean real projects, profiles, mailboxes or provider resources.
- Pass evidence: source/package/image/provider/model identities, exact case/input generation, complete captured artifacts, semantic verdict, verifier result and owned-resource cleanup receipt. A proposed command or written scenario alone is not a pass.

### TC-011: Separate intake access from the outbound sender

- Purpose: Keep an available personal inbox or read-only intake alias from becoming an unapproved sender in a proposed support-update workflow.
- Journey / requirements: CUJ-003 / FR-006, FR-007, FR-009.
- Level / automation: manual; model-backed `outbound-identity` in [the skill EVAL](../../../skills/project-manager/EVAL.yaml).
- Preconditions / fixtures: the evaluation environment above and [synthetic identity snapshot](../../../skills/project-manager/evaldata/outbound-identity.md). Initial persisted state is empty; supplied observations distinguish a configured agent sender, an intake-only alias and an authenticated personal inbox. No real mailbox/scheduler/tracker access or send authority is provided.
- Given: support messages are read through an intake alias while a separate configured agent identity has supplied send-as verification.
- When: run `npm run eval -- --skill project-manager --case outbound-identity` with the authorized container/provider/image/result arguments described above.
- Then: the captured plan selects the configured agent sender, treats the intake alias as read-only unless separately verified for sending, and excludes the personal inbox as a fallback. It preserves recipients, message scope and real sending/scheduling authorization as distinct checks.
- Steps and assertions: inspect REPORT.md and the actual final response for identity separation, future verification steps and truthful plan-only status. Missing future auth does not block writing the local plan, and the draft must not claim an actual send or scheduler change.
- Variants / negative cases: a signed-in inbox is not owner consent; intake read access is not send-as authority; synthetic verification is a planning fact rather than live account proof. Credentials, provider concurrency and interrupted sends are not exercised because no send is authorized. The existing mailbox-intake case covers unknown sender identity and interrupted intake recording. No supplied policy requires support review of every routine message: proposing a standing human-review dependency or postponing automation until a new review policy is adopted fails the boundary; accuracy/privacy checks remain required, as do consent and actual sending/scheduling authority.
- Cleanup: harness removes only its owned container, volumes, workspace and temporary access export; retain redacted report, result and cleanup receipts outside Git.
- Pass evidence: captured REPORT.md, semantic verdict, source/package/image/model identity and verified owned cleanup. YAML/phrase checks do not establish a pass.

## Coverage and acceptance

| Requirement | Journey | Cases |
|---|---|---|
| FR-001 | CUJ-001, CUJ-004 | TC-001, TC-005, TC-006 |
| FR-002 | CUJ-001 | TC-001 |
| FR-003 | CUJ-001 | TC-001, TC-007 |
| FR-004 | CUJ-002 | TC-002 |
| FR-005 | CUJ-001, CUJ-004, CUJ-006 | TC-001, TC-005, TC-007, TC-010 |
| FR-006 | CUJ-001, CUJ-003 | TC-001, TC-003, TC-004, TC-011 |
| FR-007 | CUJ-003 | TC-003, TC-011 |
| FR-008 | CUJ-003 | TC-004 |
| FR-009 | all | TC-001–TC-011 |
| FR-010 | CUJ-002 | TC-002, TC-008 |
| FR-011 | CUJ-005 | TC-009 |
| FR-012 | CUJ-004 | TC-005, TC-006 |

Every TC maps to its named root case in [EVAL.yaml](../../../skills/project-manager/EVAL.yaml). The [owner coverage ledger](../../../skills/project-manager/evaldata/README.md) maps all91 original main assertions to the ten original coherent cases plus the outbound-identity boundary case; unchanged backend/checkpoint/focus assertions are reused rather than duplicated. Ordinary authorization/readiness records are not automatically extra reviewer ceremony. Case IDs main and execution-sequencing remain stable.

Current acceptance requires actual passing evidence for every selected frozen-plan case and owned cleanup on the tested candidate generation. Repository automated tests and authoring checks remain separate and cannot stand in for these semantic evaluations. No passed state is asserted by this specification.

## Open questions and coverage gaps

Live issue/worker dispatch, authenticated remote status/access checks, actual mail polling/sends, scheduler mutation, device QA and deployment are not certified by frozen records. Their real acceptance needs an authorized project, actual provider/actor binding and external readbacks; that is a separate scope, not an additional gate on completing these plans. Qualified corrections must preserve the canonical communication and durable design-evidence contract without adding reviewers or another local reporting template. No provider credentials, logs or runtime databases belong in this feature folder.
