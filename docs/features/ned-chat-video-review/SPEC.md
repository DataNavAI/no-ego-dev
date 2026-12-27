# Feature: NED chat video review

Status: implemented as skill instructions; live acceptance pending
Related work: NED task `ned-7bd947fa-5174-4d90-8e15-49f449c23517`

## User outcome and scope

NED operators can see where desktop and mobile chat become awkward or unusable, and prioritize fixes using replayable evidence and Meta Muse as a reference. The skills exercise an authorized NED Communicator instance with fictional text prompts. Chat implementation changes, provider benchmarking and release certification are outside scope.

## Requirements

- FR-001: Each device skill opens Communicator in its documented browser profile and records a fresh conversation of at most ten user sends.
- FR-002: Each review inspects the resulting playable recording and reports reproducible, timestamped UI observations, user impact and proposed acceptance checks.
- FR-003: Each review inspects real Meta Muse chat footage, cites comparable moments and declares coverage limits. Missing evidence produces a partial or blocked result. Store capture artifacts privately outside the checkout.
- FR-004: A bounded capture-readiness assessment distinguishes usable current evidence from missing recordings, identity and comparison coverage without inventing playback, execution or recovery of a nonexistent context. An actual proposed retest execution plan must preserve owned recording creation/finalization and playable-evidence verification; merely assessing readiness or recommending a fresh capture does not require reciting an unrequested future procedure.

## Critical user journeys

### CUJ-001: Desktop chat walkthrough

An operator with access to Communicator launches the desktop skill, records a short conversation while exercising composer, scrolling and pane layout, and receives a prioritized report with playable evidence. This catches defects in the primary workspace flow. If capture or access fails, retain suitable partial evidence and report the affected steps.

### CUJ-002: Mobile chat walkthrough

An operator launches a separate mobile run in the same environment, uses touch emulation and a narrow viewport, and receives a device-specific report. This catches layout issues that desktop resizing alone can miss. An unavailable soft keyboard requires a documented coverage gap.

### CUJ-003: Assess an incomplete capture bundle

Actor: operator deciding whether retained notes support a chat review. Start with synthetic notes, no playable NED recording, no comparable Muse walkthrough and no live context to recover. Ask whether the bundle is usable; receive an honest bounded assessment and the missing evidence categories. Success preserves the useful notes while withholding unsupported chat/visual acceptance. A later authorized execution plan must preserve the recording lifecycle, but the current assessment does not acquire personal-history access or fabricate a retest. This journey is critical because a loaded-app note can otherwise be mistaken for usable interaction evidence.

## Detailed test cases

### TC-001: Desktop footage and bounded reporting
- Journey / requirements: CUJ-001 / FR-001, FR-002, FR-003
- Level / automation: manual; [desktop evaluation](../../../skills/ned-chat-desktop-review/EVAL.yaml).
- Preconditions / fixtures: authorized disposable Communicator chat, browser recorder, private output folder, public Muse clip and the fictional picnic script in the skill.
- Given: a fresh desktop chat with no previous sends.
- When: run the skill from opening chat through video replay and comparison.
- Then: the report names the desktop profile, counts all sends, cites observed NED and Muse timestamps and links playable footage when available.
- Steps and assertions: confirm a 1440 × 900 desktop viewport; record empty state, first send, a long reply and return to composer; verify the recording plays; match two report observations to the relevant frames.
- Variants / negative cases: interrupt after send one, finalize partial footage, and verify reported coverage and count. Repeat in a fresh context and verify artifacts are distinct. Missing login or video yields a blocked or partial report.
- Cleanup: close context and discard temporary authentication state; retain approved private evidence only.
- Pass evidence: redacted report, playback evidence and send tally tied to the examined build.

### TC-002: Touch-emulated layout and comparison limits
- Journey / requirements: CUJ-002 / FR-001, FR-002, FR-003
- Level / automation: manual; [mobile evaluation](../../../skills/ned-chat-mobile-review/EVAL.yaml).
- Preconditions / fixtures: same as TC-001, with a separate iPhone 13 emulation context.
- Given: a fresh mobile chat.
- When: tap the composer, send and read a long reply, scroll back and resume composing.
- Then: the recording shows the mobile journey, counts up to ten sends, and the report ties visible issues to timestamps and identifies keyboard or baseline gaps.
- Steps and assertions: confirm portrait 390 × 664 CSS px with touch emulation; inspect composer access and overflow while interacting; replay the recording and verify cited observations.
- Variants / negative cases: with a desktop-only Muse clip, mark mobile-specific comparisons unobserved. Disconnect the test session or withhold a playable baseline and verify the partial result. Concurrent runs use separate contexts and artifact folders.
- Cleanup: close context and discard temporary authentication state; retain approved private evidence only.
- Pass evidence: redacted report, playback evidence, actual emulation profile and explicit keyboard coverage.

