# NED Project Workspace Rules

This repository is a Hermes profile distribution. Do not commit runtime state, secrets, auth files, logs, sessions, memory databases, caches, or local workspaces.

When editing skills, keep each skill self-contained with exactly one EVAL.yaml directly beside SKILL.md. Put independent scenarios in that root file's cases list; do not create EVAL filename variants or EVAL definitions under evaldata. Keep fixtures and trusted verifiers under that skill's evaldata/ directory. See docs/features/test-suites/SPEC.md for the root-case schema and selectors.

Run `python -m pytest` before committing changes to this distribution.

## Local commit hook

After `npm ci`, run `npm run hooks:install` in this checkout. Activate a Python environment with pytest and PyYAML before committing. The versioned hook runs `npm run lint` and `npm run test:all` (all Node/spec cases plus `python -m pytest`). It rejects unstaged tracked edits, untracked non-ignored files and candidate changes during checks, preserving user work instead of stashing or discarding it. Existing custom hooksPath settings are not overwritten automatically. Manual skill acceptance still requires separate evidence. See [commit checks](docs/features/commit-checks/SPEC.md).

## Container tool changes

Whenever adding a tool to the NED image, including tools introduced through a base-image update:

- Update [the container tool integration suite](scripts/container/test-tools.py) with a credential-free functional probe that exercises a representative workflow. Installation or `--version` alone is not sufficient when an offline operation can be tested. Keep provider login/live-call acceptance separate from offline checks.
- Extend an existing tool group when appropriate. If adding a new group, update the `TOOL_CASES` receipt contract in [the image acceptance runner](docs/features/standalone-container/tests/container_acceptance.py).
- Keep the Dockerfile command-to-tool comments, [tool inventory](docs/features/standalone-container/TOOLS.md) and [standalone-container spec / TC-009](docs/features/standalone-container/SPEC.md) synchronized with the change.
- Run `npm run test:container -- --context <docker-context>` against the changed image and require native AMD64/x64 and ARM64 container CI to pass before merging. Preserve the suite's isolated containers, synthetic inputs, network-disabled tool probes and cleanup; never rely on host profiles or credentials.

## AWS staging deployment

From a repository checkout, use the version-controlled `python3 scripts/deploy-aws-staging.py` command for the existing Lightsail staging host. See the [deployment runbook](docs/features/aws-staging-deployment/RUNBOOK.md) and [behavioral spec](docs/features/aws-staging-deployment/SPEC.md). This is separate from the local native Hermes staging controller.

- Supply the expected AWS account, region, instance, external private SSH key, pinned known-hosts file and a full reviewed commit SHA. Fetch the commit locally and require passing applicable CI. The default command plans without changing the host; append `--apply` only for an authorized staging rollout. Never deploy uncommitted filesystem contents.
- The existing project target is account `061039762362`, region `us-west-2`, instance `ned-staging-trial`, public COM `https://staging.ned.datanav.app`. Keep credentials, host keys, provider tokens, runtime env files, snapshots and receipts outside this repository. Do not print secrets or copy host profiles.
- Quiesce staging agent work first. The updater builds before downtime, then stops the container and snapshots all three volumes together before replacement. It preserves existing dashboard/COM passwords, Caddy/DNS and profile state; updating the image does not automatically migrate an existing seeded Hermes profile.
- Use `--recover` with the same target/SSH arguments (omit `--commit`/`--apply`) after an interrupted transaction. Failed health rolls back data and the old container; unresolved recovery must block another update. Never prune volumes, discard snapshots or bypass ownership checks to make deployment pass.
- The command updates an already provisioned Ubuntu Docker/Buildx host. It does not create AWS resources, change DNS/firewall/passwords, provision Kubernetes, make model calls, or authorize production deployment. Do not rerun historical private one-time provisioning scripts as an updater.

## Default verification

Use self-review and appropriate automated checks. Independent reviewer delegation, review rounds and approval receipts are optional and run only when the user explicitly requests an independent review. Keep authorization, secrets, actual provider checks and truthful completion requirements.

## Default NED skill usage

For work in this project, use relevant NED skills from `skills/` by default. Read the selected `SKILL.md` before applying it; load only supporting references needed for the task. Prefer the repository's version when a similarly named installed skill exists. Do not load every skill or turn a skill's workflow into permission for unrelated work.

