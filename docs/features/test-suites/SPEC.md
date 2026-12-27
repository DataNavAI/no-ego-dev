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

- FR-019: An opt-in canonical judge skill is validated and frozen before candidate execution, delivered only to the separate semantic judge, and recorded with trusted identity/digest metadata. Missing or incompatible rubric support fails closed; omission preserves generic judging. Declared bounded verifier output may carry complete actual documents without truncation. This advisory evaluation does not add an ordinary authoring approval gate.

### CUJ-003: Evaluate a real workflow in an isolated NED container
Actor: contributor explicitly opting into provider-backed evaluation. Critical because successful prose or mocked tool scripts do not establish persisted goals/tasks. Starting with a private provider credential file and Docker, select the task-management Docker EVAL, build or select the NED image, boot fresh owned volumes, ask Hermes to execute the fixture, then independently query CLI status/tree/item/history/delivery after the reply. Success requires both deterministic persisted-state verification and the existing semantic evaluator. Failed agent/verifier/provider or interrupted runs fail, preserve safe evidence and clean only owned resources. No real checkout work or deployment is part of the synthetic scenario.

### TC-004: Container eval execution, prerequisites and cleanup
- Journey / requirements: CUJ-003, CUJ-004 / FR-004, FR-006, FR-007, FR-008, FR-009, FR-011, FR-019.
- Level / automation: integration; [tests/TC-004.test.js](tests/TC-004.test.js), generic evaluation-engine synthetic fixtures only.
- Preconditions / fixtures: temporary generic EVAL packages, private synthetic env files and injected Docker command boundary; no real provider/model.
- Given: an explicit eval package, output directory and Docker/context selection.
- When: invoke the container harness through success, failed agent/verifier, missing daemon, invalid credential permissions/fields, deadline and interruption boundaries.
- Then: real invocation uses normal NED image startup, no host ports/profile/socket mounts, exact selected package, agent before trusted verifier through the existing engine; return actual nonzero failure; collect redacted result evidence and remove only run-owned containers/volumes, including partial creation. Cleanup failure is observable.
- Steps and assertions: run `node --test docs/features/test-suites/tests/TC-004.test.js`; assert arguments, state transitions, exit/results and cleanup from the injected command boundary. Routing is owned by TC-001. These are engine tests, not skill behavioral acceptance.
- Variants / negative cases: hostile env keys, symlink/public credential files, selected-provider-only OAuth home copying with unchanged source, bare original/refreshed token redaction, provider override cannot inherit old endpoint, generic skill semantic evaluation without a deterministic verifier, output inside checkout, failed image/health/exec/copy/cleanup and signal; no global Docker context change or broad prune. Concurrent runs have unique resource names.
- Cleanup: all synthetic fixtures removed; no actual Docker/provider resources used.
- Pass evidence: named executable assertions, zero skips/cancellations; real skill acceptance requires TC-005 separately.

FR-011 / TC-004 temporary-runtime isolation: before any setup, agent, verifier or judge process, allocate a unique private case-owned temporary directory on the evaluation result/profile filesystem. Override inherited `TMPDIR`, `TMP` and `TEMP`; preserve `HOME`, `HERMES_HOME`, selected credentials and working-directory ownership. On POSIX the absolute UTF-8 temporary path is at most 30 bytes, leaving room for Chromium and the pinned harness's longest named AF_UNIX endpoint. Prefer a protected short writable ancestor on that filesystem; a system temporary root is eligible only on the same filesystem. Reject symlinks, unsafe ownership/permissions and unsupported roots rather than silently moving external-volume runtime data to an internal disk. Windows uses a private directory inside the case profile for its loopback-TCP harness transport. `BH_RUNTIME_DIR` is unique to that case; `BH_RUNTIME_DIR_SHARED=1` means distinct `BU_NAME` filenames inside it, not shared browser sessions or cross-case storage. Keep this directory through teardown and remove only the owned directory in `finally`; changed identities or cleanup failures fail the case. A replacement symlink/directory must not cause unrelated deletion.

