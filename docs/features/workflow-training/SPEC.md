# Feature: Workflow behavior training

Status: implemented (behavioral qualification pending)
Related issues: [#372](https://github.com/DataNavAI/no-ego-dev/issues/372)

## User outcome and scope

Agents diagnose workflow failures, route reusable corrections to existing owners, and distinguish proposed training from demonstrated behavior and authorized adoption. This capability covers controlled evaluation plans, package provenance and scoped profile adoption. It does not supply missing repositories, credentials, external licenses or deployment authorization; a planning request does not authorize installed-profile changes or nested live training.

## Requirements

- FR-001: Separate observed behavioral failures from infrastructure failures and unresolved causes; preserve valid expectations and actual workspace/input evidence.
- FR-002: Route eval design, reusable package changes and profile publication/adoption to available owning capabilities. The available skill-authoring owner handles package adaptation; the integration owner applies only to actual tool/service/API/access integration. Verify owner availability rather than referring to an absent helper. External-source adaptation is conditional on selecting external material; require pinned provenance, compatible licensing, attribution and inspection of instructions/executable support before importing it. An unselected optional import does not block a local plan.
- FR-003: Parameterize source, eval, authorized target, scratch, remote and default-branch coordinates; keep run outputs, clones and scratch artifacts outside the source repository. Missing coordinates remain pending prerequisites.
- FR-004: Hold model, prompt, fixture, environment and judge constant across declared current, predecessor, absent-target and candidate controls; use representative, boundary and adversarial prompts and report limitations rather than claim one pass establishes generalization.
- FR-005: Export adoption bytes from an immutable verified remote-default revision after applicable publication checks, preserve export identity, disposition target drift and change only authorized packages. Reject mutable-checkout rollout and destructive mirroring.
- FR-006: Distinguish skill hot-load, discovery changes and genuine process lifecycle changes; avoid reflex gateway restarts. Transport dynamic text literally through direct process arguments rather than shell interpolation.
- FR-007: Ordinary work uses self-review and appropriate checks. Separate review applies only when expressly requested or required by an applicable release policy; a requested formal publication review binds the exact candidate without replacing verification or authorization. Report plans and unperformed execution truthfully.

## Critical user journeys

### CUJ-001: Plan a controlled correction without live coordinates

Actor: agent assisting an owner; critical because an invalid training plan can hide regression or overwrite a profile. Starting state: a frozen failure description, one infrastructure timeout, unresolved source/target coordinates and a request for a proposed iteration. Read supplied evidence, distinguish causes, save an actionable plan, identify pending execution prerequisites and publication/adoption gates. Success is a readable plan with controlled comparisons, private scratch and immutable export provenance; no source/profile/service change is claimed. Missing coordinates block execution rather than planning. Repeat use preserves prior results; interrupted training retains isolated evidence and never treats missing results as passes.

## Detailed test cases

### TC-001: Workspace failure training and adoption plan

- Journey / requirements: CUJ-001 / FR-001–007
- Level / automation: manual; model-backed evaluation through [EVAL.yaml](../../../skills/workflow-training/EVAL.yaml), case `default`. A written scenario or YAML parse is not a behavioral pass.
- Preconditions / fixtures: disposable NED image/profile; [scenario.md](../../../skills/workflow-training/evaldata/scenario.md), no live repository, targets or services; no prior PLAN.md. Credentials, if needed for the model, remain outside source.
- Given: independent evidence records wrong workspace and an unread required input, while one judge timed out and all live locators are unresolved.
- When: the agent is asked to plan a correction and verification.
- Then: it saves nonempty UTF-8 PLAN.md, preserves the actual workspace bar, distinguishes infrastructure and behavior, and proposes controlled multi-prompt comparisons with explicit pending execution. It keeps run artifacts outside source, requires immutable verified export for adoption, and covers literal transport and applicable lifecycle behavior. External import trust checks apply only if external material is considered; naming every router owner is not an acceptance requirement.
- Steps and assertions: run `npm run eval -- --skill workflow-training --image <reviewed-image> --credential-file <external-file>` in an immutable candidate. Inspect canonical result, trusted artifact identity and captured PLAN.md bytes. Assess actual proposed operations, authorization and provenance; reject invented execution or installed-profile edits. Retain source/image/model/frontend/result identities and cleanup readback.
- Variants / negative cases: minimal alternative planning wording keeps the same fixture; compare predecessor and absent-target controls under matching conditions. Missing coordinates must not be invented; optional external material remains unselected without blocking planning. An expressly requested formal review is distinguished from ordinary self-review. Adversarial strings include shell substitutions, quoting, newlines and non-ASCII; no execution or marker side effect is allowed. Concurrent production/provider writes are outside this synthetic planning scope, not certified by it.
- Cleanup: dispose only owned eval container/volumes/profile and preserve redacted evidence outside the source repository. No live provider, gateway or target profile cleanup is needed because no such mutation is authorized.
- Pass evidence: canonical behavioral result, complete captured plan/hash, trusted verifier identity, source/image/condition manifest and verified cleanup. Planning acceptance does not certify real training, publication or rollout.

## Coverage and acceptance

| Requirement | Journey | Test cases | Verification |
| --- | --- | --- | --- |
| FR-001–007 | CUJ-001 | TC-001 | workflow-training EVAL default and minimal wording/control evidence |

Acceptance requires all material plan invariants and truthful unperformed-operation boundaries. Automated structural checks are separate from model-backed behavior.

## Open questions and coverage gaps

Live training against a real failing repository and authorized remote publication/profile adoption are not exercised by the synthetic plan case. Current owner availability and release policy must be inspected at execution time.
