# Feature: Project communication guidance

Status: implemented
Distributed agent guidance and synthetic behavioral evaluation.
Related issues: [#392](https://github.com/DataNavAI/no-ego-dev/issues/392), [#372](https://github.com/DataNavAI/no-ego-dev/issues/372)

## User outcome and scope

A project owner receives a short, understandable update explaining the product outcome, current state and any action only a person can take. The [communication skill](../../../skills/communication/SKILL.md) owns project status, risks, decisions, blockers, completion and handoff messages. The [communication evaluator](../../../skills/communication-eval/SKILL.md) is a separate review capability; ordinary work does not imply a separate reviewer.

The [EVAL](../../../skills/communication/EVAL.yaml) contains a synthetic drafting case and a real-model Chat intake case. Both use the [communication-eval judge](../../../skills/communication-eval/SKILL.md). Drafts use [A–F, G1 and G2](../../../skills/communication/evaldata/README.md). This specification covers the guidance contract and conditional operational explanations, not real GitHub posting, provider approval, profile rollout, deployment, data deletion or delivery restoration. Those operations need their own authority and execution evidence.

## Requirements

- FR-001: Use a natural opening for a short update and a TL;DR first for a long update. Follow with Executive summary, Human action needed and Detailed information as applicable. Lead with the active project's product/user outcome and distinguish confirmed cause from uncertainty. Use plain language, preserving every material consequence rather than replacing it with internal finding names or unexplained process/verification terminology. State an unverified issue/project relationship as unverified; use short plain-language scheduled-job display names and keep technical IDs in details.
- FR-002: Separate running internal work, queued/not-started work and verified external blockers. Internal review/QA/CI/retry is not automatically blocked; a successful scheduler reconciliation is not proof a worker or delivery is active.
- FR-003: Human action needed contains only human-owned tasks, or exact None. Each task identifies actor, imperative action, timing, product result and why automation cannot safely perform it. Preserve explicit timing when compressing: use a supplied deadline or truthful dependency-bound timing when no date is supplied, without inventing urgency. Two or more independently completable human tasks use Markdown checkboxes, including same-owner or sequential tasks. Autonomous follow-up belongs outside that field. Recommend a default when the owner must make a decision.
- FR-004: Keep each message body within 120 whitespace-separated words. A justified safety/irreversible-loss/multipart exception leads with a decision summary within that limit and moves extra detail to a labeled appendix. Do not invent certainty, accessible links, tool receipts, account capabilities or completed operations.
- FR-005: For a one-comment approval registration, explain exact reviewed source/body bytes, immediate pre-POST retry check, stable marker identity, posted-body hash/readback, uniqueness, protected issue fields, authority disclaimer, atomic local report and all-path cleanup. Honor an actual supplied marker-format contract; an abstract procedure need not invent one. Existing marker is idempotent success; source/body/protected-field drift fails closed without corrective duplicate comments or silent restoration.
- FR-006: Guided configuration answers the visible requested field without silently rewriting the active guide. A verified contradiction pauses the unsafe step, explains impact, preserves valid work and gives one complete replacement path, separating current instructions from future architecture.
- FR-007: Use only verified user-accessible evidence/handoff surfaces. Distinguish queued access cards from failed requests; explicitly state when no user-accessible evidence link is available, and use an honest supported private fallback where one exists. Keep secrets, private host paths and unsupported rollout/deletion/deployment claims out of user messages.

- FR-008: A work request gets a visible, meaningful acknowledgement naming the immediate action in under 15 seconds from Chat submission. Aim for 10 seconds. Count neither activity indicators nor unfinished text. Durable work is queued and dispatched through the coordinator. Distinguish the verified queue, start and completion states in replies.
- FR-009: A long response starts with TL;DR and includes Human action needed. Use bullets for multiple points. A complete response is at most 1.5 mobile screens. For repeatable evals, use a 390 × 844 CSS pixel viewport and a 358-pixel message column. Treat more than 80 words or more than half a measured screen as long.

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

## Detailed test cases

### Shared manual evaluation procedure

All cases below are observations within the single root EVAL request, not separate `--case` selectors. Run it once and inspect all eight output keys; do not rerun the same complete request once per assertion. Use a reviewed NED image, authorized model and external credential adapter, with all results outside the repository:

```sh
npm run eval -- --skill communication --image "$NED_QA_IMAGE" --context "$NED_QA_CONTEXT" --provider "$NED_QA_PROVIDER" --model "$NED_QA_MODEL" --credential-file "$NED_QA_CREDENTIAL_FILE" --output-root "$NED_QA_RESULTS"
```

Resolve these environment variables to selected non-secret identifiers/paths; never supply secret values in arguments. Initial state is an isolated draft workspace, no `messages.json`, real account or outbound authority. The trusted verifier requires A/B/C/D/E/F/G1/G2, their actual bodies/appendices, E's conditional completion body, per-body 120-word bounds and the 12000-byte compact record bound. Semantic judging evaluates meaning, ownership and safety. Require behavioral PASS, no infrastructure failure and verified cleanup; YAML loading, source phrase checks, timeout or unavailable runtime is not a pass.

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

## Coverage and acceptance

| Requirement | Journey | Manual case / root EVAL observation |
| --- | --- | --- |
| FR-001 | CUJ-001–004 | TC-001–008 / A–F, G1, G2 |
| FR-002 | CUJ-001 | TC-002–004 / B, C, D |
| FR-003 | CUJ-002, CUJ-004 | TC-001–004, TC-006–008 |
| FR-004 | CUJ-001–004 | TC-001–008; verifier word/record bounds |
| FR-005 | CUJ-003 | TC-005 / E and E completion draft |
| FR-006 | CUJ-002 | TC-006 / F |
| FR-007 | CUJ-003–004 | TC-005, TC-007–008 / E, G1, G2 |
| FR-008 | CUJ-005 | TC-009 / fast-task-intake |
| FR-009 | CUJ-001–005 | TC-001–009 / both eval cases |

These are manual/evaluation cases, reported NOT RUN by the automated spec runner. Separate behavioral evidence is required. Controlled canonical/two minimal-prompt variants preserve the same facts, criteria and verifier; compare actual candidate/predecessor/no-skill outcomes without presenting a small synthetic sample as universal performance. Retain genuine failures and invalid-grading dispositions; documenting or reinterpreting a case does not create a pass.

## Open questions and coverage gaps

Actual outbound message delivery, issue registration, protected-field readback, report atomicity under live failures, provider configuration, profile rollout, deployment and deletion require separately authorized integration/operational evidence. The root EVAL assesses drafts and conditional procedures only; it does not certify those live operations or all user domains/languages.