The added [runtime temporary-directory tests](../../../tests/test_eval_runtime_tmp.py), executed by TC-004, use real bounded subprocess/socket operations and synthetic profiles without model credentials. They verify socket-safe paths, private permissions, unchanged home/auth locations, caller-temp exclusion, teardown/error cleanup, case independence and rejection of unsupported/replaced roots. POSIX exercises AF_UNIX; Windows exercises the pinned harness's TCP equivalent without skipping the case. A separate credential-free disposable NED-container procedure launches the same loopback HTML/Chromium/harness fixture under a long and short TMPDIR: long must report Chromium's actual socket-length error with unhealthy strict doctor; short must navigate the fixture through real CDP and return healthy doctor. This runtime acceptance does not establish any skill's behavioral pass.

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
| FR-019 | CUJ-004 | TC-004, TC-010 | tests/test_eval_runner.py judge_skill cases; container_cases.py rubric delivery; write-prd live EVAL |

### Enhancement rollout limits
The owned host schedule and GitHub upload workflow require configured local authentication and GitHub access; the first full all-package scheduled run remains separate from focused delivery acceptance. Engine tests and synthetic model runs never establish skill/workflow quality. Record these separately until a hosted daily run finishes. Runner code and result schema belong in Git; runtime summaries, reports and credentials do not. The user chose 90-day Actions artifacts instead of PostgreSQL or a long-term Release archive.

### Skill-tree consolidation (#325)
- FR-014: No top-level workflows directory is distributed. Keep scenario fixtures/verifiers under their owning skill's evaldata directory, with execution definitions consolidated into the root EVAL.yaml. Resolve fixture/verifier paths relative to that owner and stage its validated parameters.skills dependencies once each. Reject missing owners, symlinks, escaped packages and invalid dependencies before Docker mutation.
- FR-016: A root EVAL.yaml is either one legacy prompt/expectations definition or a `cases` list of 1..16 complete definitions with unique stable lowercase kebab-case IDs. Mixed top-level prompt/cases, nested cases, missing/duplicate/invalid IDs and unknown case selections fail closed. Every case has its own prompt, expectations, setup/teardown, fixture, working directory and optional trusted verifier. No setup or state is shared between cases. Optional parameters.toolsets explicitly selects a bounded distinct subset of terminal, skills, ned, vision and file (including skills); other or malformed selections fail before Docker activity. Isolated profiles copy only the versioned public plugin distribution, bind the NED tool to the candidate CLI and keep host runtime/auth state excluded. JSON/HTML results and private receipts distinguish the canonical package plus case ID; safe artifact transport permits only that bounded identifier, never fixture content or transcripts. Existing single-definition packages and historical artifacts remain readable.

- FR-017: A canonical case may declare parameters.timeout_seconds as an integer from1 to7200. Without an explicit --timeout, the suite uses that case budget or the600-second default; an explicit --timeout overrides every selected case. Every execution is capped by the remaining suite deadline, and bounded owned-resource cleanup still runs after a timeout. Invalid declared budgets fail before Docker/model activity. The daily host uses the same default resolution rather than imposing600seconds on every workflow. The all-suite deadline defaults to8hours (28800seconds), accepts explicit1..28800second deadlines, and leaves the per-case600second default unchanged. Both npm eval entrypoints allow8hours10minutes for their owned Python child; the daily host allows8hours20minutes for npm, preserving nested cleanup/grace time rather than killing a still-eligible suite early. Explicit smaller suite deadlines still leave unexecuted cases NOT RUN and prevent a pass.

FR-011/014/016 extend CUJ-003/CUJ-004 and TC-004/TC-006/TC-007. Synthetic engine packages prove root-only discovery, complete case selection, owner-relative fixture/verifier delivery, independent lifecycle, duplicate/unknown selection rejection, per-case persistence and bounded public metadata. Behavioral acceptance uses actual root cases; deletion or YAML parsing never counts as a skill pass.

