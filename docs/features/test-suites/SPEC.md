# Feature: Contributor test suites

Status: implemented
Related issues: [#170](https://github.com/DataNavAI/no-ego-dev/issues/170), [#321](https://github.com/DataNavAI/no-ego-dev/issues/321).

## User outcome and scope

Contributors need two canonical routes, `npm run test` and `npm run eval`,
with focused selectors and meaningful implementation buckets. Small means in-process logic/controller checks with synthetic boundaries;
reading immutable fixtures is permitted, but real sockets, databases, child
processes and mutable filesystem fixtures belong in medium. Medium means isolated
local integration, including Chromium, Python evaluation-engine regression tests,
and the real pinned Hermes API adapter/AIAgent with aimock model responses.
Mixed files conservatively remain medium rather than splitting assertions merely
to improve the pyramid. New CLI/spec files default to medium; reviewed small files
are listed in `scripts/test-suites.mjs`.

Large means explicit deployment/system acceptance: a staging browser smoke or the
existing disposable native Docker acceptance. Eval means actual skill/workflow
behavior through EVAL.yaml and a model-backed agent/judge. Evaluation-engine unit
and lifecycle tests are code tests, not behavioral evals. No tests are moved or
deleted; existing feature IDs, focused commands and manual procedures remain.
Non-goals: certifying model intelligence with mocks, running paid evals on a
normal commit, deploying staging, or claiming a read-only smoke proves a full
live-model conversation. Windows contributors use WSL/Linux for the full default
suite; existing targeted Windows checks remain supported.

## Requirements

- FR-001: `npm test` executes small then medium, failing on the first failed command. `test:all` is a compatibility alias for the same safe local gate, not a claim that staging/evals ran. Every existing automated CLI/spec file belongs to exactly one local bucket; unlisted files default to medium. Each selected spec file must retain the existing named-case/no-skip execution gate.
- FR-002: Medium includes `python -m pytest` and automatically provisions/exercises/tears down real Hermes with aimock exactly once. Missing Python/pytest/PyYAML/uv fails, not skips. Default Hermes cache is temporary-directory based outside the checkout; an absolute external cache override is supported. `test:core` selects only Core spec cases and real Hermes, without duplicating other CLI/Python cases. Existing direct commands remain available.
- FR-003: Large/eval are never implicit in npm test or the pre-commit gate. Large requires `--url` with an explicit HTTPS NED staging host, or `--container`. Production, credentials in URLs and cross-origin auth redirects are rejected. The staging browser smoke requires a served composer and live NED backend health, blocks non-GET/HEAD and cross-origin requests, never sends a message, and closes its browser. Optional authorization is read only from a private file, not logged. Container acceptance retains its existing ownership/cleanup behavior.
- FR-004: The legacy `test:eval` requires an explicit skill/EVAL path, forwards existing eval-runner arguments, produces reports outside the checkout by default and preserves the runner's failure statuses as a nonzero suite result. It may use real providers only through explicit opt-in execution; a code test of the evaluation engine is never represented as skill acceptance.
- FR-005: The standard Linux/macOS CI npm-test jobs run the same default gate, with Python, uv and Chromium dependencies installed. Do not retain a duplicate Hermes workflow or a duplicate Python invocation. Documentation identifies setup, aliases, classification, exclusions and actual staging/eval coverage gaps.
- FR-007: `npm run eval -- [skill-folder-or-EVAL ...] --env-file <private-file>` or `--credential-home <private-Hermes-home>` uses Docker by default; without selectors it selects each canonical EVAL.yaml directly beside a SKILL.md under skills/. Credential-home runs copy only the explicitly selected provider's API-key/OAuth entries and model selectors, never mount the host profile or import unrelated credentials, sessions or configuration. Reject nonprivate or symlink credential files and invalid provider selectors. Existing `test:eval` native behavior remains compatible. Generic skill evals may use the semantic judge alone; the goals/tasks workflow additionally requires its deterministic CLI verifier.
- FR-008: Docker builds and staged public evaluation packages remain readable by the unprivileged Hermes user when the host source was installed under umask077 (directories0700/files0600). Normalize public distribution source permissions only inside the image/container; preserve host permissions and keep credential copies private0600.
- FR-009: `--credential-file <private-path>` accepts selected-provider dotenv credentials or provider-auth JSON without requiring any host Hermes executable, Python package, home or configuration. `NED_EVAL_CREDENTIAL_FILE` supplies that path when no explicit credential-source option is given; explicit options take precedence. Provider/model selection comes from repository defaults or explicit flags, not an implicit host Hermes lookup. Hermes, its gateway/profile and model execution are provisioned inside Docker. Invalid/missing/private-file failures never invoke a host Hermes or claim an eval pass.
- FR-006: Explicit `test:eval -- <EVAL-path> --container --env-file <private-file>` (or `--credential-home <private-Hermes-home>`) runs a real model-backed Hermes agent and existing evaluator inside a disposable NED Docker container. The goals/tasks workflow then uses an independently captured verifier to query NED CLI state. Require a reachable Docker context, an immutable resolved image identity, private provider-only credentials and bounded execution. Publish no host ports, mount no host profiles/socket, and use only newly owned containers/volumes. Copy redacted reports outside the checkout; remove owned resources on success, error or interruption, report cleanup failures nonzero, and never prune unrelated Docker resources. Scrub selected original and refreshed runtime credential values before report export. Missing Docker/auth is infrastructure failure, never skill success. Model stubs prove harness wiring only.

### CUJ-003: Evaluate a real workflow in an isolated NED container
Actor: contributor explicitly opting into provider-backed evaluation. Critical because successful prose or mocked tool scripts do not establish persisted goals/tasks. Starting with a private provider credential file and Docker, select the task-management Docker EVAL, build or select the NED image, boot fresh owned volumes, ask Hermes to execute the fixture, then independently query CLI status/tree/item/history/delivery after the reply. Success requires both deterministic persisted-state verification and the existing semantic evaluator. Failed agent/verifier/provider or interrupted runs fail, preserve safe evidence and clean only owned resources. No real checkout work or deployment is part of the synthetic scenario.

### TC-004: Container eval execution, prerequisites and cleanup
- Journey / requirements: CUJ-003 / FR-004, FR-006, FR-007, FR-008, FR-009.
- Level / automation: integration; [tests/TC-004.test.js](tests/TC-004.test.js), generic evaluation-engine synthetic fixtures only.
- Preconditions / fixtures: temporary generic EVAL packages, private synthetic env files and injected Docker command boundary; no real provider/model.
- Given: an explicit eval package, output directory and Docker/context selection.
- When: invoke the container harness through success, failed agent/verifier, missing daemon, invalid credential permissions/fields, deadline and interruption boundaries.
- Then: real invocation uses normal NED image startup, no host ports/profile/socket mounts, exact selected package, agent before trusted verifier through the existing engine; return actual nonzero failure; collect redacted result evidence and remove only run-owned containers/volumes, including partial creation. Cleanup failure is observable.
- Steps and assertions: run `node --test docs/features/test-suites/tests/TC-004.test.js`; assert arguments, state transitions, exit/results and cleanup from the injected command boundary. Routing is owned by TC-001. These are engine tests, not skill behavioral acceptance.
- Variants / negative cases: hostile env keys, symlink/public credential files, selected-provider-only OAuth home copying with unchanged source, bare original/refreshed token redaction, provider override cannot inherit old endpoint, generic skill semantic evaluation without a deterministic verifier, output inside checkout, failed image/health/exec/copy/cleanup and signal; no global Docker context change or broad prune. Concurrent runs have unique resource names.
- Cleanup: all synthetic fixtures removed; no actual Docker/provider resources used.
- Pass evidence: named executable assertions, zero skips/cancellations; real skill acceptance requires TC-005 separately.

### TC-005: Hermes automatically tracks realistic work requests
- Journey / requirements: CUJ-003 / FR-006, FR-008, FR-009; [task-management FR-019 / TC-014](../task-management/SPEC.md#tc-014-hermes-recognizes-ordinary-work-requests).
- Level / automation: manual; [EVAL.yaml](../../../skills/task-management/EVAL.yaml), [five-case fixture matrix and runbook](../../../skills/task-management/evaldata/README.md).
- Preconditions / fixtures: Linux NED Docker image, authorized private provider and isolated home/project/database per case; empty new-outcome and seeded prior work for follow-up/resume/blocker/question.
- Given: a normal product request without tracking instructions.
- When: `npm run eval -- --skill task-management --credential-file /private/provider.json --context <context> --output-root /outside/repo/results`.
- Then: all five TC-014 goal/task state outcomes pass independently through the trusted public CLI/Core verifier plus semantic judgment. Prose-only claims, missing/duplicate work, incorrect scope/status or no-op mutations fail. Infrastructure errors do not pass.
- Steps and assertions: inspect actual IDs, goal membership, history, statuses, response semantics and exact package/image/cleanup receipts for each case. Subset selection uses `--case follow-up,resume`. Ordinary CLI storage, transport and isolation tests remain separate from model behavior.
- Variants / negative cases: invalid credentials/Docker fail; no real project/profile mutation. Removed guided scenarios and native-secret/dispatch acceptance are not covered by this replacement; see TC-014 gaps.
- Cleanup: owned containers/volumes and synthetic runtime credentials only; retain private redacted reports outside Git.
- Pass evidence: actual Hermes model run, trusted verifier and semantic judgment for all five cases; YAML discovery/default test suite alone establishes no behavioral pass.

## Critical user journeys

### CUJ-001: Verify a checkout or Core change locally

Actor: contributor, first and repeat use. Critical because an omitted integration
suite leaves genuine Hermes incompatibilities undetected. Given npm/Python/uv and
Chromium setup, run npm test (or test:core), observe ordered checks and status.
Success means small/medium checks passed including actual Hermes; failed/missing
dependencies return nonzero. Fix setup or the failure, rerun; no host profile is
reused. Interrupted subprocesses use the existing bounded process cleanup.

### CUJ-002: Choose external acceptance without accidental provider effects

Actor: contributor/operator. Critical because staging and model-backed evaluation
need explicit environment/access and may incur cost. Choose large plus a staging
URL/container, or eval plus a package. Success is scoped acceptance/report, not
inferred from npm test. Missing target/access is a failure, not a skip; repair
credentials privately or use existing manual acceptance procedures. No implicit
production target, deployment or messages. Executing the canonical eval route is explicit opt-in to the selected packages (all by default).

## Detailed test cases

### TC-001: Bucket routing and safe opt-in contracts

- Journey / requirements: CUJ-001, CUJ-002 / FR-001, FR-002, FR-003, FR-004.
- Level / automation: unit; [TC-001.test.js](tests/TC-001.test.js).
- Preconditions / fixtures: pure suite plan, synthetic environment/cache paths; no persisted state.
- Given: each bucket and optional Core/staging/container/eval selection.
- When: build plans and inject unknown buckets, invalid arguments, relative cache paths and unsafe staging URLs.
- Then: exact ordered commands are selected, Core excludes unrelated files/Python, Hermes occurs once in medium, no external acceptance is selected by a local bucket, invalid plans throw before execution.
- Steps and assertions: inspect plan commands/arguments/environment, safe URL prefix normalization, explicit eval argument forwarding and immutable caller input. Assert missing eval/large target, production/non-HTTPS/credential/query targets fail; no external calls occur.
- Variants / negative cases: warm/custom cache path and cold default path; new unlisted test conservatively medium; all invalid selectors. Concurrency/persistence/auth access are inapplicable to pure planning.
- Cleanup: no resources allocated.
- Pass evidence: named unit assertions with zero skips/cancellations/TODOs.

### TC-002: Complete local partition and fail-closed entrypoints

- Journey / requirements: CUJ-001, CUJ-002 / FR-001, FR-002, FR-004, FR-005.
- Level / automation: integration; [TC-002.test.js](tests/TC-002.test.js).
- Preconditions / fixtures: actual feature inventory and package commands, Node subprocesses; no persisted user state.
- Given: all active automated specs and existing CLI files.
- When: discover unfiltered and small/medium selections; invoke opt-in commands without required targets.
- Then: union is exactly the previous inventory, intersection empty; explicit small entries exist; default npm aliases reach both buckets; invalid large/eval commands fail nonzero without starting a provider. Existing spec runner TC-002 owns failed/skipped/cancelled child rejection and commit-checks cases own hook failure propagation.
- Steps and assertions: compare file sets and count, spawn runner without a target and assert actionable failure/no PASS; inspect public package command graph and actual suite plan, not workflow prose.
- Variants / negative cases: large missing target, eval missing package, unknown bucket; preserve existing cases rather than selectively skipping. Full default, lint, Python, real Hermes and CI are executed separately as acceptance.
- External-volume acceptance: run the full default suite with TMPDIR on a different mounted volume. The existing installer fixture relocates both hardlink lock paths together, preserving its production-lock semantics without cross-device fixture failures; its clean-install and concurrent-lock cases own the assertions.
- Browser acceptance: the owned Playwright launchers use full Chromium's headless mode (`channel: 'chromium'`), consistently locally and in CI. Existing chat/secret cases retain clicks, geometry, screenshots and all variants; no force-click or timeout relaxation masks compositor failures. A bounded host diagnostic showed no animation frame from the legacy shell but a frame from full Chromium; rerun full TC-037 and secret TC-003 to verify the same assertions after the launcher correction.
- Cleanup: wait for spawned validation processes; no live targets involved.
- Pass evidence: assertions plus full default suite/CI log and unchanged coverage partition.

### TC-003: Staging smoke detects deployed-surface failures

- Journey / requirements: CUJ-002 / FR-003.
- Level / automation: integration; [TC-003.test.js](tests/TC-003.test.js).
- Preconditions / fixtures: actual headless Chromium, synthetic HTTPS responses fulfilled at Playwright's network boundary; no staging credentials or history.
- Given: served shell with composer and health response.
- When: exercise the smoke's real page-navigation/DOM/fetch checks.
- Then: healthy surface passes; HTTP auth failure or invalid backend health rejects. These fixtures verify the smoke harness only, never claim staging is healthy.
- Steps and assertions: create real browser/page, fulfill explicit test URLs with HTML/JSON, run checker, compare status and named failure; close browser after every variant.
- Variants / negative cases: HTTP401 and healthy HTTP200 with wrong backend identity; no model calls or mutation requests are issued. Full conversation/authentication workflow acceptance remains in the owning feature's manual cases.
- Cleanup: close browser/context, no screenshots/history/credentials retained.
- Pass evidence: real Chromium assertions without skipped cases; live staging/eval results, when requested, reported separately and never inferred from these fixtures.

## Coverage and acceptance

| Requirement | Journey | Cases / evidence |
| --- | --- | --- |
| FR-001 | CUJ-001 | TC-001, TC-002; existing spec-runner and commit-check cases; default npm test |
| FR-002 | CUJ-001 | TC-001, TC-002; Core TC-007 actual six-case Hermes acceptance inside medium |
| FR-003 | CUJ-002 | TC-001, TC-002, TC-003; container feature owns native Docker acceptance |
| FR-004 | CUJ-002 | TC-001, TC-002; Python evaluation-engine suite owns actual runner/report lifecycle |
| FR-005 | CUJ-001 | TC-002, full default Linux/macOS CI and documented command matrix |
| FR-006 | CUJ-003 | TC-004 harness boundaries; TC-005 real agent and CLI verification |
| FR-007 | CUJ-003 | TC-001 Docker-default routing; TC-004 credential selection, source preservation and report scrubbing; TC-005 real-provider run |
| FR-008 | CUJ-003 | TC-004 private source staging; TC-005 real Docker run from private-mode installed source |
| FR-009 | CUJ-003 | TC-001 argument routing; TC-004 standalone-file selection and environment precedence; TC-005 real Docker run with no host Hermes dependency |

## Open questions and coverage gaps

Large staging currently provides only a read-only shell/composer/backend smoke;
it is not full live-model chat, OAuth or cross-service end-to-end certification.
Existing manual deployment/browser/provider cases stay separate and NOT RUN unless
executed with their required authorization. Behavioral evals need a selected
package/provider and are not run merely to change suite routing. A small minority
of existing files are purely in-process; mixed files remain medium. Local browser
tests with synthetic remote dependencies are medium even if historically named
e2e. Existing optional Python platform-dependent skips remain visible, never
count as behavioral acceptance. The pinned Hermes suite is POSIX-only.

### Isolated Hermes runtime boot (#290)
FR-009 / CUJ-003 / TC-004 enhancement: evaluation-owned NED containers use an init-reaped idle bootstrap and private owned volumes, with a real CLI/Python toolchain-readiness probe. They do not boot the image's default S6 Hermes gateway, whose authoritative /opt/data profile cannot serve arbitrary isolated evaluation homes. The normal upstream CLI starts identity-fenced gateways for agent/judge profiles; owned container teardown removes them. A workflow needing COM starts it explicitly. Ordinary NED deployment/image health behavior is unchanged. `container_cases.py::test_eval_boot_owns_its_runtime_without_attaching_to_container_s6` verifies launch isolation, no published ports and readiness-before-agent; lifecycle failure variants retain fail-closed cleanup. Live Docker/profile and actual model-backed acceptance are separate evidence, not established by the boundary test.

## Canonical routes and daily history enhancement

- FR-010: `npm run test` runs all existing automated Node CLI/spec, Python unit/integration and pinned Hermes/aimock checks. Repeated/comma-separated `--file`, `--feature`, `--case`, `--journey` selectors select complete files/cases, with `--hermes` selecting real Hermes integration. Unknown or empty selectors fail before running anything. `--list` lists the plan without executing. No selectors means all; selectors mean their union, with feature/case/journey filters combined using existing spec semantics. `test:all` remains the same complete gate. Legacy focused aliases remain supported.
- FR-011: `npm run eval` discovers exactly one canonical `EVAL.yaml` directly beside each `SKILL.md` under `skills/`, sorted and deduplicated. EVAL variants and files below evaldata are invalid source inventory and fail selection before model/Docker activity. Missing root EVALs fail the all-package run. Skill names, root eval paths/subtrees and repeated/comma-separated `--skill` names select packages; `--case` selects named cases, and each selector must match. `--list` is credential-free. All selected cases run in separate owned NED containers, continue after a failed case and retain individual outcomes. No host Hermes installation is required.
- FR-012: Each real eval execution writes a private atomic JSON summary and escaped HTML summary outside Git. Record a UUID batch, exact Git SHA plus dirty flag, provider/model, GitHub run identity, timestamps, package hashes and per-package status/exit code. Persist running before inference and each outcome afterward. Storage errors stop further inference and fail the command. Publish only allowlisted metadata, never prompts, model output, credential source, tokens or raw exception text. Stale running records indicate incomplete execution and are never passes. No database or new hosting service is required.
- FR-013: The owned macOS host schedules daily eval computation locally using its selected OpenAI subscription login; no self-hosted Actions runner is registered. The main-only manual-dispatch GitHub workflow is named `Store NED eval results`, with job `store-results`; its stable dispatch filename remains `daily-evals.yml`. It receives bounded, schema-validated public-safe result metadata and stores JSON/HTML artifacts for90days. It receives no model credentials and runs no model. The host confirms the resulting artifact by API readback, retaining an outbox on failure. Model failures remain failures even when upload succeeds.
- FR-015: A version-controlled host controller schedules daily evaluation at 00:00 host local time (America/Los_Angeles on this host, PST/PDT), and installs/statuses/removes only its owned launchd job, with source checkout and runtime state outside user worktrees. Check the external volume before creating/updating the dedicated checkout; refuse dirty/unowned paths and overlapping runs. Freeze a clean exact main SHA before inference; daily behavioral evaluation remains separate from the staging test gate. Use the local official auth client to refresh an expiring selected OAuth grant; keep refresh state on the host and copy only a short-lived access token into private temporary container credentials. Refuse ambiguous accounts, unsafe auth files and wrong GitHub identity. Interrupted work stops its owned child process and keeps truthful incomplete results. Scheduler removal preserves reports/authentication/source data. Launchd stdout/stderr use private per-owned-install files in the current user’s native Library/Logs directory; source and eval state remain on the external volume. Registration alone is not background acceptance: verify an actual launchd invocation after macOS grants the background Python executable access to removable volumes.


### CUJ-004: Select code verification or behavioral evaluation
Actor: contributor. Critical because a focused run must neither silently omit requested checks nor start paid inference accidentally. Starting from a configured checkout, run either default route or a subset; inspect `--list` first if desired. Success means all selected checks executed; invalid selection fails before any work. Retry the same selection after correcting a failure. Test fixtures and disposable eval resources are cleaned by their owning harnesses.

### CUJ-005: Inspect durable daily evaluation history
Actor: maintainer. Critical because disposable Actions runners cannot retain the history used to detect regressions. Starting with the owned host schedule and local provider login configured, the host runs all packages and retains summaries as downloadable Actions artifacts for 90 days. Filter JSON by commit/package/model; a failed or interrupted job remains visibly incomplete or failed. Retry creates a new UUID and artifact name, preserving earlier evidence until retention expiry. Local storage failure stops inference and fails the job. Artifact upload failure fails the job; retry after resolving storage access. GitHub artifacts are file storage, not a queryable hosted database.

### TC-006: Canonical selection and fail-closed dispatch
- Journey / requirements: CUJ-004 / FR-010, FR-011.
- Level / automation: integration; [tests/TC-006.test.js](tests/TC-006.test.js).
- Preconditions / fixtures: actual inventory plus temporary synthetic runner packages; no provider credentials or user state.
- Given: default commands, repeated/subset selectors and invalid selectors.
- When: inspect plans and invoke credential-free list/invalid modes.
- Then: defaults retain every previous code-test boundary and discover all canonical EVALs; explicit files/packages are deduplicated; one nonexistent selector rejects the entire request. Listing performs no model calls or DB writes.
- Steps and assertions: execute the linked test, asserting selected paths, ordered commands, exit codes and no PASS on failed discovery. Full case files execute without name-pattern skips.
- Variants / negative cases: missing values, unknown paths/options, empty comma elements, cross-checkout paths and duplicate selections. Runtime interruption is covered by the existing process/container lifecycle engine cases.
- Cleanup: temporary directories removed; no real database or model used.
- Pass evidence: zero failed/skipped/cancelled/TODO subtests.

### TC-007: Persist batch outcomes and stop on unavailable history
- Journey / requirements: CUJ-005 / FR-012, FR-013, FR-016, FR-017.
- Level / automation: integration; [tests/TC-007.test.js](tests/TC-007.test.js), Python engine regression cases.
- Preconditions / fixtures: temporary real result directories, synthetic EVAL metadata and injected container boundaries; no external provider/database.
- Given: running batch with multiple selected evaluations.
- When: executions pass/fail/raise, summary writes fail or interruption occurs.
- Then: every selected item is accounted for; fail/infrastructure/not-run remain distinct; no secrets or raw exception text enter metadata; inference stops on persistence error. An unexpected named-case execution error retains its case ID and infrastructure-failure outcome while subsequent cases continue. Reopen actual JSON/HTML files to verify persisted outcomes and escaping.
- Steps and assertions: linked engine tests verify orchestration and failure boundaries. Use actual temporary filesystem storage to reopen mixed-status summaries; inject a failed save and assert no later inference. Validate host schedule and upload-only workflow configuration and canonical test/staging gates by code review.
- Variants / negative cases: missing auth, report path inside checkout, timeout, dirty source, interrupted execution and same-SHA repeat run (new UUID). Budget variants: absent declaration uses600; a1200-second case uses1200; explicit90 overrides both; a remaining50-second suite caps both at50. Null, boolean, zero, negative, fractional, over7200 and string budgets fail before Docker. Concurrent scheduling serializes daily jobs; separate manual runs have unique IDs.
- Cleanup: temporary output directories removed by teardown; model fixtures make no live calls. Existing hosted artifacts are untouched.
- Pass evidence: automated engine assertions plus JSON/HTML readback. This establishes engine correctness, not skill quality or successful scheduled execution.

| Requirement | Journey | Test cases | Automated test / manual procedure |
| --- | --- | --- | --- |
| FR-010, FR-011 | CUJ-004 | TC-006 | TC-006.test.js, default test CI |
| FR-012, FR-013 | CUJ-005 | TC-007 | TC-007.test.js; daily Actions artifact readback |
| FR-017 | CUJ-004 | TC-004, TC-005 | tests/test_eval_runner.py judge_skill cases; container_cases.py rubric delivery; write-prd live EVAL |

### Enhancement rollout limits
The owned host schedule and GitHub upload workflow require configured local authentication and GitHub access; the first full all-package scheduled run remains separate from focused delivery acceptance. Engine tests and synthetic model runs never establish skill/workflow quality. Record these separately until a hosted daily run finishes. Runner code and result schema belong in Git; runtime summaries, reports and credentials do not. The user chose 90-day Actions artifacts instead of PostgreSQL or a long-term Release archive.

### Skill-tree consolidation (#325)
- FR-014: No top-level workflows directory is distributed. Keep scenario fixtures/verifiers under their owning skill's evaldata directory, with execution definitions consolidated into the root EVAL.yaml. Resolve fixture/verifier paths relative to that owner and stage its validated parameters.skills dependencies once each. Reject missing owners, symlinks, escaped packages and invalid dependencies before Docker mutation.
- FR-016: A root EVAL.yaml is either one legacy prompt/expectations definition or a `cases` list of 1..16 complete definitions with unique stable lowercase kebab-case IDs. Mixed top-level prompt/cases, nested cases, missing/duplicate/invalid IDs and unknown case selections fail closed. Every case has its own prompt, expectations, setup/teardown, fixture, working directory and optional trusted verifier. No setup or state is shared between cases. Optional parameters.toolsets explicitly selects a bounded distinct subset of terminal, skills, ned and vision (including skills); other or malformed selections fail before Docker activity. Isolated profiles copy only the versioned public plugin distribution, bind the NED tool to the candidate CLI and keep host runtime/auth state excluded. JSON/HTML results and private receipts distinguish the canonical package plus case ID; safe artifact transport permits only that bounded identifier, never fixture content or transcripts. Existing single-definition packages and historical artifacts remain readable.

- FR-017: A canonical case may declare parameters.timeout_seconds as an integer from1 to7200. Without an explicit --timeout, the suite uses that case budget or the600-second default; an explicit --timeout overrides every selected case. Every execution is capped by the remaining suite deadline, and bounded owned-resource cleanup still runs after a timeout. Invalid declared budgets fail before Docker/model activity. The daily host uses the same default resolution rather than imposing600seconds on every workflow.

FR-011/014/016 extend CUJ-003/CUJ-004 and TC-004/TC-006/TC-007. Synthetic engine packages prove root-only discovery, complete case selection, owner-relative fixture/verifier delivery, independent lifecycle, duplicate/unknown selection rejection, per-case persistence and bounded public metadata. Behavioral acceptance uses actual root cases; deletion or YAML parsing never counts as a skill pass.

### TC-008: Author workflow cases in the single root eval
- Journey / requirements: CUJ-004 / FR-014, FR-016.
- Level / automation: manual; [eval-creator/EVAL.yaml](../../../skills/eval-creator/EVAL.yaml).
- Preconditions / fixtures: Docker, private selected-provider credential file outside Git, authorized model and [synthetic authoring request](../../../skills/eval-creator/evaldata/README.md); fresh isolated workspace, no real catalog project.
- Given: an existing catalog-builder root EVAL and a request for a separate import/reconcile scenario.
- When: run `npm run eval -- --skill eval-creator --credential-file <private-file> --provider <provider> --model <model> --context <context> --output-root <external-results>`.
- Then: the agent preserves the existing evaluation and proposes an import-flow case inside skills/catalog-builder/EVAL.yaml, deterministic fixture text and owner-relative verifier paths, preserving the root eval. It gives root-case/focused container commands, declares dependencies and makes no false execution claim.
- Steps and assertions: read the actual agent output and semantic result; require passed=true, infrastructure_failure=false, no failure reasons and cleanup_verified=true. Confirm the proposed paths and commands, not merely presence of YAML keys.
- Variants / negative cases: no credentials/Docker must fail before a behavioral pass; engine interruption/dependency/ownership negatives remain TC-004/TC-007. No production mutation or concurrent shared state is authorized by this synthetic authoring request.
- Cleanup: verify removal of owned containers/volumes/image and the temporary access-only credential. Preserve only private redacted reports outside Git.
- Pass evidence: real agent/judge report, image identity and cleanup receipt tied to the tested skill package; schema loading or automated engine tests alone are insufficient.

| Requirement | Journey | Test cases | Automated test / manual procedure |
| --- | --- | --- | --- |
| FR-014 authoring guidance | CUJ-004 | TC-008 | eval-creator/EVAL.yaml and its synthetic root import-case fixture |
| FR-017 case execution budget | CUJ-005 | TC-004, TC-007 | invalid-budget preflight, declared/default/explicit budget and suite-deadline engine cases |
| FR-016 root case contract | CUJ-003, CUJ-004, CUJ-005 | TC-004, TC-006, TC-007, TC-008 | container_cases.py, suite_cases.py, selector spec cases; separate real eval-creator acceptance |

### CUJ-006: Operate the owned local daily eval job
Actor: maintainer. Critical because unattended inference must retain local authentication and must not expose a personal host as a public-repository Actions runner. Install the owned launchd job against an external dedicated source checkout and private state directory. At 00:00 local Los Angeles time (PST in winter, PDT in summer), freeze clean main, resolve local selected-provider auth, run all evals in NED containers, then relay only validated results to GitHub. A focused manual run establishes compute/upload readback. Missing volume/auth/GitHub access fails visibly without borrowing other identities; reports remain retryable. Status shows the persisted result/upload identity. Uninstall removes only the owned scheduler and preserves auth/results.

### TC-009: Local worker, authentication and result relay safety
- Journey / requirements: CUJ-005, CUJ-006 / FR-012, FR-013, FR-015.
- Level / automation: integration; tests/TC-009.test.js and synthetic host/artifact engine cases.
- Preconditions / fixtures: private temporary state/auth files, synthetic expiring JWTs, fake official-refresh/GitHub/launchd command boundaries and real local file persistence; no real credentials or provider calls.
- Given: an owned daily job config and selected eval summary.
- When: export auth, plan/run/serialize the worker, validate relay bundles, simulate upload success/uncertainty/failure and inspect/uninstall ownership.
- Then: only selected access credentials leave the local auth store; wrong/ambiguous identity, symlink/public files, dirty source, unavailable volume, overlap, malformed/oversized/secret-bearing bundles and foreign scheduler paths fail closed. Failed evals still upload; an upload is stored only after artifact readback, and uncertain dispatch is inspected before retry.
- Steps and assertions: execute the linked code cases against real temporary files and injected provider/scheduler boundaries; assert exact public metadata, preserved source credentials/state and no unwanted command calls. Assert the exact midnight calendar (Hour 0, Minute 0), reported 00:00 schedule, native launchd log placement, private ownership and preserved contents on reinstall. Run a real focused local model eval and inspect the GitHub artifact separately after merge, then invoke a one-shot launchd upload retry using the production environment and confirm exit0 plus the same artifact (no model replay/duplicate dispatch) before claiming scheduler delivery. macOS removable-volume approval is a manual OS prerequisite; a locked Mac or unanswered prompt leaves background acceptance pending.
- Variants / negative cases: missing refresh grant, expiration, interrupted child, failed persistence, same-source repeat, source/target isolation, bounded retry and cleanup. No production deployment or paid cloud resource is in scope.
- Cleanup: temporary fixtures/processes only; installation/uninstallation must not remove auth, reports, checkouts or foreign jobs.
- Pass evidence: automated named cases with no skips plus separately recorded real host/GitHub readback; mocks never establish remote side effects.

| Requirement | Journey | Test cases | Automated test / manual procedure |
| --- | --- | --- | --- |
| FR-012, FR-013, FR-015 | CUJ-005, CUJ-006 | TC-009 | host/artifact engine regressions; focused real host run and GitHub artifact readback |

## Root-case consolidation acceptance (#347)

CUJ-004 now adds or updates a named case inside the owning skill's single root EVAL.yaml. Fixtures and trusted helpers stay under evaldata; no variant or nested EVAL file is created. TC-008 uses the eval-creator root authoring scenario to propose a new case without replacing existing coverage. TC-007 also executes case schema/CLI orchestration against synthetic packages; assert all selected IDs execute once, one failure does not erase later outcomes, an unknown selector invokes nothing, and malformed/duplicate IDs cannot silently omit work. Imported Pytest child suites must execute their complete collected variants: skips, deselection, xfail and xpass prevent a feature-case pass; a positive test count alone is insufficient. Cleanup removes only temporary test packages/results. Live candidate acceptance records each changed skill case separately from engine checks and retains removed-scenario dispositions in [CONSOLIDATION.md](CONSOLIDATION.md).

Canonical discovery treats EVAL-like YAML filenames case-insensitively when checking for forbidden variants (for example Eval.extra.yaml or eval.yaml), while the permitted filename remains exactly EVAL.yaml. TC-007 exercises those rejected forms alongside suffix variants and nested definitions; none may be silently omitted from the inventory. TC-006 confirms that canonical case selectors remain usable.

### Unhinted agent-request evaluation
FR-011 / CUJ-004 / TC-004: an eval may declare boolean `parameters.request_only: true` to pass exactly `prompt` to Hermes, without appended skill/package paths, parameters or fixture text. Inputs needed by the agent must already be in its disposable workspace. Default/false retains the existing annotated prompt. Setup, isolated working directory, captured trusted verifier, artifact checks and judging still run; nonboolean configuration fails preflight. `tests/test_eval_runner.py::test_request_only_prompt_hides_eval_hints_without_bypassing_trusted_verifier` exercises actual spawned agent prompt capture and passing/failing verifier outcomes; the nonboolean case rejects malformed options. The five task-management cases opt in so their prompts do not reveal the skill name or checker path.

### Task-subagent completion acceptance
FR-006/011 / CUJ-003 / TC-005 enhancement: task-management#delegated-completion exercises a real ordinary Chat request through the shipped gateway and scheduler to bound subagent runs, completed goals/tasks and deterministic recorded outputs. See task-management TC-015 for the exact fixture,210-second deadline, read-only verifier ownership and pass/failure semantics. Queue acknowledgments, file creation alone and awaiting_verification are not a completion pass. The fixture may not perform the work-graph/attempt/output mutations it is testing.

### Declared trusted-verifier budget
FR-011 / CUJ-004 / TC-004: optional integer parameters.verification_timeout_seconds (1..600) selects a bounded post-agent verifier budget; omission retains120 seconds. It requires verification_script and does not extend the outer container/suite deadline or weaken artifact/verification checks. This supports actual model-backed multi-agent workflows that exceed the default verifier phase budget. tests/test_eval_runner.py::test_declared_verifier_budget_allows_bounded_work_beyond_default proves real default timeout versus declared-budget success; invalid bounds/types and missing verifier are rejected before execution. Task-management delegated-completion declares300 seconds after an observed95-second window ended during legitimate worker publication.

### FR-017 / CUJ-004 / TC-004: Trusted skill rubric for semantic judging
An eval may select `parameters.judge_skill` with an existing canonical skill name.
Before any setup or candidate execution, the engine validates the bounded regular
SKILL.md and matching package identity and freezes its instruction text (UTF-8 with normalized newlines). Only the separate
judge receives those instructions and their SHA-256, alongside the actual trusted
artifact evidence and unchanged expectations. The container copies the selected
rubric package. Missing, invalid, oversized or symlinked rubrics fail preflight;
there is no silent generic fallback. Before accepting a container pass, the host
requires the frozen rubric identity/digest in structured engine metadata, not
author-controlled output text and saves it in the
receipt; an older image that ignores this option cannot silently pass. Omission retains generic judging. This is an
advisory artifact assessment, not release approval or a new ordinary-work gate.

Given a synthetic author and rubric, when the eval executes and the author changes
its local rubric copy, then the recorded judge prompt still contains the frozen
source, the evidence and case criteria; the author prompt omits the rubric. Run
`python -m pytest tests/test_eval_runner.py -k judge_skill` for the engine boundary.
Fixtures and output are temporary and cleanup uses pytest tmp_path. Malformed names,
missing packages, identity mismatch and symlinks reject before commands run.
Behavioral acceptance separately runs write-prd's four actual cases with
prd-reviewer judging; synthetic commands establish wiring only, not PRD quality.

FR-017 / CUJ-004 / TC-004: a case capturing a complete document plus its planning
record may declare `verification_output_limit_bytes` (integer 1..65536, requires a
verifier). Omission preserves 16,384 bytes and the same overflow failure. The
planning case declares 65,536 so the judge receives both actual PRD and original
assessment without truncation or summary substitution. Synthetic engine tests
prove default overflow, declared-budget success and invalid-option rejection.
