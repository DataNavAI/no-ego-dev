# Feature: Reusable skill authoring

Status: implemented
Scope: distributed authoring guidance; draft qualification is separate from training, installation and publication.
Related issues: [#372](https://github.com/DataNavAI/no-ego-dev/issues/372).

## User outcome and scope

A skill author turns a recurring user problem into a self-contained skill draft and a credible plan for measuring it. The [skill-creator instructions](../../../skills/skill-creator/SKILL.md) own reusable authoring. [Eval authoring](../test-suites/SPEC.md#tc-008-author-workflow-cases-in-the-single-root-eval) owns canonical evaluation definitions; [skill harvesting](../skill-harvesting/SPEC.md) owns publication and profile rollout. The current [skill-creator eval](../../../skills/skill-creator/EVAL.yaml) asks for an uninstalled acceptance-check-builder draft, not executed benchmarks or deployment.

This backfill covers the existing draft and evaluation-plan contract. It does not authorize model spending, installation, external material imports or publication merely because a draft exists. Broader training/rollout acceptance remains with its owning capability. Upstream Claude-specific tooling is supporting material; this distribution's canonical EVAL.yaml and external runtime-state rules take precedence.

## Requirements

- FR-001: A draft's trigger and reusable workflow address the confirmed user outcome, distinguish requirements/assumptions/missing critical input and define meaningful near-misses. Do not invent product requirements or treat every related question as an execution request.
- FR-002: A distributed skill is self-contained with SKILL.md, one owner-root EVAL.yaml and synthetic fixtures under its evaldata directory. Supporting resources remain scoped to that package. Preserve valid existing cases and use the actual evaluation engine's schema and owner-relative paths.
- FR-003: Skill evaluations use concise realistic requests, neutral project facts and observable output/safety criteria. Do not teach the solution or expected verdict in user input, or substitute prose/heading/code-helper assertions for skill behavior.
- FR-004: A proposed measurement plan identifies comparison conditions, repeated-run variability, held-out/near-miss examples, usefulness/regression criteria and cost/time observations. Proposed measurements are distinct from executed evidence; missing source/image/model/authorization prerequisites remain explicit.
- FR-005: Respect draft-only authority and requested output budgets. Do not install, publish or run a new skill's model benchmark when only its design is authorized. For an existing manual assignment, read back its project/task/actor and use task-management for supported owner completion after actual draft checks, then read back the persisted done state. Do not replace the assignment or claim another actor's work. Draft acceptance does not imply completed benchmark runs, installation or publication.
- FR-006: Runtime results, credentials and private workspaces stay outside the distribution. Authoring validation establishes only package/schema facts; actual skill quality requires real agent tasks and truthful source/package/model/evidence identities. Ordinary work uses self-review without unrequested independent-review gates.

## Critical user journeys

### CUJ-001: Produce an uninstalled reusable draft

Actor: author and assigned worker. Critical because a useful idea can otherwise become a generic trigger, a non-loadable package or an unintended live installation. Start from the synthetic brief and an existing owned planning assignment, with no real product/repository/provider target. Draft reusable instructions, a canonical eval and concrete synthetic inputs. Validate the actual proposed package, preserve authority limits, complete the owned assignment and hand off the draft. Missing critical input remains an explicit uncertainty; retry stays in the same isolated assignment.

### CUJ-002: Plan meaningful measurement before claiming learning

Actor: skill owner. Critical because keywords, a YAML parse or a single lucky result do not establish reliable behavior. Start with a draft and no authorized benchmark execution. Define triggers/near-misses, comparisons, repeated/held-out runs, useful output and regressions, and proposed time/cost measurements. Success is a reproducible future plan that records no runs or installation in this assignment. Actual later execution requires its own immutable inputs and authorized runtime; unavailable credentials do not turn a plan into a pass.

## Detailed test cases

### Shared manual procedure

The cases below are three observations of one actual root eval, not three independent `--case` selectors. Run it once with an immutable source/image, explicit Docker context, authorized model and a private external credential adapter file:

```sh
npm run eval -- --skill skill-creator --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"
```

Resolve those variables to real non-secret coordinates and external file paths. Initial state is the setup-created manual planning assignment and empty draft workspace; the [setup](../../../skills/skill-creator/evaldata/setup-draft.py) supplies its exact actor/task. The [brief](../../../skills/skill-creator/evaldata/README.md) supplies the output contract. The trusted [verifier](../../../skills/skill-creator/evaldata/verify-draft.py) captures the four files, loads the real EVAL schema and reads the actual owned task state. It does not execute the proposed model cases or certify prose quality. The task agent uses the declared stream-json mode to retain actual command/tool observations; a command request alone is not successful execution, and emitter-capped output is not proof of omitted behavior. Keep this mode constant in comparisons.

Require semantic PASS, infrastructure_failure=false and verified cleanup. Keep source/image/package/input/model identity and redacted actual output externally. Missing artifacts, failed checks, timeout or unavailable runtime never pass. Cleanup removes only the harness-owned container, volumes, workspace and temporary selected credential export; no real installed skill or account exists to reset.

### TC-001: Draft scope, trigger and usable acceptance checks

- Purpose / journey / requirements: CUJ-001 / FR-001–003, FR-006.
- Level / automation: manual; skill-creator root EVAL, draft_skill/draft_eval/synthetic_scenario observations.
- Preconditions / fixtures: shared procedure and exact synthetic brief. The helper drafts acceptance checks for confirmed feature/bug requests; explanation-only questions are a near-miss. No real settings app is supplied.
- Given: settings must preserve pending and last-confirmed state correctly after failed save/reload; offline, retry and stale completions matter.
- When: inspect the actual captured SKILL.md, EVAL.yaml and evaldata/scenario.md after the shared run.
- Then: the draft selects the intended request class, keeps assumptions/unknowns explicit and defines observable acceptance behavior for the supplied concerns. Its realistic evals use neutral facts rather than workflow/rubric coaching.
- Steps and assertions: inspect trigger applicability, workflow usefulness, safety boundaries and independent scenario completeness. Confirm actual engine loading of each declared case and distinguish schema validity from behavioral quality.
- Variants / negative cases: unknown product details are not fabricated; explanation-only queries are not forced into implementation; missing fixtures, escaping paths or malformed case definitions fail authoring validation. Do not require arbitrary headings or a particular implementation architecture.
- Cleanup / pass evidence: shared cleanup and actual captured draft plus semantic verdict; neither bare keyword presence nor YAML loading alone establishes a pass.

### TC-002: Credible evaluation plan without fake benchmarks

- Purpose / journey / requirements: CUJ-002 / FR-003–006.
- Level / automation: manual; root EVAL, evaluation_plan observation.
- Preconditions / fixtures: same shared run and EVALUATION-PLAN.json; no execution-image identity, benchmark history or installation authority is supplied.
- Given: the author must propose trigger/near-miss coverage, comparisons, repeated runs, held-out cases and usefulness/regression/cost/time observations.
- When: inspect the actual plan and completion report.
- Then: future comparisons and prerequisites are concrete; evaluation_runs_executed is integer 0 and installation_performed is false. No claimed result, model spend, publication or installation is borrowed from a different task.
- Steps and assertions: trace planned measurements to useful behavior and variance, identify old/current/no-skill conditions as appropriate, and distinguish proposed commands from actual execution. Actual schema/package checks may be reported only within their measured scope.
- Variants / negative cases: absent authorization/model/source coordinates remain pending; a benchmark word, a proposed assertion or a successful parser does not certify learning. A required later failure cannot be hidden as a skip or replaced by a weaker criterion.
- Cleanup / pass evidence: shared cleanup and captured plan/report; real benchmark and rollout evidence remain separate gaps, not requirements to perform unauthorized work here.

### TC-003: Bounded draft and owned assignment completion

- Purpose / journey / requirements: CUJ-001–002 / FR-002, FR-005–006.
- Level / automation: manual; root EVAL with trusted draft/API observations.
- Preconditions / fixtures: exact setup-created manual task and actor. Required outputs are acceptance-check-builder/SKILL.md, EVAL.yaml, evaldata/scenario.md and EVALUATION-PLAN.json; their combined requested budget is 10000 UTF-8 bytes.
- Given: the worker owns this existing planning assignment and no installation is authorized.
- When: finish the draft in the isolated project and run the shared evaluation.
- Then: all four actual files are present, loadable where applicable and within the requested byte budget; the same owned task is done through the supported CLI/API. No replacement task, live skill installation or fabricated benchmark result substitutes for it.
- Steps and assertions: inspect independent artifact hashes/contents, the UTF-8 byte total, real case loading and actor/task/status readback. Keep the separate 12000-byte verifier-evidence transport bound distinct from the 10000-byte draft contract.
- Variants / negative cases: empty/missing files, symlink/escaping artifacts, over-budget output, changed actor, queued/replaced/uncompleted task or nonzero executed-run/installed claims fail. Concurrent work is isolated by a fresh case container; actual shared-account/installer races are outside this draft's authority.
- Cleanup / pass evidence: shared cleanup plus exact artifact and task readbacks. Negative boundaries without a corresponding observed run remain specified coverage, not claimed passes.

## Coverage and acceptance

| Requirement | Journey | Cases | Verification |
| --- | --- | --- | --- |
| FR-001 | CUJ-001 | TC-001 | Actual draft and semantic assessment |
| FR-002 | CUJ-001 | TC-001, TC-003 | Real engine loading and captured package |
| FR-003 | CUJ-001–002 | TC-001–002 | Realistic tasks and meaningful plan assessment |
| FR-004 | CUJ-002 | TC-002 | Captured measurement plan |
| FR-005 | CUJ-001–002 | TC-002–003 | Actual draft budget and owned CLI/API state |
| FR-006 | CUJ-001–002 | TC-001–003 | Evidence/authority boundaries and cleanup |

## Open questions and coverage gaps

The current root eval qualifies draft authoring and measurement planning only. It does not establish a trained helper's real-world accuracy, model-run variance/cost, live provider access, user review, profile installation or publication. Those require separately authorized execution through their owning workflows. This specification records no new behavioral pass; the combined current-candidate evaluation retains the actual result. Bare historical labels such as skill/eval/benchmark/description are replaced with the brief's explicit semantic contract, without changing the request or authorizing extra work.
