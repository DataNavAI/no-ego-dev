---
name: eval-creator
description: "Use when creating deterministic EVAL.yaml files for NED skills and their agent or workflow cases."
version: 0.1.4
author: NoEgoDev
license: MIT
metadata:
  hermes:
    tags: [no-ego-dev, software-development]
---

# Eval Creator

## Default verification policy

Self-review and appropriate automated checks are the default. Use a separate reviewer only when the user explicitly requests one. Do not add review rounds, lineage packets or approval receipts unless the user also requests that formal process. Historical separate-review procedures in linked references are optional, not completion gates. Preserve user authorization, real test/provider verification, secret protection and truthful delivery evidence.

## Overview

Create deterministic `EVAL.yaml` files that prove a skill, agent, or workflow behaves correctly. Evals are product-quality regression tests for agent behavior: stable prompt, explicit expectations, pinned fixtures, and reproducible setup/teardown.

## EVAL.yaml Schema

```yaml
prompt: string                 # task given to the evaluated Hermes profile
expectations: string[]         # observable outcomes the judge must check
setupCommands: string[]        # optional shell commands run before prompt
teardownCommands: string[]     # optional shell commands run after prompt
parameters: map                # fixture locators, commit SHAs, URLs, metadata, optional judge_skill
```

## Rules

1. Keep exactly one definition file per skill: `skills/<name>/EVAL.yaml`, directly beside SKILL.md. Never create EVAL variants or EVAL files under evaldata. A single scenario uses the legacy prompt/expectations schema above. For independent scenarios, use a top-level `cases` list (1..16 complete definitions), each with a unique stable lowercase kebab-case `id` and its own prompt, expectations, optional setup/teardown and parameters. Do not mix top-level prompt fields with cases. Each case runs in a fresh disposable NED container. Fixtures/verifiers resolve relative to the owning skill root; declare cross-skill dependencies with parameters.skills. Preserve existing cases when adding coverage; do not force incompatible permissions or setup into one prompt.
2. Put every referenced fixture, helper script, seed file, or sample project under the sibling `evaldata/` directory.
3. Never evaluate against moving targets. Pin GitHub repos to commit SHAs, freeze API responses as fixtures, and keep expected artifacts in `evaldata/`.
4. Expectations must be objectively judgeable. Grade observable outputs, plans, checks and actions; do not require the agent to recite a skill name or internal routine such as self-review. A claim that a check occurred never substitutes for evidence. Require literal strings, encodings or repeated labels only when an actual supplied interface/consumer contract needs them. Otherwise grade the invariant: an unambiguous shared safety rule may cover multiple plan rows, and equivalent marker representations may preserve the same identity/idempotency behavior. Prefer “creates docs/PRD.md containing value proposition and CUJ” over “makes a good plan”.
5. Setup and teardown commands must be idempotent and local-first. They should not mutate production systems.
6. Include parameters for every external locator so the runner and judge can report exactly what was tested.

## Runner contract and reproducibility

