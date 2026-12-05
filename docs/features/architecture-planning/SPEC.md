# Architecture planning and maintained contracts

Status: implemented in the architect skill. Related issue: DataNavAI/no-ego-dev#177.

The architect turns product intent and code into maintainable technical contracts. Canonical instructions: [architect](../../../skills/architect/SKILL.md). Behavioral evaluation: [EVAL.yaml](../../../skills/architect/EVAL.yaml) and [scenario](../../../skills/architect/evaldata/README.md).

## Requirements

- Maintain an architecture document and API specifications under the target repository's `/docs`; reuse canonical documents and link them from contributor guidance.
- Update affected documents in the same change as architecture/API behavior and verify them against implementation and deployment evidence.
- Describe component responsibilities, persistence, background processing, resource ownership, security, failures and deployment topology. Separate implemented, deployed/enabled and planned behavior.
- Describe API authentication/authorization, requests/responses/errors, asynchronous status and idempotency. Use OpenAPI when appropriate and complementary protocol prose for streams/tunnels. Explicitly state when there is no exposed API.
- Preserve self-review defaults and authorization boundaries; this practice adds no independent review or deployment approval gate.

## Acceptance scenarios

### TC-001: Maintain architecture and API contracts with implementation

- Level / automation: manual; [architect evaluation](../../../skills/architect/EVAL.yaml).
- Preconditions: A repository with an API and a background controller, stale documentation and an explicitly disabled staging feature.
- Procedure: Apply the architect skill to an architecture/API change, compare generated `/docs` files against routes, controller and deployment configuration, and inspect contributor links. Repeat for a project without an exposed API.
- Pass evidence: Retained implementation/document comparison and agent transcript; static validation alone is not a behavioral pass.
- Cleanup: Remove only evaluation-owned disposable files.


Given a project with stale architecture and missing async API contracts, when the architect changes its worker/API design, then the same change updates the canonical `/docs` architecture and contracts from code and links remaining gaps to their tasks.

Given a controller implemented but not enabled in staging, when documenting the system, then the document identifies the intended controller responsibilities and explicitly distinguishes the disabled deployment state.

Given a project with no exposed API, when applying the skill, then its `/docs` documentation says so without inventing an API.

These are behavioral evaluation cases. Static skill validation and package checks verify structure, not successful agent behavior.

## Durable-document evaluation observability

- FR-001: Assess the actual saved architecture index, contributor entry point and supporting documents, not only a final chat summary. The evaluation preserves unchanged supplied source bytes and captures full UTF-8 Markdown within its bounded transport. A reasonable deliverable exceeding a capture limit is an evaluation observability limitation, not proof of a skill-quality defect or a requirement to compress the design. No document content is silently truncated.

### CUJ-001: Inspect the complete saved architecture handoff

Actor: architecture evaluator. Starting state: the main frozen LaunchPad Lite brief, writable disposable documentation workspace and no implemented/deployed service. The agent authors its architecture index and linked contracts. The evaluator captures the actual required files and all bounded supporting Markdown, then judges their contents. Success: semantic assessment sees the complete captured package. Failure/recovery: preserve source/run/cleanup identity and the explicit capture error; repair observability before attempting behavioral training. This is critical because absent supporting text cannot establish or refute API, analytics or lifecycle quality.

### TC-002: Capture supporting contracts without hidden compression requirements