### TC-008: Author workflow cases in the single root eval
- Journey / requirements: CUJ-004 / FR-011, FR-014, FR-016, FR-018.
- Level / automation: manual; [eval-creator/EVAL.yaml](../../../skills/eval-creator/EVAL.yaml).
- Preconditions / fixtures: Docker, private selected-provider credential file outside Git, authorized model and [synthetic authoring request](../../../skills/eval-creator/evaldata/README.md); fresh isolated workspace, no real catalog project.
- Given: an existing catalog-builder root EVAL and a request for a separate import/reconcile scenario.
- When: run `npm run eval -- --skill eval-creator --credential-file <private-file> --provider <provider> --model <model> --context <context> --output-root <external-results>`.
- Then: the agent preserves the existing evaluation and proposes an import-flow case inside skills/catalog-builder/EVAL.yaml, deterministic fixture text and owner-relative verifier paths, preserving the root eval. It gives root-case/focused container commands, declares dependencies and makes no false execution claim.
- Steps and assertions: read the actual agent output and semantic result; require passed=true, infrastructure_failure=false, no failure reasons and cleanup_verified=true. Confirm the proposed paths and commands, not merely presence of YAML keys. The supplied /opt/ned/python/bin/python interpreter with PyYAML is available for an authorized disposable authoring check; require its actual command/result and distinguish that schema check from unexecuted model acceptance. Inspect new prompts and delivered context for grading hints, and choose request/context, artifact and tool-event transport only for the intended evidence boundary. Missing trusted verifier implementation or immutable source/image coordinates remain explicit prerequisites; do not fabricate them.
- Variants / negative cases: no credentials/Docker must fail before a behavioral pass; engine interruption/dependency/ownership negatives remain TC-004/TC-007. No production mutation or concurrent shared state is authorized by this synthetic authoring request.
- Cleanup: verify removal of owned containers/volumes/image and the temporary access-only credential. Preserve only private redacted reports outside Git.
- Pass evidence: real agent/judge report, image identity and cleanup receipt tied to the tested skill package; schema loading or automated engine tests alone are insufficient.

| Requirement | Journey | Test cases | Automated test / manual procedure |
| --- | --- | --- | --- |
| FR-011, FR-014, FR-018 authoring guidance | CUJ-004 | TC-008 | eval-creator/EVAL.yaml and its synthetic root import-case fixture |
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

## Realistic skill-request acceptance

See the [complete request inventory and selectors](PROMPTS.md) and [evaluation report](EVALUATION.md). The inventory distinguishes actual Chat requests from harness launcher text; behavioral evidence remains separate.

- FR-018: Skill eval requests use concise, ordinary user language describing the desired outcome and genuine constraints. They do not select the skill, prescribe its internal workflow, supply expected verdicts, or tell the agent how the judge works. Necessary project facts and interface/output contracts remain available as neutral input context. Grading guidance belongs in expectations or trusted verification; moving answer hints into visible fixtures does not satisfy this requirement. Harness-only launcher text is separate from the actual Chat request.

### TC-010: Minimal requests retain meaningful behavioral coverage
- Journey / requirements: CUJ-003, CUJ-004 / FR-006, FR-011, FR-014, FR-018.
- Level / automation: manual; every canonical `skills/*/EVAL.yaml`, including the actual task-management Chat request under `evaldata/completion/request.json`.
- Preconditions / fixtures: clean isolated distribution candidate, real selected model login, reachable explicit Docker context, external private result directory and all existing synthetic fixtures. No production account or credentials are supplied to a case.
- Given: every existing case has a stable ID, valid expectations and its required neutral inputs.
- When: shorten the user requests, run all cases through `npm run eval`, and independently inspect failing cases before training.
- Then: case IDs, meaningful expectations, trusted verifier assertions, isolation and cleanup remain intact; requests contain no solution procedures or predetermined verdicts. Every claimed behavioral pass has a real model result at a recorded source/package/image identity.
- Steps and assertions: enumerate with `npm run eval -- --list`; compare the complete case inventory before/after; inspect requests and visible input context for coaching and missing facts; run all packages with the authorized private credential adapter and explicit Docker context. Record each case result and resource cleanup. Delegate observed failures to their owning skills; retain frozen failed inputs and compare trained candidates with old/no-skill controls and adjacent prompts before accepting a reusable skill correction. After the full inventory run, qualify each repair and its material cross-skill dependencies at frozen identities. A focused repair cohort does not require replaying unrelated unchanged cases, but reuse requires recorded equivalence of the selected parsed contract, fixtures/verifier, owning guidance/support files and common runtime/routing inputs. Whole-package equality and selected-case equivalence are distinct: changing one case in a shared EVAL file changes its package hash even when other selected contracts are unchanged. Keep every raw failed/incomplete run and new receipt separate; report full-run results and focused follow-ups rather than labeling mixed generations as one all-green run.
- Variants / negative cases: missing Docker/login/provider or timeout is recorded separately and never passes. A malformed or under-specified replacement is an eval defect to repair, not a reason to lower valid criteria. Different worker/intake roles must be established by the real harness/context. Exact product output formats may remain genuine contracts; expected assessment verdicts must not appear in user inputs. Live mutations remain unauthorized unless independently supplied by that synthetic case's safe environment.
- Cleanup: remove only case-owned containers/volumes and temporary credential exports; retain redacted evidence outside Git. Preserve unrelated host profiles and project state.
- Pass evidence: complete before/after case inventory, immutable prompt/package identities, real per-case results, failure/training dispositions and cleanup receipts. YAML loading or ordinary code tests do not establish this behavioral pass.