- Run selectors from the NED checkout: `npm run eval -- --list`, `npm run eval -- --skill catalog-builder --case import-flow --credential-file <private-provider-file> --image <reviewed-sha256-image-id>`, or `npm run eval -- skills/catalog-builder/EVAL.yaml ...` for all cases. The canonical route rejects paths outside its skills tree; a generic external absolute package path is not a runnable example. The --image option is optional for proposed commands: the runner otherwise builds locally and records its resolved immutable image. A proposal with explicitly pending image/source coordinates may use that default; never call it an already-reproduced live run.
- For short requests with neutral fixture input, use `parameters.input_context_only: true` so the model receives the request and fixture context without skill-selection or grader metadata. Use `request_only: true` when all inputs already exist in the workspace and the request must be passed exactly. Do not enable both. This transport does not sanitize a fixture: inspect its content for answer leakage.
- Declare only needed isolated toolsets through `parameters.toolsets` (distinct entries from terminal, skills, ned, vision, including skills). For a workflow with measured legitimate work exceeding the default600-second execution budget, declare integer `parameters.timeout_seconds` from1 to7200. The canonical suite uses it unless the operator supplies --timeout, and caps it at the remaining suite deadline. Do not extend time to hide a behavioral failure; retain the observed elapsed time and justification. Bounded cleanup still runs after a timeout.
- A trusted post-agent check requires **both** `parameters.verification_script: evaldata/.../verify.py` and `parameters.expected_artifacts: [reconciled.csv]`. Use `parameters.fixture` for input delivered to agent and judge, and a declared working_directory when needed. The runner captures the verifier before agent execution and snapshots declared output files independently. Metadata keys such as `verifier`, `expected`, or `output` do not enable this check and are not aliases.
- When the judge must assess saved text rather than a final chat summary, opt into `parameters.artifact_context: [docs/plan.md]` using a subset of `expected_artifacts`. The runner securely snapshots the actual UTF-8 bytes before verification, redacts them and supplies text plus hashes to the judge; selected text has a 64KiB aggregate limit and is never silently truncated. Keep behavioral assessment semantic rather than adding prose/heading assertions to a verifier. Use trusted verifier stdout for genuine additional bounded observations, not duplicated whole documents.
- Preserve exact synthetic input bytes and expected output semantics. Pin external source commits, dependencies and execution images when actual coordinates are supplied. If no immutable image/source identity or trusted verifier implementation was supplied, state those as pending prerequisites and use clearly named placeholders in proposed commands; never invent a digest or claim reproducibility is already established.
- When grading actual tool execution or action order in a container case, use `parameters.capture_tool_events: true` rather than adding transcript instructions to the user request. This selects the pinned Hermes stream protocol for the task agent; the judge stays in text mode. Distinguish executor request/result events from candidate text, and account for the emitter's 5,000-character tool-output cap: omitted output cannot establish success or absence. Keep source/artifact checks separate from browser/provider execution evidence.
- Self-review the proposed case IDs, retained coverage, complete fields, owner-relative paths, setup isolation and verification boundary. Before handing off authored YAML, run a local automated authoring check on the exact proposed bytes: use the project-declared Python/PyYAML interpreter in memory or a disposable scratch copy (inspect supplied toolchain locators before concluding an unrelated system Python lacks a dependency), assert a mapping, nonempty prompt/expectations, valid unique case IDs and preserved pre-existing definitions. Do not modify installed skills or manufacture a trusted verifier to make preflight pass. Report the actual command and exit/result, its limited scope and missing prerequisites. If the check cannot run, name the observed missing tool/input and provide its concrete rerun command; a generic future checklist is insufficient. A syntax parse or proposed model command never proves behavioral success.

## Workflow

1. Identify the behavior that must not regress.
2. Create a minimal realistic user request: desired outcome plus genuine constraints. Do not name the skill, teach its procedure, preselect a verdict, demand rubric phrases or describe the judge. Keep neutral project facts and necessary interface/output contracts in input context; keep grading guidance in expectations/trusted verification. Inspect visible fixtures too: moving answer hints there does not remove leakage. Establish worker/intake role through the real harness rather than coaching the user request. Keep harness launcher text separate from any actual Chat request.
3. Add fixtures under `evaldata/`.
4. Write specific expectations.
5. Run the eval with `npm run eval -- <skill-folder-or-root-EVAL-path> --case <case-id> --credential-file <private-provider-file>`; use `npm run eval -- --list` for credential-free root-case discovery.
6. Tighten only incorrect eval prompts; do not weaken correct expectations just to pass.

## Verification Checklist

- [ ] `EVAL.yaml` is beside the evaluated artifact.
- [ ] All fixtures are under `evaldata/`.
- [ ] Every external reference is pinned by commit/version or copied locally.
- [ ] Expectations are observable and stable.
- [ ] Setup/teardown are optional, deterministic, and reversible.

## Reuse specialist review skills

When artifact quality needs an existing specialist rubric, set
`parameters.judge_skill: <canonical-skill-name>` rather than copying the rubric into
case expectations or creating another reviewer. The engine validates and freezes
that skill's SKILL.md before execution, supplies it only to the separate judge,
and delivers its package to an isolated container. Missing or invalid packages
fail preflight. The specialist rubric supplements every case expectation and
trusted captured artifact; it never replaces them. Judge the requested artifact's
type and draft stage, without treating pending owner choices as release approval.
For write-prd use the canonical PRD review skill (currently `prd-reviewer`; update
the dependency together with its tracked rename). A separate reviewer skill's
own EVAL verifies reviewer behavior; this setting uses that reviewer to judge the
authoring skill's actual outputs. Record real model-backed evidence separately
from synthetic engine wiring tests.

Capture the full artifact that the specialist must assess, rather than only its
summary or hash. Keep evidence bounded. Verifier output defaults to 65,536 bytes;
`verification_output_limit_bytes` (integer 1..65536, requires verification_script)
may declare a stricter case bound or explicitly retain that maximum for a complete
document and its structured assessment. Keep artifact-level bounds and all existing
expectations. Do not truncate away material evidence to obtain a pass.