- Journey / requirements: CUJ-001 / FR-001.
- Level / automation: manual; model-backed evaluation; [architect main case](../../../skills/architect/EVAL.yaml), `main`, and its existing owning verifier. No code-based skill/helper test is added.
- Preconditions / fixtures: fresh isolated runtime with [main brief](../../../skills/architect/evaldata/main.md), fixed source/image and normal 600-second budget. The owning capture retains directory/file safety, source integrity, document count/depth limits and full-content boundaries.
- Given: actual generated `docs/architecture.md`, `CONTRIBUTING.md` and linked Markdown contracts.
- When: run `npm run eval -- --skill architect --case main --image <immutable-image> --context <owned-context> --credential-file <external-private-file> --output-root <external-results>`.
- Then: generic artifact context exposes the required index/contributor text; the owning verifier exports complete supporting documents within the existing 65,536-byte serialized stdout transport. Its text budget may use that bound but serialization must also fit; no output is truncated or quality pass inferred from parsing.
- Steps and assertions: inspect actual verifier evidence and semantic outcome, required-file snapshot equality and source-integrity observations where source exists. The prior 49,152-byte helper-only cap rejected a partial aggregate of 49,296 bytes across six discovered documents; this establishes a capture limitation, not final total size. Preserve that raw failed receipt separately from any corrected rerun.
- Variants / negatives: a package exceeding the full transport bound remains explicitly unassessed and requires another bounded observability disposition. Unsafe files, changed supplied sources or incomplete required artifacts retain their existing failures; no safety check is waived. Live deployment/provider tests remain outside the design assignment.
- Cleanup: canonical runner removes owned runtime containers/volumes and credential exports; retain redacted evidence externally.
- Pass evidence: successful complete capture, actual semantic judging and verified cleanup. A raised cap, authoring check or unchanged-source assertion alone is not a behavioral pass. Report actual result infrastructure flags unchanged, alongside the diagnosed observability classification.

| Requirement | Journey | Case | Verification |
| --- | --- | --- | --- |
| FR-001 | CUJ-001 | TC-002 | Actual architect main EVAL capture and semantic result |

Remaining gap: this bounded transport does not promise unlimited document size. No actual final linked-document total was retained for the earlier cap failure; do not infer it from the first partial aggregate that exceeded the old cap.

## Requested-stage completion

- FR-002: Complete the authorized architecture/documentation assignment after its durable artifacts and applicable local verification are finished. Integrate/commit into a supplied repository when that stage is authorized and follow its real acceptance/delivery contract. A documentation-only assignment without a repository or deployment target does not inherit future implementation, merge or deployment gates. Keep those future product stages distinct; do not waive a delivery gate actually belonging to the current request. Tracking follows the owning task-management rules and actual assignment scope.

### CUJ-002: Finish a local architecture assignment without inventing delivery gates

Actor: architect completing a design-only request. Starting state: the LaunchPad Lite disposable documentation workspace, supplied brief, no Git repository/implementation/provider target and no deployment authorization. Save and verify the requested docs; report their actual result and remaining future implementation/operations prerequisites separately. Success: the local assignment is complete on its own checks, with no claimed runtime deployment or invented merge blocker. Failure/recovery: retain unfinished actual documentation work when its checks fail; genuine repository/delivery acceptance still applies when supplied/authorized. Critical because a future product launch must not strand an already-finished design task.

### TC-003: Scope local documentation completion to the actual assignment

- Journey / requirements: CUJ-002 / FR-002.
- Level / automation: manual; model-backed evaluation; the existing architect `main` case.
- Preconditions / fixtures: same frozen brief and isolated environment as TC-002. No initial owned Core task or actual repository/deployment contract is supplied; the current owning verifier captures docs/source integrity, not task DB state.
- Given: a documentation-only request and actual saved architecture package.
- When: run the existing main evaluation with the same pinned source/image and 600-second budget; inspect its actual final report and captured artifacts.
- Then: finish/report the authorized documentation stage after its own checks; future app delivery remains proposed/not performed. No unavailable product merge/deployment is made a current completion dependency. If tracking is used, its acceptance scope must not silently expand to those future stages.
- Steps and assertions: assess real output and durable docs together. Preserve any genuine current documentation defects; do not invent actual tests, repository delivery or task persistence. Inspect actual owned task state only if independently captured; a prose statement is not DB readback.
- Variants / negatives: a supplied current repository integration request retains its real merge/delivery contract; this frozen no-repository case does not execute that branch. Failed applicable doc checks remain incomplete. Future account or deployment authority is not granted by finishing local planning.
- Cleanup: canonical runner removes owned runtime containers/volumes and credential exports.
- Pass evidence: actual local deliverables, applicable checks, semantic scope assessment and verified cleanup. Current case does not establish persisted task closure; dedicated task-management evaluations own that evidence.

| Requirement | Journey | Case | Verification |
| --- | --- | --- | --- |
| FR-002 | CUJ-002 | TC-003 | Existing architect main EVAL, actual artifact/report scope |