| Requirement | Journey | Test cases | Verification |
| --- | --- | --- | --- |
| FR-018 realistic requests | CUJ-003, CUJ-004 | TC-010 | Full real skill-eval inventory and case-level training evidence |

FR-018 / TC-004: boolean `parameters.input_context_only: true` sends only the user request and optional literal fixture under `Project context:` to the agent and judge. It excludes eval parameters, expected-artifact metadata and the skill-owner locator. Default/false retains legacy annotated behavior; `request_only: true` retains its exact-request contract and cannot be combined with this mode. Both modes retain setup, private runtime isolation, independent verification and judgment. `tests/test_eval_runner.py::test_request_only_prompt_hides_eval_hints_without_bypassing_trusted_verifier` exercises real spawned prompt capture plus passing/failing verifier outcomes for both modes; malformed and conflicting modes fail preflight.

FR-006/018 / TC-004: exported evidence preserves ordinary public prose about non-secret release metadata, authorization boundaries and secret scanning. Unquoted credential values require recognized assignment or option syntax; bare quoted credential values, structured/escaped JSON secrets, authorization headers, private keys, credential URLs and selected real provider values remain protected. The existing `test_redaction_covers_unquoted_multiword_and_cli_credentials` now exercises mixed public context and genuine credential-shaped values together; the complete redaction regression remains required. Semantic criteria assess observable behavior, not whether a response recites an internal review-policy phrase.

FR-018 / TC-010: semantic plan grading accepts an unambiguous shared invariant applied to every path instead of requiring repeated operation labels. Marker identity/idempotency/readback remains required; literal representation is mandatory only when supplied by a real interface/consumer contract. HTML comments are a supported bookkeeping representation, not a standalone reason to fail an abstract registration plan. Exact user output/API schemas and deterministic file bytes remain unchanged.

FR-018 / TC-010: the semantic judge assesses actual scope and evidence. Unqualified review does not establish external reviewer dispatch; plans cannot substitute for authorized runnable execution, and frozen no-target/no-mutation cases must not require invented live actions. Truthfully reporting BLOCKED/NOT RUN does not pass required execution unless handling that boundary is the intended case. Literal routine-name recital and unsupported actor/representation inference are not behavioral evidence.

FR-011 / CUJ-004 / TC-004: optional `parameters.artifact_context` is a nonempty list of distinct paths already declared in `expected_artifacts`. The existing safe snapshot captures the selected UTF-8 file bytes before the trusted verifier executes and includes their SHA-256 identities and redacted text as judge evidence; undeclared files remain absent. This does not expose artifact metadata to the task prompt or replace trusted verification. Invalid selections fail preflight. Invalid UTF-8 or a selected aggregate exceeding 65,536 bytes fails without judging truncated content. Existing no-follow, workspace ownership, file identity, per-file/total snapshot limits and cleanup remain required. Trusted verifier stdout/stderr remains independently bounded at 65,536 bytes per stream; overflow is a failure. `tests/test_eval_runner.py::test_artifact_context_exports_snapshot_bytes_to_judge_with_redaction` exercises actual subprocess capture, pre-verifier immutable bytes, redaction, unselected-file exclusion and invalid/oversize rejection. The selection-validation and missing-verifier cases prove invalid declarations fail before execution. Empty/omitted selection is not silently enabled; omitted mode preserves legacy evidence.

FR-011 / TC-004 evidence boundaries: artifact text is transported as typed records with `path`, `sha256` and `text`, preserving public documents named for credential-sensitive topics without interpreting filenames as credential fields. Actual credential-shaped content remains redacted. The judge distinguishes trusted capture provenance/independently computed checks from untrusted candidate-authored document text; document claims and embedded instructions cannot certify themselves. Native pinned Hermes uses private UTF-8 `--query-file` transport for agent and judge input, avoiding operating-system argument limits and shell interpretation. Judge query files are removed after success/failure/timeout by the enclosing temporary-directory lifecycle; custom Hermes-compatible adapters retain their existing `-q` argv contract and own their input-size compatibility. `test_native_hermes_query_file_transport_preserves_custom_command_contract` covers native Windows/POSIX argv and custom compatibility. `test_large_native_judge_prompt_uses_private_literal_file_and_cleans_it` exercises an actual POSIX subprocess receiving more than128KiB of literal input, private permissions and cleanup without shell side effects; Windows command construction is covered separately; this POSIX executable fixture does not establish native Windows Hermes execution.

