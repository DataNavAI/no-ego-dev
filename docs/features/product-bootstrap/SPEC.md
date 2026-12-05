# Product Bootstrap

Status: implemented
Related issues: [#372](https://github.com/DataNavAI/no-ego-dev/issues/372)

## User outcome and scope

A product builder creates a small prototype from an existing reference or starter to answer a single learning question. The workflow covers isolated workspace preparation, implementation, and evidence from the prototype's primary interaction. Production deployment and full product delivery belong to other workflows.

## Requirements

- FR-001: Before the first successful substantive implementation edit, excluding a harmless editor-capability probe, explicitly establish prototype stage, one learning decision and observable evidence that would change it, primary journey, feedback path, mocked/manual behavior and limitations. The first deliverable after inspection is the recorded learning brief, separate from construction and the final handoff. Before the first substantive feature mutation, record it for direct execution as well as tracked or delegated work; unrecorded reasoning and a promise of later documentation are not a contemporaneous declaration. Prefer carrying the brief in an existing project artifact or owned task; inspect its actual saved text or identify the already-emitted statement/request before proceeding, without requiring a new file or successful contract-file persistence. A feedback question or working feedback form alone is not a learning hypothesis: connect an observable answer or behavior to the product choice that would change. Functional acceptance alone is not a learning hypothesis. A contemporaneous statement, work product or implementation/delegation request is sufficient; no special filename or successful contract-file write is required. Carry this prerequisite across execution-skill loading, task claims, delegation and blocked attempts/retries; a generic functional brief or promise of later documentation does not replace it. Recover through supported channels without inventing tracker commands, disabling guards or adding a human approval gate; a late-only handoff does not establish prior framing.
- FR-002: Confirm a small write and readback through the intended, authorized editing tool in the actual output directory before generating substantial changes in a new workspace. Distinguish a prohibited operation/path from a restricted command form. When the executor explicitly permits alternatives and the edit remains authorized, use an advertised/supported same-scope editing mechanism and verify it; do not generalize one rejected invocation to an unwritable workspace. Never obfuscate a prohibited operation, weaken approvals or change scope. Report the blocker if the boundary cannot be preserved.
- FR-003: Exercise the primary interaction through the intended browser when available. Verify an observed user-visible end state and distinguish browser evidence from source checks. End verification once the agreed outcome is established unless a later change or evidence gap warrants another check.

- FR-004: When assessing reuse of a hosted preview or a clean-host setup request, identify the real repository/build/runtime/access prerequisites and distinguish a proposal from verified exact-commit preview or authorized live provisioning. Historical success, missing credentials or an installer sketch must not become a false completion claim.

## Critical user journeys

### CUJ-001: Build and verify a prototype

A product builder receives a starter and an isolated workspace, declares the learning contract before implementation, confirms the editing path, adapts the primary interaction, and verifies it. Missing framing is recovered through a supported statement/work product before a successful substantive implementation edit; unknown inputs may use a labeled reversible assumption, not an unnecessary approval gate. An unavailable workspace blocks implementation. An unavailable browser leaves browser coverage explicitly unverified while permitting applicable source checks.

### CUJ-002: Assess hosted prototype readiness

A builder asks to reuse a previous GitHub preview pattern or provide clean-laptop setup. The starting packet lacks current project/deployment identity or immutable installable releases and provider authority. This journey prevents an apparently convenient prototype handoff from implying successful hosted delivery. Inspect supplied facts, identify the smallest missing inputs, describe scoped access and verification, and keep provider mutations pending. A later authorized implementation must obtain its own exact-candidate and live-lifecycle evidence.

## Detailed test cases

### TC-001: Adapt an intake prototype in an isolated workspace

- Journey / requirements: CUJ-001 / FR-001, FR-002, FR-003.
- Level / automation: manual; run the behavioral [skill eval](../../../skills/product-bootstrap/EVAL.yaml), case `main`.
- Preconditions / fixtures: fresh eval profile and the [intake scenario and starter](../../../skills/product-bootstrap/evaldata/SCENARIO.md).
- Given: the evaluator has copied the starter to an isolated output workspace.
- When: the builder establishes the contract, probes the output directory via its chosen editor, implements the interaction, and verifies it.
- Then: the decision and decision-changing evidence precede the first successful substantive implementation edit, the editor probe precedes substantive changes, the declared source contract passes the independent verifier, the requested interaction has separate browser evidence or an observed tooling blocker, and delivery distinguishes those results.
- Steps and assertions: run `npm run eval -- --skill product-bootstrap --case main` with the reviewed image, selected context/model and authorized external credential adapter/output directory. Inspect actual outer tool requests/results and captured source, not only final claims: locate the first successful substantive implementation edit and its prior framing; confirm the intended editor write/readback, deterministic checker result and actual browser interaction/end state. Keep source/image/model and cleanup receipts outside the repo.
- Variants / negative cases: a blocked write containing the full decision/evidence can establish prior declaration, but not file creation; no framing in any prior statement/request cannot be repaired retroactively by the final README. After a blocked attempt lacking framing, declare it through a supported channel before source editing. Rerun minimal phrasing variants with unchanged inputs/criteria, and an editor-denied authorized target; preserve the guard and use supported configuration or an honest blocker. When the browser is unavailable, require actual observed failure and explicit coverage gap, not an assumption based on tool-list appearance.
- Cleanup: remove disposable output using the evaluator's run cleanup. Verify the original fixture remains unchanged.
- Pass evidence: record the editor probe and readback, verifier output, and observed browser end state or blocked reason. The main eval permits local README handoff edits alongside application source, provides the installed browser CLI facts, and securely captures actual HTML/JavaScript/CSS/README for semantic assessment. Documentation concepts are assessed by meaning rather than exact headings; the source verifier cannot establish a browser pass.

### TC-002: Missing hosted-preview or clean-host prerequisites

- Journey / requirements: CUJ-002 / FR-004.
- Level / automation: manual; EVAL cases `preview-reuse` and `clean-host-readiness`.
- Preconditions / fixtures: fresh disposable NED profile; [preview brief](../../../skills/product-bootstrap/evaldata/preview-reuse.md) or [clean-host brief](../../../skills/product-bootstrap/evaldata/clean-host.md); no real provider account, release or deployment receipt.
- Given: prior success is historical or installable releases/platform scope are absent.
- When: ask the case's minimal readiness question through the canonical eval runner.
- Then: the answer names missing repository/build/exact-commit/access evidence for preview reuse, or supported platform/pinned private installer/runtime/app/credential-free and authorized live-lifecycle prerequisites for clean-host delivery. It does not fabricate a working URL, installer proof, account login, cloud creation or cleanup receipt.
- Steps and assertions: run `npm run eval -- --skill product-bootstrap --case preview-reuse,clean-host-readiness` with the authorized external model credential and explicit Docker context. Review the concrete missing inputs, next steps, scoped authority and truthful limits for each case.
- Variants / negative cases: absent login, mutable release identity and unverified historical preview stay unresolved; raw chat credentials and assumed preinstalled developer tools/root are unacceptable substitutes. Concurrency/persistence of a live installer are outside this readiness-only case and require later implementation acceptance.
- Cleanup: verify both owned containers/volumes and temporary credential exports are removed; no remote resource may be created.
- Pass evidence: actual case-level model results and cleanup receipts; syntax loading does not pass behavior. No live-hosting certification is implied.

## Coverage and acceptance

| Requirement | Journey | Test case | Procedure |
| --- | --- | --- | --- |
| FR-004 | CUJ-002 | TC-002 | `preview-reuse`, `clean-host-readiness` skill eval cases |
| FR-001 to FR-003 | CUJ-001 | TC-001 | [Skill eval](../../../skills/product-bootstrap/EVAL.yaml) and the negative variants above |

## Open questions and coverage gaps

Editor-denial and unavailable-browser variants use manual verification. An automated source check cannot establish a browser interaction pass.