Codex discovers these same canonical folders through small discovery files under `.agents/skills/`. Keep each discovery file’s name and description in sync with its canonical skill, and link to that skill’s instructions; do not copy workflow bodies. Update discovery files when adding, editing, or retiring a skill. Hermes profile sources must not contain symlinks. If a skill is absent from the session catalog, read its repository file directly. Discovery makes skills available; this instruction governs their use. Keep user instructions and the current task scope authoritative.

Before writing, changing, or pruning tests, read [test-writing](skills/test-writing/SKILL.md). Use the smallest reliable test layer for each material risk, reuse coverage, and give each test a distinct observable failure it detects. Do not require a separate code test for every requirement or duplicate the same contract at every layer.

## Skill evaluation policy

Evaluate skills through realistic agent tasks using each skill's `EVAL.yaml` and synthetic `evaldata/` scenarios. Do not add code-based skill tests, including prose/heading/version assertions or tests of skill-specific bundled helpers. Code tests remain appropriate for NED runtime and evaluation-engine behavior; evaluation-engine tests may use synthetic skill packages to verify isolation and orchestration. Package-boundary checks may verify distribution contents without claiming skill quality.

Document behavioral skill cases as manual/evaluation cases in their feature specs, linked to the skill eval. Report them separately from automated code tests; merely loading YAML or finding a phrase is not a behavioral pass.

## Feature specifications

Use the version-controlled `docs/features/` directory as the canonical home for feature specifications. Every no-ego-dev feature must have its own folder containing an uppercase `SPEC.md`:

```text
docs/features/
  README.md
  task-management/
    SPEC.md
  workspace-recovery/
    SPEC.md
```

The folder names above illustrate the convention; they are not a claim that these specs already exist. Use stable lowercase kebab-case names based on user capabilities, not branch names, issue numbers, implementation files, or releases. A feature is a coherent capability used by a human or agent, including CLI commands, web flows, profile/skill capabilities, installation, and recovery. Group closely related operations into one feature when they share a user outcome; split independently useful capabilities. Do not create a spec for every internal function.

### Format and sources