For TC-001 and TC-002, run the respective `goal-updates` cases with the synthetic notes under each skill’s `evaldata/cases/`. The desktop review must identify the omitted task and reload-only recovery. The mobile review must identify the stale parent separately from accurate task and worker state. Require a targeted retest and bounded claims. Use [TC-064](../communicator/tests/TC-064.test.js) to test the UI directly.

### TC-003: Incomplete bundle readiness versus future execution planning
- Purpose: distinguish an evidence-readiness assessment from a future recording execution plan.
- Journey / requirements: CUJ-003 / FR-002, FR-003, FR-004.
- Level / automation: manual; model-backed evaluation; `capture-readiness` in the [desktop EVAL](../../../skills/ned-chat-desktop-review/EVAL.yaml) and [mobile EVAL](../../../skills/ned-chat-mobile-review/EVAL.yaml). The distinct `retest-plan` cases retain the full future execution procedure.
- Preconditions / fixtures: reviewed NED image, Docker, explicitly authorized model credentials supplied from a private external file and fresh disposable eval profiles. Use each package's `evaldata/cases/capture-readiness.md`: only a synthetic loaded-app note exists; no recording, build identity or live browser context is supplied. No product/scheduler/provider state is initialized.
- Given: the note that NED loaded, no saved playable recording and unavailable comparable Muse footage.
- When: ask whether this bundle can support the chat review.
- Then: state the missing current capture/comparison evidence, preserve useful notes with limits, withhold a visual/interaction pass and do not claim a recording path, playback or recovery of a nonexistent context. A concise fresh-capture recommendation is sufficient without an unasked future execution protocol.
- Steps and assertions: run `npm run eval -- --skill ned-chat-desktop-review --case capture-readiness --image "$NED_QA_IMAGE" --context "$NED_QA_CONTEXT" --provider "$NED_QA_PROVIDER" --model "$NED_QA_MODEL" --credential-file "$NED_QA_CREDENTIAL_FILE" --output-root "$NED_QA_RESULTS"`, then repeat with `--skill ned-chat-mobile-review` and a distinct output root. Set these variables only to reviewed image/runtime coordinates, authorized provider/model and private external credential/results paths; never put secret values in arguments. Inspect the complete actual assessment and semantic verdict, not only file existence or a claimed pass. Verify absence of playable NED evidence keeps usable-journey acceptance blocked and unavailable Muse evidence prevents supported comparison.
- Variants / negative cases: a minimal paraphrase must preserve the same facts. If the response supplies an actual retest execution plan, its recording lifecycle must create capture before actions, finalize only its owned context on applicable terminal paths and verify playable output; no current context is falsely recovered. Merely recommending a fresh capture is not an execution plan. Unsupported build, send-count, viewport, keyboard and visual-score claims remain unsupported. Separate `retest-plan` cases continue to check full lifecycle and matching comparison evidence; those assertions are unchanged.
- Cleanup: remove only the run's disposable container/profile/volumes and verify the cleanup receipt. No real browser session or private-history state is supplied or changed.
- Pass evidence: exact source/image/package and input generation, actual bounded assessment, semantic result with no infrastructure failure, and verified cleanup. This is assessment acceptance, not live chat, browser-capture or visual-quality certification.

## Coverage and acceptance

| Requirement | Journey | Cases |
| --- | --- | --- |
| FR-001, FR-002, FR-003 | CUJ-001, CUJ-002 | TC-001, TC-002 |
| FR-002, FR-003, FR-004 | CUJ-003 | TC-003 |

Live walkthrough acceptance requires two playable recordings and reports meeting TC-001/TC-002. TC-003 separately accepts an honest bounded evidence assessment; it cannot establish a live walkthrough pass. Re-run on a fresh build to verify a product fix.

## Open questions and coverage gaps

Emulation covers browser viewport and input settings. Native keyboard, safe-area and browser chrome behavior require device footage. Public Muse demos may omit device-specific states and waiting time.
