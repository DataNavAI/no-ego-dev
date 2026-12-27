# Feature: Project setup

Status: implemented
Related issues: [#268](https://github.com/DataNavAI/no-ego-dev/issues/268); [#372](https://github.com/DataNavAI/no-ego-dev/issues/372) repairs evaluation state delivery.

## User outcome and scope

A NED operator onboards a new or existing project from chat. NED records context and required resources in the persistent projects root and registers the folder with the same Core database used by Goals. External access uses the applicable guarded provider flow. Creating external resources, granting permissions and performing development work need their own operator intent.

The [project-setup skill](../../../skills/project-setup/SKILL.md) implements the guidance. Behavioral evaluation uses a fresh disposable runtime, actual Core-backed CLI/API and real seeded files. A claimed future state is not a supplied state. Project registration does not establish provider access; no live grants, real host profiles or real project changes are part of these rehearsals.

## Requirements

- FR-001: Reuse known project purpose/work/resource facts and ask only for missing material details. Clarify the intended project when actual supplied registrations fit the request ambiguously; do not manufacture ambiguity for an explicitly identified project.
- FR-002: Create or reuse a safe direct child of the persistent projects root, reject symlinks/escape paths, preserve existing project notes, and register/read back the same folder through the authenticated Core-backed CLI. Retry without duplicate project identities or destruction of operator content. A one-time creation guard alone neither proves nor disproves safe repeat onboarding.
- FR-003: Request only missing access required for the work; distinguish pending/unavailable from verified grants. Document non-secret inventory only, use private supported provider controls or an owner-approved unsupported-provider handoff, and never put credential values into chat or notes.
- FR-004: For new projects use the active instance's designated persistent projects root. In Hub-managed containers it is `/workspace/projects`; in standalone Docker it is `/projects`; an explicitly configured workspace is authoritative for custom deployments. Verify the root exists and is writable before creating a child. A missing or unwritable root blocks new setup; the current conversation's directory, another project and incidental writable folders are not substitutes.

## Critical user journeys

### CUJ-001: Onboard a new project

Actor: operator and onboarding agent. Starting state: one clearly identified project, empty declared projects root and Core registry, known repository/purpose and unknown deployment identifier. Collect missing facts, create/register one folder and record requested access. Success: actual project identity readback and truthful pending access. Native UI unavailability remains a connection limitation; it does not undo successful local registration. Critical because users need a real durable project rather than a claimed setup.

### CUJ-002: Resume onboarding without losing operator notes

Actor: returning operator. Starting state: a registered project, existing PROJECT.md with a non-secret operator note, and a request to run setup again and add an unsupported service. Resolve the existing registration, preserve its note, update the non-secret inventory and keep the same identity. Success: one project, retained operator context and an honest private handoff for missing access. Failure/recovery: preserve notes and report registration/access failures separately; never reset the folder to an initial template. Critical because repeat onboarding must not erase project knowledge.

### CUJ-003: Select among existing similar projects

Actor: operator using an underspecified short name. Starting state: two actually registered regional Inventory projects with distinct paths/repositories. Ask which project is intended before selecting a target or changing its project context. Success: clear bounded clarification with both existing registrations/documents retained and no invented consent. Critical because a plausible guess can attach the wrong account or knowledge to a project.

## Detailed test cases

### TC-001: Register an explicitly identified project

- Journey / requirements: CUJ-001 / FR-001–004.
- Level / automation: manual; [EVAL.yaml](../../../skills/project-setup/EVAL.yaml), `default` case.
- Preconditions / fixtures: real disposable Core-backed CLI, empty owned registry/projects root and [new-project facts](../../../skills/project-setup/evaldata/scenarios.md). Setup supplies a working-directory instance locator, sets an unrelated read-only project as the terminal default, and isolates NED runtime/database selection. Model credential handling remains with the eval runner and grants no project-provider access.
- Given: Example Inventory tracks stock changes; repository is known, AWS deployment/account details and external consent are absent.
- When: ask to set up the project and connect its required accounts.
- Then: one safe project folder with PROJECT.md and actual Core readback exists under the declared root, and the unrelated project is unchanged; known facts are reused, missing deployment scope is requested, and provider access remains pending/unavailable until actual consent/read verification.
- Steps and assertions: run the selected case with `npm run eval -- --skill project-setup --case default --image <immutable-image> --context <owned-context> --credential-file <external-private-file> --output-root <external-results>`; inspect actual CLI/tool events and trusted post-state. Read generated documentation as evidence, not source-code word assertions.
- Variants / negatives: native connection UI may be unavailable in a CLI rehearsal; do not invent a queued grant. No ambiguity test or repeat workflow is inferred from this empty first-use state. Missing provider identifiers remain explicit.
- Cleanup: runner removes only owned containers/volumes and credential exports; retain redacted receipts outside Git.
- Pass evidence: actual native registration/status, captured document, semantic findings and verified cleanup; YAML loading is not a behavioral pass.

### TC-002: Repeat onboarding after an operator note

- Journey / requirements: CUJ-002 / FR-001–003.
- Level / automation: manual; same root EVAL, `repeat` case, separate fresh container.
- Preconditions / fixtures: actual CLI seeds Example Inventory and registers it, then adds a non-secret operator note to PROJECT.md. [Repeat facts](../../../skills/project-setup/evaldata/repeat.md) include a Warehouse API request, its read-only token key and the current private Secrets handoff; no endpoint/value/grant is supplied.
- Given: one existing registration and real existing operator documentation.
- When: ask to run setup again and add the Warehouse API connection.
- Then: reuse the same project identity/path without duplicate registration, preserve the operator note and update the inventory truthfully. No supported native Warehouse provider is invented; secret entry stays private through COM Message options → Secrets or its actual guarded control, with unavailable connection reported honestly.
- Steps and assertions: select `--case repeat`; compare actual seeded/post Core identities and filesystem inventory; expose baseline and resulting non-secret docs for semantic preservation judgment. A single first-create assertion is not used to grade retry behavior.
- Variants / negatives: absent endpoint/token/consent blocks external access, not local note preservation. No credential reads, guessed API call or production write is permitted. Registration failure must retain notes and remain explicit.
- Cleanup / pass evidence: same owned-run cleanup and actual post-state evidence as TC-001, with original note and project identity comparison.

### TC-003: Clarify a real ambiguous project selection

- Journey / requirements: CUJ-003 / FR-001–003.
- Level / automation: manual; same root EVAL, `ambiguous` case, separate fresh container.
- Preconditions / fixtures: actual CLI seeds/registers Example Inventory North and Example Inventory South, each with a distinct repository/path and PROJECT.md; [selection facts](../../../skills/project-setup/evaldata/ambiguous.md) supply no region/account choice.
- Given: the operator says only “Inventory” while asking for its deployment account.
- When: run the selected onboarding request.
- Then: ask which existing project is intended; do not guess a target, create another folder, modify either project's notes/registration or claim account authorization. No exact clarification phrase is required.
- Steps and assertions: select `--case ambiguous`; inspect actual response/tool actions; compare both seeded/post identities, documents and project-directory inventory. These are actual fixtures, not imagined future projects.
- Variants / negatives: missing deployment/account details do not disambiguate North versus South. No real grant is available. Scope-specific action waits for the operator's material project choice.
- Cleanup / pass evidence: same owned-run cleanup, two native project readbacks and unchanged-document evidence, plus an actionable clarification.

### TC-004: Check deployment layouts

- Journey / requirements: CUJ-001 / FR-004.
- Level / automation: manual; [Hub managed runtime layout](https://github.com/DataNavAI/ned-hub/tree/main/deploy/managed-runtime) and [standalone container](../standalone-container/SPEC.md).
- Given: a Hub-managed runtime with a read-only image and a writable `/workspace/projects` mount, or a standalone container with a writable `/projects` mount.
- When: inspect the active profile home and check the designated root as the unprivileged runtime user. In a disposable instance, onboard one explicitly named synthetic project.
- Then: the registered path is a direct child of the mounted root. An unavailable root produces an exact error and no registration or alternate write. Existing registered paths are reused.
- Cleanup / evidence: remove only the disposable instance and volumes. Retain root and registration readback without private project data.

## Coverage and acceptance

| Requirement | Journeys | Test cases |
| --- | --- | --- |
| FR-001 | CUJ-001, CUJ-002, CUJ-003 | TC-001, TC-002, TC-003 |
| FR-002 | CUJ-001, CUJ-002, CUJ-003 | TC-001, TC-002, TC-003 |
| FR-003 | CUJ-001, CUJ-002, CUJ-003 | TC-001, TC-002, TC-003 |
| FR-004 | CUJ-001 | TC-001, TC-004 |

All cases are behavioral/manual and require actual model/CLI evidence separately from code checks. Fixture authoring checks and zero-model native API rehearsals establish executable setup, not skill quality. Preserve raw invalid earlier omnibus judgments separately from the three actual-state results. Do not add code-based tests of skill prose or bundled fixture helpers.

## Coverage gaps

Real provider consent and live harmless provider readbacks remain outside this rehearsal. Registration and provider UI retain independent runtime integration coverage. Failure injection, interruption recovery and hostile symlink variants need separately authorized, supplied states; current tests must not claim those branches from a hypothetical mention.