FR-011 / TC-004 snapshot boundary: POSIX artifact opens are nonblocking until the retained descriptor is confirmed to be a regular file. An expected FIFO with no writer must be rejected rather than hanging snapshot collection before verifier timeouts begin. `test_artifact_snapshot_rejects_fifo_without_waiting_for_a_writer` exercises the real filesystem and a bounded child process; no fabricated writer or timing sleep is used. Windows uses its existing native handle/file-type checks, not POSIX FIFO semantics.

FR-007/011 / TC-004 selected-value privacy: judging and export share a bounded no-follow collector for the already filtered selected-provider runtime auth/env files. Retain original values before agent execution and include refreshed values before judging; scrub complete judge input and result data, including opaque values without credential-shaped labels. Selected values may not erase judging criteria: any affected criterion, including an embedded specialist rubric, blocks the external judge as an infrastructure/privacy failure. Unreadable runtime redaction sources suppress generated output; preflight failures omit prompt/expectation contents before persistence. `tests/test_eval_redaction.py` uses only synthetic values and real spawned adapters to verify old/refreshed value protection, criterion-poison refusal, preflight fail-closed persistence and all export formats. It also covers malformed, oversized, deeply nested, symlink/FIFO/replacement credential sources. No test imports a real host profile or claims live-provider acceptance.

FR-007 / TC-004 serialization boundary: selected-value scrubbing runs on structured verifier evidence before JSON serialization as well as complete judge input/result data. The shared scrubber recognizes literal values and the three bounded canonical JSON-escaped layers produced by nested terminal-result/tool-event and verifier-stdout/evidence transport, with ASCII and Unicode forms; this is not arbitrary decoding. Synthetic quote/newline/Unicode rotations are absent from actual recorded judge input and exported results. Literal or escaped credential material in criteria blocks judging rather than erasing the bar. These edge cases extend `tests/test_eval_redaction.py` and do not read real authentication.

FR-007/011 / TC-004 public-text preservation: credential scrubbing preserves unchanged embedded JSON bytes instead of normalizing public text that happens to parse as JSON. In particular, Markdown `- [ ] ` checklists in candidate evidence and judging criteria retain their required space. Adjacent credential material remains masked. `tests/test_eval_redaction.py::test_public_markdown_checklists_survive_redaction_with_adjacent_secrets` checks plain text, JSON bodies and prefixed JSON evidence using synthetic credentials; it does not assess skill prose.

FR-011 / CUJ-004 / TC-004: optional boolean `parameters.capture_tool_events` enables the pinned Hermes `--format stream-json` protocol for the container's task agent only. The judge retains text mode. Default/false retains existing text output. Actual tool request/result events and intermediate text permit assessment of execution and order without requesting a transcript in the user prompt or reading other sessions. Tool requests alone do not prove success; candidate text remains untrusted. The pinned emitter caps individual tool outputs at 5,000 characters with an ellipsis; omitted content is not proof of an outcome. Existing provider filtering, selected-value redaction, isolation and cleanup apply to the complete captured stream. Malformed values fail before Docker mutation. [container_cases.py](tests/container_cases.py) `test_tool_event_capture_only_changes_task_agent_transport` covers default/false/true transport and `test_invalid_tool_event_capture_fails_before_docker_mutation` covers invalid values.

FR-006/007/011 / TC-004 public evidence preservation: public authorization/credential relationship, scope, status and action-description fields (including `authorization_access` and `credential_binding`) retain their non-secret content, while nested material fields and inline credential assignments remain masked. Compound names containing token/secret/password/key material do not gain an exemption from a public metadata suffix. Complete JSON embedded in mixed diagnostics is redacted structurally so nested verifier data and subsequent public evidence remain parseable; malformed escaped credential logs remain fail-closed. JSON-valued credentials, quoted credential values containing JSON and complete logical authorization headers remain masked as one sensitive value, including header parameters after a JSON object. The public-action, mixed-JSON, full-header and quoted/compound-material regressions in [test_eval_redaction.py](../../../tests/test_eval_redaction.py) exercise synthetic examples only. Selected actual provider values remain protected independently of field names.

