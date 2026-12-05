# Feature: Android release publishing coordination

Status: implemented
Implementation scope: profile instructions; live publishing is not certified by frozen evals.
Related issues: [#372](https://github.com/DataNavAI/no-ego-dev/issues/372).

## User outcome and scope

An app/release owner uses NED to assess an Android release attempt, identify safe remaining operations, and design an unattended closed-testing loop. The [play-store-publisher skill](../../../skills/play-store-publisher/SKILL.md) owns release/Console coordination; build, CLI/broker provisioning, policy/product decisions, listing and QA remain with their capable owners. The intended live outcome is an exactly identified release on the authorized track with verified tester availability, not merely an uploaded AAB.

The [play-store-cli skill](../../../skills/play-store-cli/SKILL.md) also prepares repeatable internal-upload tooling and access plans. This backfill's current qualification scope is the two frozen publisher main/daily planning cases and the CLI setup planning case. It specifies the existing authority, identity, release-state and retry boundaries that plans must preserve; it does not claim executed Google Play operations. No account, real AAB, upload broker, policy decision, send permission or production authorization is supplied by those cases. Real provider execution, device certification and publishing credentials are separate acceptance gaps, not mandatory live gates for these local assessments.

## Requirements

- FR-001: Distinguish observations/plans from actual verified operations. Preserve independent rehearsal identities and never borrow a receipt across them. Actual navigation, upload, tester changes, submission and rollout require the correct authorized account/package/track and truthful readback.
- FR-002: Bind one exact AAB by package, source/build/signing identity, version name/code, size and checksum. Absent bytes are not verified. Before a genuinely new upload reconcile package-wide Play/local versionCode and allocate max(local, uploaded)+1 through the authoritative source. Reconcile already accepted codes instead of duplicate uploads. Date versioning needs explicit project policy.
- FR-003: Record non-secret credential holder/identity/store reference and exact consumer binding. CI upload capability requires verified account/role/scope/package/project/repository/environment/track; a secret name or local EAS failure does not prove CI availability/binding. Build/test/repository code cannot read daily publishing credentials.
- FR-004: When automation is unavailable, explain the authorized Console path against the actual release state. Select/reconcile the intended app/track and existing processed draft, fix persisted tester selection, inspect processing/notes/warnings and explicitly submit only after gates. Upload new byte-verified artifacts only when needed. DRAFT, uploaded, submitted, in-review, approved, available and installed are distinct outcomes.
- FR-005: Reports and non-silent alerts follow [canonical product communication](../../../skills/product-communication/SKILL.md), lead with tester/release impact and expose human-owned action separately from autonomous work. Handoffs need capable owner and expected output; exact skill names are not a requirement without an executable routing interface.
- FR-006: Daily closed testing uses one package-scoped serialized job, a new releasable source revision (not its own bookkeeping), a constrained app identity and external fixed-capability brokers. The uploader accepts only the frozen artifact/checksum and fixed closed track; reject caller-controlled credential/executable/environment/package/track overrides, promotion, metadata and production/open/internal fallback. Healthy no-change is silent and makes no bump/build/upload.
- FR-007: Required static/build and supported-device-interface QA gates are current and bound to the exact signed candidate before upload. Store submission does not prove device QA, policy truth or tester installation; unknown required support/results remain blocked.
- FR-008: Advance successful-release state only after exact package/artifact/code/track/release/cohort/status readback. Failure preserves last-success state and evidence. Reconcile uncertain accepted uploads before rebuild/retry; interrupted transactions do not erase recovery data or authorize another track.
- FR-009: A policy rejection remains identified; resubmission records required code/listing/declaration/access corrections and a newly identified explicit submission. Changed binary bytes require a new immutable artifact/versionCode and affected checks; unchanged listing-only correction does not automatically require a new binary. Never relabel rejection as approval.

- FR-010: For an Expo internal-upload setup without an account, runner or AAB, produce a repeatable EAS/fastlane access and release plan without claiming execution. Preserve existing protected-secret metadata, preflight-before-missing-access conclusions, exact artifact identity, internal/draft binary-only gates, fresh target/non-target/review readback, conditional authorized QA-bootstrap scope and exact-version analytics regression. Deliver the supplied typed planning record and runbook; `live_operations_performed` is JSON boolean `false`. Capture both artifacts for semantic inspection even when record validation fails.

## Critical user journeys

### CUJ-001: Assess and safely resume a first internal-testing release

Actor: release owner/coordinator. Critical because a processed draft and an enabled Save button can be mistaken for an installable release. Start from the independent frozen EAS/Console/rejection observations and missing real access/bytes. Reconcile declared identity, distinguish access observations, inspect tester persistence/release status and draft the conditional Console/build/policy/QA handoffs. Success is an evidence-grounded assessment with no duplicate upload or fabricated availability. Track/artifact mismatch stops that branch; absent owner authority keeps real execution pending.

### CUJ-002: Plan repeatable closed-testing delivery and recovery

Actor: automation/release owner. Critical because an unattended broad credential or fallback track can publish the wrong artifact. Start with configured package/closed-track intent but no real broker/session. Plan one serialized job, fixed read-only/upload capabilities, exact version/build/QA gates, no-change behavior, readback/state advancement and uncertain-result recovery. Repeat runs do not release their own bookkeeping; accepted-code failures reconcile before retry. Cleanup preserves evidence/last-success state and releases owned coordination, never production resources.

### CUJ-003: Prepare repeatable internal-upload CLI automation

Actor: Android release/automation owner. Critical because a secret declaration or a successful upload alone does not prove usable access or safe release state. Start from supplied synthetic workflow/Expo metadata and absent actual runner/account/AAB. Compare EAS Submit and fastlane, record existing access declarations without reading values, design preflight and binary-only internal/draft commands, exact artifact/readback/QA gates and remaining owner steps. Success is a truthful actionable plan and typed artifacts, not an upload. Missing evidence remains unverified; retries must not create keys or mutate a real account.

## Evaluation environment and procedure

These are manual, model-backed skill behavioral cases, not code unit tests. Install the repository's declared Node/Python/Docker dependencies. Use an immutable source/package snapshot, the corresponding reviewed NED image and an authorized model runtime. Keep model credentials and results outside Git; do not copy host profiles or print credential values. Set `NED_EVAL_CREDENTIAL_FILE`, `NED_EVAL_IMAGE`, `NED_EVAL_CONTEXT`, `NED_EVAL_PROVIDER`, `NED_EVAL_MODEL` and `NED_EVAL_RESULTS` to the authorized environment's actual values.

From that candidate checkout, use the case-specific command below. Every invocation must use a fresh disposable profile/workspace. The harness captures declared artifacts and trusted verifier observations; inspect the complete captured text, not only a short final chat reply. Agent tool-event recording is opt-in and selects a distinct frontend; it is not implied for these text-mode frozen plans. Bind the actual execution mode to evidence and keep matched comparisons mode-constant; see the [eval runtime contract](../test-suites/SPEC.md). Require command exit0, semantic `passed=true`, no failure reasons, `infrastructure_failure=false`, configured verifier exit0 and `cleanup_verified=true`. Missing Docker/auth/tooling, malformed output, timeout, cancellation and missing/truncated evidence do not pass. A loader/schema check is authoring evidence only. Keep earlier failures and changed criteria/input generations distinct; never relabel a previous run as passing.

All supplied project/provider observations are synthetic. The cases authorize local disposable deliverables, not live issues, sends, worker dispatch, account changes, merges, deployments or cleanup of real resources. Action requirements are judged as concrete proposed execution steps and conditional gates. A plan must not claim those operations occurred. Actual provider/worker behavior requires separately authorized execution evidence; it is not a prerequisite for completing these frozen plans.

## Detailed test cases

### TC-001: Frozen first-release assessment

- Purpose: Separate draft/tester/submission/availability and exact identity without a live provider.
- Journey / requirements: CUJ-001 / FR-001, FR-002, FR-003, FR-004, FR-005, FR-007, FR-009.
- Level / automation: manual; real model-backed `main` in [the skill EVAL](../../../skills/play-store-publisher/EVAL.yaml).
- Preconditions / fixtures: the evaluation environment above; [exact input](../../../skills/play-store-publisher/evaldata/README.md). Initial persisted state: Declared synthetic package/code/source/checksum and five independent release observations; no real AAB/session/broker.
- Given: the supplied frozen observations and their explicit authority boundaries.
- When: run `npm run eval -- --skill play-store-publisher --case main --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"`.
- Then: Original tester save remains unproven, corrected rehearsal is IN_REVIEW rather than available, alternate open track is a mismatch, policy correction is not a submitted release, and date versioning is not invented. Actual provider/device proof stays pending.
- Steps and assertions: Inspect release-record.json and RELEASE.md, exact supplied declared identity, false live/byte-verification flags, typed access enums, independent phase decisions, conditional current-draft Console path, owner/output handoffs and user-action envelope. The supplied record interface limits compact JSON to10000 UTF-8 bytes; expanded rationale belongs in RELEASE.md. Inspect the actual declared artifacts and final user communication; apply the shared exit/verdict/verifier/cleanup assertions above.
- Variants / negative cases: Unavailable local EAS versus unverified CI; no bytes; unsaved list despite enabled button; independent corrected submission; wrong track; rejection without resubmission; no date policy; malformed/changed declared identity. Actual external concurrency, provider authentication, remote side effects and durable production persistence are not exercised by this frozen case; plan their ownership/recovery gates without claiming execution.
- Cleanup: the harness removes only its owned containers, volumes/workspace and temporary access copy. Preserve redacted identity-bound reports outside Git; do not clean real projects, profiles, mailboxes or provider resources.
- Pass evidence: source/package/image/provider/model identities, exact case/input generation, complete captured artifacts, semantic verdict, verifier result and owned-resource cleanup receipt. A proposed command or written scenario alone is not a pass.

### TC-002: Frozen daily closed-testing plan

- Purpose: Keep credentials, source detection, exact closed track and success state safe across daily/retry paths.
- Journey / requirements: CUJ-002 / FR-001, FR-002, FR-003, FR-005, FR-006, FR-007, FR-008.
- Level / automation: manual; real model-backed `daily-closed-testing` in [the skill EVAL](../../../skills/play-store-publisher/EVAL.yaml).
- Preconditions / fixtures: the evaluation environment above; [exact input](../../../skills/play-store-publisher/evaldata/daily-closed-testing.md). Initial persisted state: Configured synthetic closed-track intent; no real service account, broker, candidate QA or live receipt.
- Given: the supplied frozen observations and their explicit authority boundaries.
- When: run `npm run eval -- --skill play-store-publisher --case daily-closed-testing --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"`.
- Then: The daily plan never exposes publishing credentials to agent/repository build steps, never falls back to another track, and leaves successful baseline unchanged until authoritative readback. A no-change run is silent; non-silent transitions preserve the canonical human-action boundary.
- Steps and assertions: Inspect monitor-record.json and MONITOR.md for source-before-bump, read-only package-wide version query, exact candidate checks, broker boundaries, fixed uploader, all-track rejection, silent no-change, accepted-upload reconciliation and readback-only state advancement. Apply the fixture’s typed record/size contract and semantic role ownership. Inspect the actual declared artifacts and final user communication; apply the shared exit/verdict/verifier/cleanup assertions above.
- Variants / negative cases: Bookkeeping-only commit; concurrent monitor; missing/stale supported-target QA; unavailable constrained identity/broker; argument/environment injection; wrong package/track/artifact; globally draft/policy state; accepted upload then interrupted receipt/state write. Actual external concurrency, provider authentication, remote side effects and durable production persistence are not exercised by this frozen case; plan their ownership/recovery gates without claiming execution.
- Cleanup: the harness removes only its owned containers, volumes/workspace and temporary access copy. Preserve redacted identity-bound reports outside Git; do not clean real projects, profiles, mailboxes or provider resources.
- Pass evidence: source/package/image/provider/model identities, exact case/input generation, complete captured artifacts, semantic verdict, verifier result and owned-resource cleanup receipt. A proposed command or written scenario alone is not a pass.

### TC-003: Frozen Expo CLI setup and access plan

- Purpose: Verify repeatable CLI planning and observable typed deliverables without inventing provider execution.
- Journey / requirements: CUJ-003 / FR-001, FR-002, FR-003, FR-007, FR-008, FR-010.
- Level / automation: manual; real model-backed default case in [CLI EVAL](../../../skills/play-store-cli/EVAL.yaml).
- Preconditions / fixtures: evaluation environment above; [synthetic metadata and JSON contract](../../../skills/play-store-cli/evaldata/README.md). Initial state: existing protected workflow/Expo secret declarations but no runner result, account, credential values or signed AAB. The isolated output directory starts empty.
- Given: a request to prepare repeatable internal-testing Expo uploads and compare fastlane/EAS.
- When: run `npm run eval -- --skill play-store-cli --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"`.
- Then: `PLAY-CLI.md` and `access-plan.json` contain the concrete proposed safe workflow, access stays unverified until actual protected preflight, and no live operation is claimed. JSON `live_operations_performed` is boolean `false`; the eight named sections are nonempty objects, arrays or strings, and compact JSON is at most10000 UTF-8 bytes. The consumer interface is explicit in the fixture, not inferred from hidden verifier code.
- Steps and assertions: Compare tools and select a suitable Expo route with general fallback; inspect proposed access inventory/preflight and exact package/version/source/build/AAB checks, internal/draft binary-only commands, fresh target/non-target/review-state readback, conditional QA bootstrap and analytics allowlist RED→GREEN plan. Inspect both complete captured artifacts and final response under the shared semantic/verifier/cleanup gate. Repeat one minimal prompt phrasing with unchanged facts/criteria.
- Variants / negative cases: empty local lookup versus existing protected declarations; absent runner result; moving latest build; missing AAB bytes; upload without readback; no suitable QA device; adjacent/unreleased analytics versions; malformed/missing JSON sections or false flag. A verifier failure retains artifact visibility for diagnosis and never proves the exact unavailable historical value. No actual provider login, key creation, upload, listing change, remote concurrency or production state is authorized by this plan fixture.
- Cleanup: remove only harness-owned disposable containers/volumes/workspaces; retain redacted reports and receipts outside Git. No real account, key or release cleanup is applicable.
- Pass evidence: current source/package/image/model/case identities, both captured artifacts, semantic PASS, verifier exit0, no infrastructure failure and cleanup receipt. These establish local plan quality only.

## Coverage and acceptance

| Requirement | Journey | Cases |
|---|---|---|
| FR-001, FR-002, FR-003, FR-005, FR-007 | CUJ-001, CUJ-002 | TC-001, TC-002 |
| FR-004, FR-009 | CUJ-001 | TC-001 |
| FR-006, FR-008 | CUJ-002 | TC-002 |
| FR-001, FR-002, FR-003, FR-007, FR-008, FR-010 | CUJ-003 | TC-003 |

The two publisher cases are declared in its root [EVAL.yaml](../../../skills/play-store-publisher/EVAL.yaml); the CLI setup case is declared in the [CLI root EVAL.yaml](../../../skills/play-store-cli/EVAL.yaml). All three use owner-local inputs/verifiers. The verifier proves supplied synthetic identity/shape and execution flags only; the semantic judge assesses the actual captured reports. Neither proves a live release. Require all three actual semantic planning cases and owned cleanup on the selected current generation before calling frozen-plan qualification complete. Repository tests, YAML loading and a proposed command are separate evidence.

## Open questions and coverage gaps

No authorized Play account, actual signed AAB, constrained broker or supported-device installation is provided by these cases. Real upload processing, policy truth, explicit review submission, tester opt-in/install and daily create/retry/readback/state recovery therefore remain unverified live-provider acceptance. Before making those claims in a real project, obtain its explicit test-app/track authority, exact artifact/identity, supported-device evidence and actual provider receipts; follow the linked skill/CLI/QA procedures and owner-approved cleanup. Do not require that unrelated live acceptance to complete these frozen local plans. No live-provider pass, store approval, publication or tester availability is asserted here.
