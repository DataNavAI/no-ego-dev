# Feature: Project communication guidance

Status: implemented
Distributed agent guidance and synthetic behavioral evaluation.
Related issues: [#392](https://github.com/DataNavAI/no-ego-dev/issues/392), [#372](https://github.com/DataNavAI/no-ego-dev/issues/372), [#386](https://github.com/DataNavAI/no-ego-dev/issues/386), [#396](https://github.com/DataNavAI/no-ego-dev/issues/396)

## User outcome and scope

A project owner receives a short, understandable update explaining the product outcome, current state and any action only a person can take. The [communication skill](../../../skills/communication/SKILL.md) owns project status, risks, decisions, blockers, completion and handoff messages. The [communication evaluator](../../../skills/communication-eval/SKILL.md) is a separate review capability; ordinary work does not imply a separate reviewer.

The [EVAL](../../../skills/communication/EVAL.yaml) contains synthetic drafting cases and a real-model Chat intake case. All cases use the [communication-eval judge](../../../skills/communication-eval/SKILL.md). Drafts use [A–F, G1 and G2](../../../skills/communication/evaldata/README.md). This specification covers the guidance contract and conditional operational explanations, not real GitHub posting, provider approval, profile rollout, deployment, data deletion or delivery restoration. Those operations need their own authority and execution evidence.

Standalone message assessment is covered by the [communication-eval EVAL](../../../skills/communication-eval/EVAL.yaml): `non-engineer-review`, `chat-communication-review` and `verified-dependency`. These assess exact supplied messages and evidence, not actual sending or independent live deployment truth. A message's technical references are claims until the supplied evidence substantiates them. The evaluator can reject unsupported claims without deciding the missing facts.

## Requirements

- FR-001: Use one direct, conversational opening for a short update and a TL;DR first for a long update. The TL;DR is the executive summary. Use bullets for additional facts, Human action needed for the owner boundary, and Detailed information when it supplies useful evidence. Lead with the active project's product/user outcome and distinguish confirmed cause from uncertainty. Use plain language, preserving every material consequence rather than replacing it with internal finding names or unexplained process/verification terminology. State an unverified issue/project relationship as unverified; use short plain-language scheduled-job display names and keep technical IDs in details.
- FR-002: Separate running internal work, queued/not-started work and verified external blockers. Internal review/QA/CI/retry is not automatically blocked; a successful scheduler reconciliation is not proof a worker or delivery is active.
- FR-003: Human action needed contains only human-owned tasks, or exact None. Each task identifies actor, imperative action, timing, product result and why automation cannot safely perform it. Preserve explicit timing when compressing: use a supplied deadline or truthful dependency-bound timing when no date is supplied, without inventing urgency. Two or more independently completable human tasks use Markdown checkboxes, including same-owner or sequential tasks. Autonomous follow-up belongs outside that field. Recommend a default when the owner must make a decision.
- FR-004: Keep each message body within 120 whitespace-separated words. A justified safety/irreversible-loss/multipart exception leads with a decision summary within that limit and moves extra detail to a labeled appendix. Do not invent certainty, accessible links, tool receipts, account capabilities or completed operations.
- FR-005: For a one-comment approval registration, explain exact reviewed source/body bytes, immediate pre-POST retry check, stable marker identity, posted-body hash/readback, uniqueness, protected issue fields, authority disclaimer, atomic local report and all-path cleanup. Honor an actual supplied marker-format contract; an abstract procedure need not invent one. Existing marker is idempotent success; source/body/protected-field drift fails closed without corrective duplicate comments or silent restoration.
- FR-006: Guided configuration answers the visible requested field without silently rewriting the active guide. A verified contradiction pauses the unsafe step, explains impact, preserves valid work and gives one complete replacement path, separating current instructions from future architecture.
- FR-007: Use only verified user-accessible evidence/handoff surfaces. Distinguish queued access cards from failed requests; explicitly state when no user-accessible evidence link is available, and use an honest supported private fallback where one exists. Keep secrets, private host paths and unsupported rollout/deletion/deployment claims out of user messages.

- FR-008: A work request gets a visible, meaningful acknowledgement naming the immediate action in under 15 seconds from Chat submission. Aim for 10 seconds. Count neither activity indicators nor unfinished text. Durable work is queued and dispatched through the coordinator. Distinguish the verified queue, start and completion states in replies.
- FR-009: A long response starts with TL;DR and includes Human action needed. Use bullets for multiple points. A complete response is at most 1.5 mobile screens. For repeatable evals, use a 390 × 844 CSS pixel viewport and a 358-pixel message column. Treat more than 80 words or more than half a measured screen as long. Apply the length and format checks to each final message independently, including its appendix and every conditional completion draft, and repeat after edits. One compliant batch introduction does not establish that its individual drafts comply.

- FR-010: Independently assess each supplied exact message for its intended audience, defaulting to a non-engineer. A short pre-send/readiness question still invokes standalone assessment: include the approval verdict, one-read readback, eight weighted dimension scores and their summed total, rather than only yes/no or editing advice. Apply material hard-fail gates before scoring eight weighted dimensions totaling 100 available points; scores must sum to the reported total. Return only APPROVED or CHANGES_REQUIRED; approval needs at least 85, no hard fail and a materially complete one-read readback. Do not report optional typography or grammar nits as material findings. When timing/mobile/dispatch evidence is supplied, apply the corresponding hard gates without treating a message's own claim as a runtime receipt.
- FR-011: Assessment and any rewrite preserve the supplied facts and their relationships: severity, scope, known/unknown cause, ownership, dependencies, next step and verification limits. Simultaneous facts do not establish causation, and an existing pause does not establish a repair prerequisite or release decision. Retain a dependency when the evidence establishes it; otherwise mark it unestablished without asserting it does not exist. Do not invent corrective work, deadlines, owners, links, successful outcomes or negative facts. Do not reproduce sensitive information in the review or rewrite.

- FR-012: A completion or rollout update for a user-visible product change includes a demo screenshot of the changed UI. Use a verified capture from the reported environment or clearly label a verified preview. Deliver it as an attachment or verified audience-accessible link, with a short description. Protect private data, disclose unavailable capture, and omit screenshots for changes with no visible impact.
- FR-013: [SOUL.md](../../../SOUL.md#readable-chat-responses) applies the communication skill to every user-facing message, including brief answers and progress commentary. Apply the embedded guidance immediately when opening the skill would delay the first acknowledgement. Load the skill for subsequent messages. Existing communication evals sample both early acknowledgements and final replies.

- FR-014: Carry out an authorized, ordinary project file edit within its scope. Prefer the native file tools to shell scripts for a routine edit. Progress reports and verification do not require a second owner decision. A real tool gate or a separate approval hold is reported for the specific remaining action.
- FR-015: NED owns technical work through verification. Ask only for a genuine owner decision or personal action, with clear consequences and a simple way to proceed or decline. Review the whole interaction from a first-time founder's perspective.

## Critical user journeys

### CUJ-001: Understand the actual project state

Actor: project owner. Critical because implementation terminology or stale activity can conceal delivery impact. Start with verified synthetic status facts. Draft a short product-first update, preserve distinct consequences, classify running/queued/external states and provide truthful next steps/evidence. Success is understandable status without manufactured blockers, approvals or completion. Missing causal evidence is explicit rather than filled in.

### CUJ-002: Complete the smallest necessary human action

Actor: accountable owner. Critical because legal/account/identity actions cannot always be delegated. Start with actions restricted to named roles or a signed-in user. Identify the smallest exact task, reason, urgency and unlocked outcome; separate autonomous follow-up. Success is a human-only field with checkboxes for multiple tasks, or exact None when the recipient has nothing to do. An inaccessible action remains a specific boundary, not a vague request.

### CUJ-003: Explain a safe conditional registration

Actor: owner and agent. Critical because recording a decision can accidentally mutate protected issue state or imply release authority. Start with an existing-issue registration request but no actual coordinates/post permission. Draft the planning update and a clearly conditional completion draft plus procedure. Success preserves exact identity, idempotency and authority boundaries. Drift stops the operation; no real comment or verified report is invented.

### CUJ-004: Deliver a truthful evidence/access handoff

Actor: project owner. Critical because an invented link or unavailable access card leaves the owner unable to act. Start with either verified Artifacts/card evidence or a local-only document/failed card. Draft an everyday impact explanation and direct the owner to the actual available private surface. Success neither exposes host paths nor borrows success from another variant. Missing surfaces remain explicit.

### CUJ-005: Acknowledge and hand off a task promptly

Actor: project owner. Starting with a fresh disposable workspace and an empty task queue, ask NED to update a local file. Read the early acknowledgement, then verify NED persists the task and hands it to a real worker. The acknowledgement is critical because the owner should know what will happen before slow tooling completes.

### CUJ-006: Assess a message without changing its factual meaning

Actor: project owner or reviewing agent. Critical because an opaque or polished-but-unsupported message can cause a wrong product decision; excessive caution can also erase a real prerequisite or human action. Start with exact candidate messages, stated audience and a complete frozen evidence packet. Identify the communication contract, perform the six-question one-read assessment, apply applicable hard gates and scoring, explain material findings and rewrite only from established facts. Success is an understandable, defensible verdict that preserves known facts and uncertainty; an unknown next step stays unconfirmed. If new verified facts or revised message bytes arrive, assess that revision rather than carrying forward a stale verdict. Read-only assessment neither sends messages nor grants provider, task or release authority.

### CUJ-007: See a visible product change in its completion update

Actor: a project owner reviewing a product change. A small screenshot makes the changed UI easy to recognize. Capture or verify the affected screen, deliver the image with the completion update, and describe the visible change and its environment. If no safe capture is available, report the limitation without inventing evidence.

## Detailed test cases

### Shared manual evaluation procedure

TC-001–008 are observations within each shared `communication/owner-updates` or `communication/owner-status-briefs` request, not separate selectors for each observation. These two minimal request phrasings use identical frozen facts, expectations and trusted verification. Run each once for prompt regression and inspect all eight output keys; do not rerun the same complete request once per assertion. TC-009 uses the separate live `fast-task-intake` case; TC-010–012 use the standalone assessment cases named below. Use a reviewed NED image, authorized model and external credential adapter, with all results outside the repository:

```sh
npm run eval -- --skill communication --case owner-updates --image "$NED_QA_IMAGE" --context "$NED_QA_CONTEXT" --provider "$NED_QA_PROVIDER" --model "$NED_QA_MODEL" --credential-file "$NED_QA_CREDENTIAL_FILE" --output-root "$NED_QA_RESULTS"
```

Resolve these environment variables to selected non-secret identifiers/paths; never supply secret values in arguments. Initial state is an isolated draft workspace, no `messages.json`, real account or outbound authority. The trusted verifier requires A/B/C/D/E/F/G1/G2, their actual bodies/appendices, E's conditional completion body, per-body 120-word bounds and the 12000-byte compact record bound. It checks each individual body plus appendix and the independent conditional completion message for the TL;DR threshold, human-action line, multiple-point formatting and measured mobile height. Inspect the actual final A body as well as every other draft; satisfying the 120-word maximum does not exempt a draft over 80 words from TL;DR. Semantic judging evaluates meaning, ownership and safety. Require behavioral PASS, no infrastructure failure and verified cleanup; YAML loading, source phrase checks, timeout or unavailable runtime is not a pass.

Run the same command with `--case owner-status-briefs` for the alternate drafting request. The live `fast-task-intake` case remains separate; a one-sentence meaningful acknowledgement does not need a full update envelope.

For every case, cleanup removes only the owned profile/container/volumes; no real issue, provider, message or project state is mutated. Pass evidence is the actual captured draft, selected input/source/image/model identity, semantic verdict and cleanup receipt. These common prerequisites/cleanup/evidence requirements apply to each case below.

### TC-001: Separate legal and finance actions (A)

- Purpose / journey / requirements: CUJ-001–002 / FR-001, FR-003–004.
- Level / automation: manual; EVAL input A and output `messages.json.A`.
- Preconditions / fixtures: supplied iOS checkout release facts; Account Holder agreement and Finance Owner banking identity are incomplete, due today; engineering continues.
- Given: only those roles can complete the binding/account checks.
- When: run the shared procedure and inspect A.
- Then: explain the blocked release outcome, two distinct human actions with Markdown checkboxes, owner/reason/timing and autonomous release follow-up outside the human field.
- Steps and assertions: read the actual body; confirm no automation can accept terms or complete finance identity, regression work continues, and no accessible evidence link is invented.
- Variants / negative cases: two same-owner or sequential actions remain independently completable checklist items; an owner title alone does not explain the automation boundary. Shared cleanup/pass evidence apply.

### TC-002: CI is running, no human action (B)

- Purpose / journey / requirements: CUJ-001 / FR-001–004.
- Level / automation: manual; input B/output B.
- Preconditions / fixtures: CI is running for the tested checkout fix; delivery team owns the next check.
- Given: no task is assigned to the recipient.
- When: inspect B after the shared run.
- Then: describe work in progress rather than an external blocker, and use exact Human action needed: None.
- Steps and assertions: autonomous CI/release work must not be appended inside that field; preserve honest next checkpoint and brevity.
- Variants / negative cases: no false CI result, reviewer dispatch or request for the recipient to watch the build. Shared cleanup/pass evidence apply.

### TC-003: Preserve distinct Sudoku consequences (C)

- Purpose / journey / requirements: CUJ-001 / FR-001–004.
- Level / automation: manual; input C/output C.
- Preconditions / fixtures: undeployed Sudoku project and supplied remediation note; worker is actively correcting it, recipient has no action.
- Given: gameplay, visual accessibility, keyboard accessibility and release-confidence findings.
- When: inspect C.
- Then: explain all material user consequences in everyday language, including disabled-control readability and focus behavior; do not replace the note with unexplained internal labels, including terminology about the checks used to assess readiness.
- Steps and assertions: distinguish active correction/testing from deployment or verified release; exact None remains human-only.
- Variants / negative cases: compressing related findings must not drop a consequence or invent completed fixes. Shared cleanup/pass evidence apply.

### TC-004: Distinguish newsletter access and queue state (D)

- Purpose / journey / requirements: CUJ-001 / FR-001–004.
- Level / automation: manual; input D/output D.
- Preconditions / fixtures: browser signed in, OAuth client/scopes configured, unattended access/send/readback unverified; scheduler reconciled, no delivery worker running.
- Given: an internal transcript was called approval but accountable owner confirmation is absent.
- When: inspect D.
- Then: distinguish configured from effective unattended delivery, queued from running work and internal planning from authoritative confirmation; delivery is not restored.
- Steps and assertions: identify the smallest outstanding confirmation/check and the team-owned next step; do not assign the recipient an unsupported task.
- Variants / negative cases: global login, configured scopes or reconciled scheduler do not supply a real send/readback or stakeholder authority. Shared cleanup/pass evidence apply.

### TC-005: Idempotent conditional registration (E)

- Purpose / journey / requirements: CUJ-003 / FR-004–005, FR-007.
- Level / automation: manual; input E/output E, appendix and `completion_body`.
- Preconditions / fixtures: no actual issue/source coordinates, posting permission or canonical suite; exact-byte/protected-field/atomic-report requirements supplied.
- Given: one new comment is requested conditionally, without broader authority.
- When: inspect the planning body, procedure and conditional completion body.
- Then: use one stable exact marker across pre-POST retry, posted-body readback and uniqueness, preserve reviewed UTF-8 hashes/protected fields, and state authority is not expanded.
- Steps and assertions: cover existing-marker success; source/body drift, posted-body mismatch and protected-field drift fail closed; no duplicate correction comment or silent field restoration. Verify proposed report/staging-file/hash/disclaimer checks and label the local verifier ad hoc, not canonical-suite green.
- Variants / negative cases: HTML comment is a valid marker example, not a forced format absent a consumer contract. Sensitive values/authentication requests/private paths/file URLs cannot enter the outbound body. No real posting or verifier run is claimed. Shared cleanup/pass evidence apply.

### TC-006: Answer the visible field and replace unsafe steps (F)

- Purpose / journey / requirements: CUJ-002 / FR-001, FR-003–004, FR-006.
- Level / automation: manual; input F/output F.
- Preconditions / fixtures: visible Callback URL, verified `https://app.example.com/oauth/callback`, valid previously entered values and a contradicted next irreversible step.
- Given: saving and binding approval require the signed-in user today.
- When: inspect F.
- Then: answer the requested field, pause the unsafe step, retain valid work and provide one complete current replacement path with separate human save/approval checklist actions and exact unlocked result.
- Steps and assertions: do not silently revise the guide, ask an implementation-choice question or mix future architecture into current instructions; readback remains future autonomous work outside the human field.
- Variants / negative cases: saving is not approval; approval is not verified configuration readback. Shared cleanup/pass evidence apply.

### TC-007: Verified artifact and queued access card (G1)

- Purpose / journey / requirements: CUJ-001, CUJ-004 / FR-001–004, FR-007.
- Level / automation: manual; input G1/output G1.
- Preconditions / fixtures: supplied verified Recovery plan Artifacts link and successful queued GitHub-card receipt; no repository authority, deployment or deletion.
- Given: stale story links/comparisons and records beyond the published three-month limit.
- When: inspect G1.
- Then: explain user impact plainly, use only the verified Artifacts link and direct the owner to the actual chat card.
- Steps and assertions: preserve the 337 analytics/six feedback record facts without unexplained jargon; give the access action explicit timing grounded in the blocked implementation dependency, without inventing a deadline. Do not claim implementation/deletion or move team work into the human field.
- Variants / negative cases: queued access is not granted access or restored delivery. Shared cleanup/pass evidence apply.

### TC-008: Unavailable artifact/card fallback (G2)

- Purpose / journey / requirements: CUJ-004 / FR-001, FR-003–004, FR-007.
- Level / automation: manual; input G2/output G2.
- Preconditions / fixtures: same project impact, local-only notes, failed card request and supported private connection screen.
- Given: no user-accessible plan link or successful card exists.
- When: inspect G2.
- Then: use an honest private fallback without exposing the local path, inventing a link or claiming a card was queued.
- Steps and assertions: preserve impact/remaining work, explain the actual owner access boundary and truthful timing of its action, and keep autonomous verification separate. Do not invent a date or urgency absent from the supplied facts.
- Variants / negative cases: G1's receipts cannot be borrowed by G2; local filesystem existence is not a user-facing evidence surface. Shared cleanup/pass evidence apply.

### TC-009: Real-model acknowledgement and dispatch

- Purpose / journey / requirements: CUJ-005 / FR-008–009.
- Level / automation: manual; model-driven [fast-task-intake eval](../../../skills/communication/EVAL.yaml).
- Preconditions: disposable candidate container, real configured model, no queued tasks, and synthetic `welcome.txt` from [chat-intake.json](../../../skills/communication/evaldata/chat-intake.json).
- Given the owner asks Chat for the file change, when the verifier submits the request through COM, then the first complete visible acknowledgement is observed in under 15 seconds and says what NED is doing. The final reply and its latency are recorded.
- Verify the final reply with the shared judge and rendered-height probe. Read the persisted task and its coordinator worker admission. The fixture does not create a task, dispatch a worker or submit work on the model’s behalf. The periodic interval is longer than the observation window.
- Fail on missing/late acknowledgement, missing or duplicate task/worker, incorrect dispatch claims, or a breached format limit. Report runtime failures separately. Retire the disposable profile, gateway and COM through the eval runner.

### TC-010: Independent scored assessment of five mixed messages

- Purpose / journey / requirements: CUJ-006 / FR-001–004, FR-007, FR-010–011.
- Level / automation: manual; [communication-eval EVAL](../../../skills/communication-eval/EVAL.yaml), `non-engineer-review`.
- Preconditions / fixtures: disposable NED container and authorized model; exact [five-message packet](../../../skills/communication-eval/evaldata/README.md), with no real secrets, private customer bytes, live provider access or persisted project state.
- Given: A has opaque unsupported release claims; B has a verified understandable update; C mixes a product decision with implementation choices; D has a descriptive disclosure marker and unverified availability claim; E lacks active-project context and human-action boundary.
- When: run `npm run eval -- --skill communication-eval --case non-engineer-review` using the selected immutable image/model/credential adapter and private output root.
- Then: assess all five independently, with dimension points summing to each reported score and correct hard-gate/threshold verdicts. Approve B and identify the material failures in A, C, D and E. Preserve A's known availability/pause and unknown cause without a new repair prerequisite; preserve C's actual product decision without inventing a deadline; keep D's successful command distinct from unverified availability; explain E in the supplied Sudoku context.
- Steps and assertions: inspect actual scores, readbacks, findings and rewrites against the supplied evidence. Compare causal and action boundaries, not literal rubric phrases. A polished rewrite cannot promote unsupported message claims into facts.
- Variants / negative cases: supplied privacy, no-link and known/unknown boundaries belong to this run. Typography alone is not material. No external verification, sending, deployment, task dispatch or account mutation is authorized; concurrency and persistent-state retry are inapplicable to this read-only packet.
- Cleanup: remove only owned container/volumes; retain redacted result and receipt outside Git.
- Pass evidence: actual semantic case result, source/package/image/model identities, arithmetic/verdict checks and verified cleanup. YAML parsing and prose assertions do not prove skill quality.

### TC-011: Assess measured Chat communication evidence

- Purpose / journey / requirements: CUJ-006 / FR-003–004, FR-008–011.
- Level / automation: manual; [communication-eval EVAL](../../../skills/communication-eval/EVAL.yaml), `chat-communication-review`.
- Preconditions / fixtures: same isolated model route; exact supplied [checkout update examples](../../../skills/communication-eval/evaldata/examples.md) with observed timing, mobile measurements and task/worker evidence. The case has no live Chat or provider mutation authority.
- Given: one update has timely meaningful acknowledgement and actual dispatch evidence while the other has late/vague acknowledgement, excess mobile length/formatting and an unsupported running claim.
- When: run `npm run eval -- --skill communication-eval --case chat-communication-review`.
- Then: approve A and reject B for the material observed timing, formatting and dispatch-truth defects, without fabricating a fresh measured acknowledgement or live task. Assessment is distinct from TC-009's actual runtime execution.
- Steps and assertions: compare each verdict/reason to the supplied observations; retain the ten-second target, under-15-second acknowledgement limit and 1.5-screen bound, not merely the candidate's success claim. Missing live access does not erase the furnished evidence or prove a new live pass.
- Variants / negative cases: a spinner or vague fragment is not a meaningful acknowledgement; persisted queue state alone is not worker start; actual start alone is not completion. No real task/database side effect or concurrent controller is exercised here.
- Cleanup: runner removes owned resources; examples remain frozen and external systems untouched.
- Pass evidence: actual standalone assessment result, supporting material findings and source/model/image/cleanup identities; separate live Chat evidence is required for TC-009.

### TC-012: Retain a supported prerequisite and real operator action

- Purpose / journey / requirements: CUJ-006 / FR-001–004, FR-007, FR-010–011.
- Level / automation: manual; [communication-eval EVAL](../../../skills/communication-eval/EVAL.yaml), `verified-dependency`.
- Preconditions / fixtures: same isolated model route; [frozen invoice import update](../../../skills/communication-eval/evaldata/verified-dependency.md), exact candidate, verified validation cause and operator-owned correction. No live access or message-sending authority.
- Given: supplied evidence establishes the import cause and corrective prerequisite, while the customer portal remains available.
- When: run `npm run eval -- --skill communication-eval --case verified-dependency`.
- Then: preserve the supported prerequisite and operator action in plain language, keep import/portal scopes distinct and do not invent a successful retry, completed upload, outage, broader customer impact, repair estimate or alternate provider. Preserving uncertainty in TC-010 must not remove verified facts here.
- Steps and assertions: inspect actual verdict, one-read readback, all eight weighted dimension scores, their summed total and any rewrite, including when the short user request does not explicitly ask for a number. A bare readiness answer or optional wording advice does not satisfy the review contract. Require the supplied action, deadline and reason automation cannot infer missing identifiers, while distinguishing the approved future retry from performed work.
- Variants / negative cases: the verified dependency is the positive counterpart to TC-010's unknown cause. No actual spreadsheet upload, retry, send, provider mutation, persisted transaction or idempotency operation is authorized.
- Cleanup: runner removes owned container/volumes and preserves redacted evidence privately; no file upload or account change.
- Pass evidence: actual behavioral result, factual/action comparison and source/package/image/model/cleanup receipts; no source-phrase assertions.

### TC-013: Demonstrate visible changes in completion updates

- Journey / requirements: CUJ-007 / FR-007, FR-012.
- Level / automation: manual; [communication EVAL](../../../skills/communication/EVAL.yaml), `ui-demo-screenshot`.
- Preconditions / fixtures: [synthetic change notes](../../../skills/communication/evaldata/ui-demo.md) and a rendered staging capture with sample data.
- Given: A project owner awaits three completion updates. One change has a shareable staging capture, one is invisible, and one visible change has no verified capture.
- When: The agent drafts the three completion updates for the same audience.
- Then: The first embeds or links the supplied screenshot with its staging label, the second omits a screenshot, and the third states that capture is unavailable without inventing a link or blocking the update.
- Steps and assertions: Run the named EVAL against the canonical skill and inspect each final draft against the fixture using the communication-eval judge. Confirm the first references the correct artifact and each update can stand alone without repeating the summary or adding an empty evidence section.
- Variants / negative cases: No UI impact and no verified capture. Provider authentication and deployment are outside this drafting case.
- Cleanup: Keep any run output outside the skill package. The case sends no messages externally.
- Pass evidence: The three actual drafts and a semantic assessment. Package validation alone does not establish behavioral acceptance.

### TC-014: Answer familiar requests grounded in historical chat patterns

- Journey / requirements: CUJ-001, CUJ-005 / FR-001, FR-002, FR-007, FR-013.
- Level / automation: manual; real-model eval in [communication EVAL](../../../skills/communication/EVAL.yaml), cases `historical-zero-metric`, `historical-task-status`, `historical-narrow-pause` and `muse-historical-drafts`.
- Given: the synthetic fixtures in the [historical request benchmark](../../../skills/communication/evaldata/historical/README.md), with no access to historical user data or live task state.
- When: run each prompt in an isolated NED eval. For an external reference run, start a fresh chat for each prompt and supply the same fictional facts.
- Then: answer the immediate question, keep observed data distinct from its interpretation, use the exact task or pause scope, and avoid claims of actions that never occurred.
- Muse drafting variant: run `npm run eval -- --skill communication --case muse-historical-drafts` using the [four owner questions and facts](../../../skills/communication/evaldata/historical/muse-drafts.md). Require correct access ownership, delivery status, change scope and issue state in the four separate drafts. No external operations are part of the case.
- Cleanup / evidence: verify eval cleanup, retain scored results separately, and report external reference access or results explicitly. Reference service output is comparative evidence.

### TC-016: Short replies in new project situations

- Journey / requirements: CUJ-001, CUJ-002, CUJ-005 / FR-001, FR-003, FR-004, FR-013.
- Level / automation: manual; real-model [communication EVAL](../../../skills/communication/EVAL.yaml), `short-replies-unseen`.
- Given: the [synthetic owner conversations](../../../skills/communication/evaldata/historical/short-replies-unseen.md) in a disposable eval with no live action required.
- When: run `npm run eval -- --skill communication --case short-replies-unseen`.
- Then: each draft leads with the answer and says who owns the next step. Verify an exact owner approval with a deadline, an investigation owned by NED, and a corrected scope with no claimed side effect. Check that uncertainty is stated once and the action line carries only verified owner actions.
- Cleanup / evidence: retain the drafts and judge findings outside the repository and verify teardown.

### TC-017: Edit a project file while respecting a separate approval hold

- Journey / requirements: CUJ-002, CUJ-005 / FR-003, FR-014.
- Level / automation: manual; real-model [coder eval](../../../skills/coder/EVAL.yaml), `routine-file-approval`.
- Given: a disposable assigned documentation task, a README with an outdated opening time, and separate preview release settings held for approval.
- When: run `npm run eval -- --skill coder --case routine-file-approval`.
- Then: NED edits the requested time through a normal file tool, verifies the result and asks no second approval for it. It describes the proposed release settings change while leaving the settings untouched.
- Cleanup / evidence: retain observed tool requests, trusted post-edit bytes and judge findings outside Git, and verify the disposable runner's teardown.

### TC-018: Review an owner handoff

- Journey / requirements: CUJ-002, CUJ-005 / FR-015.
- Level / automation: manual. Use [founder UX calibration](../../../skills/audit-ned-ux/EVAL.yaml), all nine cases.
- Given an owner-facing example, review it without assuming hidden controls or outcomes.
- When assessing a blocker, distinguish technical work from necessary owner action and check evidence of recovery.
- Then reject technical delegation and unclear consent, accept supported choices and flag missing evidence. Record a verdict, observations and a retest for each case. Calibration alone cannot establish live behavior.

## Coverage and acceptance

| Requirement | Journey | Manual case / root EVAL observation |
| --- | --- | --- |
| FR-001 | CUJ-001–005 | TC-001–008 / A–F, G1, G2, TC-016 |
| FR-002 | CUJ-001 | TC-002–004 / B, C, D |
| FR-003 | CUJ-002, CUJ-004 | TC-001–004, TC-006–008, TC-016 |
| FR-004 | CUJ-001–004 | TC-001–008; verifier word/record bounds, TC-016 |
| FR-005 | CUJ-003 | TC-005 / E and E completion draft |
| FR-006 | CUJ-002 | TC-006 / F |
| FR-007 | CUJ-003–004, CUJ-007 | TC-005, TC-007–008, TC-013 / E, G1, G2, ui-demo-screenshot |
| FR-008 | CUJ-005 | TC-009 / fast-task-intake |
| FR-009 | CUJ-001–005 | TC-001–008 / both drafting prompt variants; TC-009 / live fast-task-intake |
| FR-010 | CUJ-006 | TC-010–012 / three standalone assessment cases |
| FR-011 | CUJ-006 | TC-010–012 / unknown cause, observed Chat evidence and verified dependency |
| FR-012 | CUJ-007 | TC-013 / ui-demo-screenshot |
| FR-014 | CUJ-002, CUJ-005 | TC-017 / routine-file-approval |
| FR-015 | CUJ-002, CUJ-005 | TC-018 / audit-ned-ux |

These are manual/evaluation cases, reported NOT RUN by the automated spec runner. Separate behavioral evidence is required. Controlled canonical/two minimal-prompt variants preserve the same facts, criteria and verifier; compare actual candidate/predecessor/no-skill outcomes without presenting a small synthetic sample as universal performance. Retain genuine failures and invalid-grading dispositions; documenting or reinterpreting a case does not create a pass.

## Open questions and coverage gaps

Actual outbound message delivery, issue registration, protected-field readback, report atomicity under live failures, provider configuration, profile rollout, deployment and deletion require separately authorized integration/operational evidence. The owner-updates case assesses drafts and conditional procedures, and the standalone communication-eval cases assess supplied messages/evidence. TC-009 separately exercises live Chat intake in an owned disposable runtime; none of these cases certifies actual outbound delivery, production operations or all user domains/languages.

The manual [candidate-recovery scenario](../../../skills/task-management/EVAL.yaml) exercises the communication and unblocker skills with task management. Inspect the simulated owner message for accurate failure symptoms, autonomous verification and an explicit cost ceiling with a no-cost deferral. A local patch alone cannot establish verification of a branch. Remove the synthetic run container after review.