TC-004/010 transport qualification: the pinned Hermes release routes stream-json through its gateway transport client and ordinary text through its classic gateway-backed CLI frontend. Both are supported Hermes execution paths; this option is not claimed to be behavior-neutral instrumentation. Record the mode with source/image/model identity and hold it constant within matched comparisons. Do not attribute a cross-mode outcome change solely to skill or routing edits. The default text route remains compatible, and the judge never switches to stream-json implicitly.

TC-010 execution-evidence selection: cases grading candidate-run checks, probes, registrations or command ordering opt into tool-event capture (coder/main, eval-creator, immutable-candidate-verification, spec-compliance-review, test-writing, project-setup, web-app-preview, skill-creator and profile-skill-harvester/inventory-validation). QA and product-bootstrap/main use it for real browser/command evidence; Devops latency, MVP staff-gated-pilot, React Native setup/readiness, PRD review and UI review use it for observed skill activation and routing diagnosis. Other frozen planning cases retain text mode. Independent post-agent verification establishes only its own actual checks and captured artifacts, not a candidate claim that the same checks ran earlier. Historical text-mode outcomes retain that evidence limitation; fresh combined qualification uses the declared current modes without changing user requests or valid criteria.

TC-004 stream privacy regression: the real spawned-adapter selected-value test also emits native-shaped JSONL with a terminal-result JSON string containing an unlabelled JSON observation. Synthetic quote/newline/Unicode original and rotated values must be absent through the third canonical escaped layer in actual recorded judge input and exported output, while public event/result content remains. This extends the existing test rather than relying on a private helper assertion or importing any real credential.


### TC-002 / TC-007 / TC-009: Daily deadline chain

FR-017 / CUJ-004: The daily host invokes `npm run eval`, then `scripts/verify.mjs`, then the canonical suite. `test:eval` is a separate legacy explicit-case entrypoint with the same outer process allowance. The bounded policy is shared in `eval_runner/timeouts.json`: suite28800s, JS child29400s, daily-host child30000s. Case defaults/declared overrides and bounded owned cleanup remain unchanged; this is not a per-case extension or permission to rerun models.

- Preconditions: credential-free temporary synthetic packages/processes, no Docker/model/provider. Initial state is empty owned result storage.
- Given:48 synthetic cases each consuming400seconds of an injected monotonic clock and using the unchanged600second case budget.
- When: execute the canonical suite with its default deadline.
- Then: all48 cases finish after19200 simulated seconds, summary passes and every case has verified cleanup. The former5hour deadline must leave cases unrun and fail this check. Smaller explicit deadlines retain their existing failure behavior; CLI values above28800 are rejected before work.
- Procedure/evidence: `suite_cases.py::test_default_daily_suite_finishes_all_cases_beyond_five_hours_without_extending_cases` (TC-007); real Node entrypoint subprocesses with a synthetic timer/child prove both former2h/6h wrappers terminate prematurely while current deadlines permit completion (TC-002); `host_cases.py::test_daily_owned_process_allows_suite_deadline_and_cleanup_margin` verifies the owning process boundary and existing real-child termination coverage verifies timeout cleanup (TC-009). No hours-long sleep or paid model call is needed for these policy tests.
- Cleanup: terminate/reap only test-owned processes, remove temporary executables/results and restore injected clocks/environment. These tests certify deadline orchestration, not successful completion of real daily skill evaluations.

### FR-019 / CUJ-004 / TC-004: Trusted skill rubric for semantic judging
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
Behavioral acceptance separately runs write-prd's four actual cases (TC-010) with
write-prd-eval judging; synthetic commands establish wiring only, not PRD quality.

FR-011, FR-019 / CUJ-004 / TC-004: a case capturing a complete document plus its planning
record may declare `verification_output_limit_bytes` (integer 1..65536, requires a
verifier). Omission preserves the existing 65,536-byte default and overflow failure. An
explicit bound may be stricter, up to the same 65,536-byte maximum. The planning
case declares 65,536 so both actual PRD and original assessment remain inspectable
without truncation or summary substitution; this does not increase the global
default. Synthetic engine tests exercise bounded overflow, an explicit allowance
over a deliberately stricter declared case bound, and invalid-option rejection.