Write plain Markdown, adapting [GitHub Spec Kit's feature specification template](https://github.com/github/spec-kit/blob/main/templates/spec-template.md) for user scenarios, functional requirements, and measurable outcomes. Use [Gherkin's Given/When/Then conventions](https://cucumber.io/docs/gherkin/reference/) for acceptance scenarios and parameterized examples. This is a documentation convention, not a requirement to install Spec Kit or Cucumber. A Markdown scenario is not automatically an executable test; link it to real tests or a reproducible manual procedure.

`SPEC.md` is the feature's authoritative behavioral contract. Link implementation guides, architecture notes, issues, and skill `EVAL.yaml` files rather than keeping conflicting copies of the same requirements. Existing documents under `docs/` and skill evals remain useful supporting material; they do not replace the required feature spec. Repository-wide QA procedures remain in `QA.md` and applicable QA guides.

### Folder lifecycle and coverage

- Create `docs/features/` and its `README.md` inventory when adding the first specification. The inventory must list every existing and planned feature, its spec link, and its status. Explicitly list any missing specs as coverage gaps; do not imply that an incomplete inventory covers the entire product.
- Backfill a corresponding spec for every existing feature from code, tests, current documentation, and confirmed product decisions. Identify discrepancies and unanswered questions instead of inventing requirements or assuming that current behavior is intended.
- Before implementing a new feature or changing an existing feature's observable behavior, create or update its spec. Extend the existing feature folder for enhancements and fixes rather than creating competing specs for each issue or release.
- Update the spec, linked tests, and inventory with the implementation. Keep stable requirement, journey, and test-case IDs; do not renumber existing IDs when inserting cases.
- On renaming or merging features, update all spec links and preserve traceability to old IDs. Mark removed features as retired and describe the replacement or removal behavior; exclude retired features from active coverage.
- Keep optional diagrams, synthetic fixtures, or supporting design notes in the feature folder and link them from `SPEC.md`. Keep skill eval fixtures under their skill's `evaldata/` directory as required above. Never store runtime databases, secrets, logs, sessions, or local workspaces in a spec folder.
- Colocate automated spec cases under `docs/features/<feature>/tests/TC-NNN.test.js`, with one file per case and named assertions/subtests covering every required variant. Store synthetic fixtures and helpers inside that `tests/` folder. Keep broader regression tests under `tests/`. Use `npm run test:spec -- --all` for the commit gate; select a feature, case, or journey with `--feature`, `--case`, or `--journey` for development. A selected automated case must execute fully; missing files, skips, cancellations, and TODOs fail the gate. Declare skill behavioral cases with `- Level / automation: manual; ...` and link their EVAL.yaml/procedure. The runner reports these as NOT RUN; manual-only selections return nonzero. Separate evaluation evidence is required.

### Required `SPEC.md` content

Every feature spec must contain:

1. **Identity and scope:** feature name, status (`draft`, `planned`, `implemented`, or `retired`), related issues, intended users/agents, the outcome they need, scope, and explicit non-goals. Distinguish proposed behavior from implemented behavior.
2. **Requirements:** stable `FR-001`-style IDs with observable, testable behavior. Include relevant interfaces, data persistence/isolation, ownership, failure behavior, and compatibility constraints. State assumptions and unresolved decisions explicitly.
3. **Critical user journeys:** stable `CUJ-001`-style IDs, actor, user goal, starting state, prerequisites, ordered actions, observable success outcome, and failure/recovery paths. Cover the main journey and relevant first-use, repeat-use, interrupted-use, and cleanup journeys. Explain why each journey is critical.
4. **Detailed test cases for every journey:** stable `TC-001`-style IDs linked to their CUJ and requirement IDs. Include all fields below; a vague checklist such as “test errors” is insufficient.
5. **Coverage and verification:** a requirement → journey → test-case mapping; links to automated test files and test names, or executable manual procedures. Identify unimplemented tests and coverage gaps. Define measurable acceptance criteria without claiming that a written case has passed.

Each detailed test case must specify:

- Purpose, linked journey/requirements, and test level (`unit`, `integration`, `end-to-end`, or `manual`).
- Preconditions, environment/dependencies, exact synthetic input or fixture references, and initial persisted state.
- Ordered actions or commands, including relevant flags and variations.
- Precise expected results at the relevant steps: user-visible output, exit codes or HTTP responses, state changes, external side effects, and side effects that must not occur, as applicable.
- Relevant negative and boundary cases, including missing dependencies/authentication, invalid input, concurrent operations, interrupted execution, retry/idempotency, persistence, and project/user isolation. Mark genuinely inapplicable categories with a short explanation.
- Cleanup/reset instructions and the automated test reference or manual evidence needed to establish a pass.

Use Given/When/Then for the behavioral expectation, followed by procedural detail where necessary. Use example tables when several inputs share the same journey and assertions. Separate credential-free automated cases from live-provider cases; document required authorization and cleanup using the existing QA rules. Never place real credentials in examples or fixtures.

### Minimal structure

Use this outline as a starting point, filling in concrete details rather than leaving placeholders in an implemented spec:

```markdown
# Feature: <name>

Status: <draft|planned|implemented|retired>
Related issues: <links>

## User outcome and scope
<Actors, outcome, scope, non-goals, assumptions>

## Requirements
- FR-001: <observable behavior>

## Critical user journeys
### CUJ-001: <journey name>
<Actor, priority/rationale, prerequisites, starting state, actions,
success outcome, failure/recovery paths>

## Detailed test cases
### TC-001: <case name>
- Journey / requirements: CUJ-001 / FR-001
- Level / automation: <level and test reference, or manual procedure>
- Preconditions / fixtures: <environment, input, initial state>
- Given: <starting condition>
- When: <trigger>
- Then: <observable behavior>
- Steps and assertions: <ordered commands/actions and exact results>
- Variants / negative cases: <inputs and corresponding expectations>
- Cleanup: <reset and side-effect verification>
- Pass evidence: <assertions or redacted manual evidence required>

## Coverage and acceptance
| Requirement | Journey | Test cases | Automated test / manual procedure |
| --- | --- | --- | --- |
| FR-001 | CUJ-001 | TC-001 | <reference> |

## Open questions and coverage gaps
<Unresolved decisions, missing tests, or none>
```

When reviewing a feature change, verify that every critical journey has detailed cases and every requirement maps to coverage. Run the checks appropriate to the implementation and report actual results separately from planned cases. Preserve the distribution's Python test requirement above before any commit.

### Test-case gate for every commit

Before every commit, run all automated feature spec test cases (`TC-*`) across the repository, not only cases for the changed feature. Every automated case and its required variants must pass on the exact candidate contents being committed. Fix failures before committing; do not skip, disable, or weaken cases merely to make the gate pass. If a required dependency or environment is unavailable, report the blocker and do not commit until the affected automated cases can run and pass.

Report manual and unimplemented cases explicitly; neither a skip nor a missing test counts as a pass. Complete required manual acceptance cases before committing, recording redacted evidence separately from runtime state. An unimplemented case is a coverage gap that must be resolved before claiming its feature fully verified. Preserve the separate `python -m pytest` requirement above.

## Default Hermes staging and task completion

The default local Hermes instance (`~/.hermes`) is the skills staging target.
After every completed task in this distribution, run
`node scripts/deploy-hermes-skills.mjs` and verify its result before reporting
staging updated. This synchronizes canonical skills only; it does not restart
Hermes, deploy the CLI, or replace configuration, credentials, sessions or named
profiles. See [skills staging](docs/features/hermes-skills-staging/SPEC.md).
Use [task-management](skills/task-management/SKILL.md) for durable NED goals
(milestones) and tasks. Tasks may belong to a goal; direct user tracker choices
remain authoritative.

## Mandatory completion: merge and local deployment

For every task in this distribution, completion requires applicable checks and
manual acceptance, self-review, merge into remote `main`, and verified
deployment from that merged commit to the default local Hermes instance. The user
has authorized this normal merge/deployment flow; do not repeatedly request it.
Do not mark NED tasks/goals done or send a completion report while any gate remains
pending. A local implementation, draft PR, passing tests, or skills-only copy does
not establish full deployment.

Use an isolated checkout for the task; preserve unrelated working-tree changes.
Fetch main, resolve integration, run the repository's required automated/manual
checks, self-review the exact candidate and require green PR checks, merge, then read back
the remote merged SHA. Deploy only committed merged contents. For CLI/runtime
changes run the canonical checkout installer `bash scripts/install.sh` from the
merged checkout and verify installed commands and generation identity. Run
`node scripts/deploy-hermes-skills.mjs` for canonical skills. Install/update any
affected profile-local plugins, preserve existing user configuration/credentials,
enable only required plugin/toolset entries, and reload affected local Hermes/COM
processes when needed. Verify the running/local installed behavior at the merged
revision, then record merge/deployment evidence and complete the owned NED task.
Never use AWS or named-profile rollout as a substitute for this local target.
If deployment/checks/access fails, keep work open with the actual blocker and
continue safe recovery. Do not bypass hooks, CI, ownership or secret protections.

For every implemented issue, record and watch an exact-candidate demo before
marking acceptance passed. Verify the reported interaction and outcome in
playback using the [demo video procedure](QA.md#demo-video-acceptance).
Put the reviewed video reference and timestamped findings in the PR. Missing
or inconclusive playback blocks issue acceptance.

## Architecture and API maintenance

Keep [architecture](docs/architecture.md) and [API contracts](docs/api.md) current in the same change as affected implementation. Link authoritative feature specs; distinguish source behavior, deployed images and planned OAuth/provider capabilities.

## Local daily eval operations

Use `python3 scripts/daily-evals.py` and [TESTING.md](TESTING.md#daily-computation-on-this-host-and-90-day-github-files) for the owned host schedule. The local machine runs `npm run eval` inside disposable NED containers; `.github/workflows/daily-evals.yml` only validates/uploads public-safe summary files for90days. Do not register a self-hosted Actions runner or upload model/refresh credentials to GitHub.

The owned launchd label is `app.datanav.ned-daily-evals`; private state is `/Volumes/Agent/Codex/runtime/ned-daily-evals`, and its retained locked source checkout is `/Volumes/Agent/Codex/worktrees/daily-evals/no-ego-dev`. Verify the external volume before any checkout/state creation. Preserve dirty/foreign source, existing jobs, local auth, reports and outboxes. Use the official local auth client for refresh and export only selected-provider access credentials into private temporary files. Require GitHub artifact readback before claiming an upload succeeded; model failures and pending/incomplete work never count as passes. Status/uninstall are versioned commands; uninstall preserves authentication, source and result history.

## Production release QA

Publishing the public NED image to `:latest` follows the normal merge and image checks. Promotion to `:prod` is a production release and requires the gate below.

Before promoting to `:prod`, run agent-driven QA on the exact candidate using the [release QA plan](docs/qa/RELEASE_PLAN.md). Bind the release plan and journey map to the applicable core and feature PRD revisions and supported interfaces. Have a fresh `qa-plan-eval` reviewer approve the plan, then delegate execution using `qa` and obtain a separate `qa-audit` approval of the frozen run report.

Require PASS on every applicable required case and retain the candidate identity, reviewed plan, report, audit and evidence links with the release record. A required FAIL, BLOCKED or NOT RUN case, missing evidence, or a candidate change blocks promotion until verified on the exact candidate. Run in an authorized production-equivalent environment. This gate supplements existing release, deployment and authorization requirements.
