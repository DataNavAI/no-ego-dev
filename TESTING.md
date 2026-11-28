# Testing NED

## Two verification routes

```sh
npm run test
npm run eval -- --list # inspect behavioral packages before inference
```

This runs **small + medium**, including Python code regressions and the real
Hermes/aimock integration suite. No production/staging credentials, real model
inference or existing Hermes installation/profile is needed. First Hermes setup
downloads checksum-pinned source and locked dependencies; later runs reuse the
download cache, not a running gateway. Fresh profiles, source/venv and gateway/model
processes are created and torn down on every invocation.

### First-use setup (macOS/Linux)

Use Node 22.13+ (Node 20.19+ also supported), Python 3.11+ and an activated Python
virtual environment. Install dependencies once:

```sh
npm ci
python -m pip install -r requirements-dev.txt
npx playwright install chromium
npm run hooks:install
```

Linux may need `npx playwright install --with-deps chromium`. Browser
checks select Playwright's `channel: 'chromium'` full-browser headless
mode, not its separate legacy headless shell ([official browser guidance](https://playwright.dev/docs/browsers#chromium-new-headless-mode)). Install full Chromium, not `--only-shell`.

The Python
requirements include pytest, PyYAML, ruff and pinned uv. uv provisions Hermes's
separate Python 3.14 environment; network is needed for cold provisioning unless
its source/dependencies/interpreter are already cached. Windows contributors use
WSL for the full default suite (Hermes teardown is POSIX-only); targeted native
Windows CI checks remain separate. Missing prerequisites are failures, not skips.

All test-owned runtime data stays outside Git. By default the Hermes download
cache is under the OS temporary directory. For a durable cache on this Mac:

```sh
export NED_HERMES_TEST_CACHE=/Volumes/Agent/Codex/test-cache/ned-hermes
export TMPDIR=/Volumes/Agent/Codex/test-cache
```

Use your own absolute writable paths on other hosts. Never point test caches or
temp paths at a real Hermes home. Run `npm run lint` as well before submitting.

## Implementation buckets and compatibility aliases

| Command | What it proves | Dependencies / effects |
| --- | --- | --- |
| `npm run test:small` | In-process logic and UI controllers with synthetic boundaries | Node/npm; no real sockets, databases, child processes, browsers or mutable fixture files |
| `npm run test:medium` | Isolated local component integration, SQLite/filesystem/processes, local Chromium chat flows, Python eval-engine regressions, real Hermes + aimock | Python/uv/Chromium, cold dependency downloads; no real inference or host Hermes state |
| `npm run test:large -- --url https://staging.ned.datanav.app/` | Deployed staging browser shell/composer plus real backend health | Explicit staging target/access + Chromium; read-only GET/HEAD, no chat submission |
| `npm run test:large -- --container` | Existing full native Docker deployment acceptance | Docker; disposable owned containers/volumes; same cleanup and flags as `test:container` |
| `npm run test:eval -- skills/test-writing` | Actual skill/workflow behavior through EVAL.yaml, agent and judge | Explicit package and provider access; may incur model cost; reports in OS temp by default |

Large and eval **never run implicitly** in `npm test` or the commit hook. A green
default test run does not certify staging or skill quality. Staging smoke is not
full chat/OAuth/live-provider E2E coverage; existing feature manual acceptance
procedures still own those journeys. Do not interpret the bucket name as new
coverage that has not been implemented or run.

Staging URLs must be HTTPS `staging.ned.datanav.app` or an instance under
`*.proxy.staging.hub.datanav.app`; no embedded credentials or implicit production
target. A deployment using HTTP Authorization can use
`NED_TEST_STAGING_AUTH_FILE`, a private chmod-600 file containing its `Basic …` or
`Bearer …` header. Supply it outside Git and never paste its value into chat/logs.
Interactive Hub sign-in is not automated by this smoke. Missing access fails.

Eval options after the package are forwarded to the existing runner, for example:

```sh
npm run test:eval -- skills/test-writing --output-root /absolute/external/eval-runs --markdown
```

Use synthetic evaldata and the package's EVAL.yaml. Evaluation-engine tests with
fake commands remain medium code coverage, not eval passes.
`python -m eval_runner.cli --help` is the executable provider/judge option reference.

For a real Hermes goals/tasks workflow in a disposable NED Docker container, see
[the workflow runbook](skills/task-management/evaldata/docker-workflow/RUNBOOK.md). Run
`npm run test:eval -- skills/task-management/evaldata/docker-workflow/EVAL.yaml --container`
with an authorized private credential source and external output directory as
documented there. Independent NED CLI readback and cleanup are required for pass.

The canonical Docker-first entry point discovers **all** skill and workflow EVALs when no package is selected. It may consume substantial provider quota. Use an explicit subset for focused work:

```sh
npm run eval -- skills/task-management/evaldata/docker-workflow/EVAL.yaml --credential-home /absolute/private/hermes-home
npm run eval -- skills/test-writing --env-file /absolute/private/provider.env
```

No host Hermes installation, Python package, profile or configuration is required.
The host needs Node/npm, Python with PyYAML, and a reachable Linux Docker daemon;
the pinned NED image contains Hermes. Prefer a standalone credential path:

```sh
npm run eval -- --credential-file /absolute/private/model.env
NED_EVAL_CREDENTIAL_FILE=/absolute/private/model.env npm run eval -- --skill test-writing
```

The mode-600 file may contain selected-provider dotenv assignments (for example
`OPENROUTER_API_KEY=<private-value>`) or provider-auth JSON with a `providers` map
keyed by provider, preserving that provider's supported API-key/OAuth fields.
OAuth JSON can be supplied as a standalone file without installing Hermes on the
host. Only selected-provider entries are copied. For another provider, specify
`--provider` and a compatible `--model`. Never paste real keys into examples,
Git or command arguments. Explicit credential-source flags override the path
environment variable; absent credentials fail rather than inspecting your home.

The first command defaults to the goals/tasks workflow; the second selects a
skill's EVAL.yaml. Both make real model calls. An env file holds only the selected
provider's API-key variables; a credential home supplies filtered API-key/OAuth
entries. Pass paths, never token values, on the command line. Neither command
mounts your profile. Changing provider requires an explicit compatible `--model`
and does not inherit another provider's endpoint. `test:eval` remains native unless
`--container` is supplied. Docker eval reports and cleanup receipts stay outside Git.

## Focus and compatibility

- `npm run test:core`: all Core automated spec cases **and real Hermes**, once.
- `npm run test:spec -- --feature communicator --case TC-037`: existing focused selector; runs the whole selected case and all its variants.
- `npm run test:spec -- --all`: all automated spec cases, preserving strict named-case/no-skip checks. Does not itself provision Hermes or run Python.
- `npm run test:chat:e2e`: legacy local browser alias; these synthetic-backend flows are **medium**, despite the historical name.
- `npm run test:core:hermes`: direct Hermes-only provision/run/teardown command; requires explicit `NED_HERMES_TEST_CACHE` ([details](docs/features/core-orchestration/HERMES-TESTING.md)).
- `npm run test:container`: compatibility alias for large `--container`; forwards its existing flags.
- `npm run test:all`: compatibility alias for `npm test`, **not** all environments or paid evals. The hook uses this safe local gate.

CI runs the same default command on Linux and macOS with pinned Python/uv and
installed Chromium, not separate duplicate Python/Hermes jobs. Native Docker and
Windows acceptance retain their environment-specific workflows.

## Adding or categorizing tests

Do not move tests merely for bucket labels. Spec cases stay beside their feature
under `docs/features/<feature>/tests/TC-NNN.test.js`; CLI regressions stay in
`tests/cli`, Python code regressions in the existing pytest suite. New files are
included automatically as medium. After checking they use only in-process
synthetic boundaries, add genuinely small files to `smallTests` in
`scripts/test-suites.mjs`. A partition test prevents loss/duplication of active
spec coverage. Keep mixed files medium; split only when it improves maintainability
or feedback, not to inflate unit counts.

Manual spec cases remain visibly NOT RUN in the spec report. Core TC-007 is the
existing external/scripted case actually executed separately **inside medium**;
that real result, not its manual declaration, establishes its pass. Existing
optional Python platform-specific skips remain visible and do not imply eval
or manual acceptance.

Canonical behavior and executable coverage: [test suite spec](docs/features/test-suites/SPEC.md).


## Run one test or a subset

```sh
npm run test -- --file tests/cli/model-providers.test.js
npm run test -- --file tests/test_eval_runner.py
npm run test -- --feature test-suites --case TC-001,TC-002
npm run test -- --feature core-orchestration --journey CUJ-001
npm run test -- --hermes
npm run test -- --file tests/cli/model-providers.test.js --feature test-suites --case TC-006
npm run test -- --list
```

Repeat `--file` or use comma-separated paths. Feature/case/journey selectors use
the existing spec runner; combine these with files to run their union. Every
selector must match before execution. Spec cases run completely, preserving the
no-skip/no-TODO gate. Selectors never silently fall back to the full suite.
Without selectors, all small/medium Node CLI/spec tests, Python regressions and
real Hermes/aimock integration run. Docker system acceptance and live deployment
acceptance remain explicit system tests, separate from unit/integration coverage.
`npm run test` runs in Linux/macOS NED CLI CI. Both local container staging and the
AWS updater require successful test CI for the exact deployed SHA; a later failed
or pending run supersedes an older success. Recovery does not require green CI.

## Run one eval, a subset, or all

```sh
npm run eval -- --list
npm run eval -- --skill coder,test-writing --list
npm run eval -- skills/task-management/evaldata/docker-workflow/EVAL.yaml --list
npm run eval -- skills/test-writing skills/task-management/evaldata/docker-workflow/EVAL.yaml --credential-file /absolute/private/provider.json
npm run eval -- --credential-file /absolute/private/provider.json --provider openai-codex --model gpt-6.1-sol
```

No selectors means every `EVAL*.yaml` recursively under `skills/`, including nested workflow/scenario evaluations. Repeated/comma-separated `--skill` and positional skill subtree/eval-file paths select a deduplicated subset. A skill selector runs both its root EVAL and all nested EVAL variants. All selectors are checked
before inference. `--list` needs no credentials and creates no results.
`test:eval` remains the legacy single/native-runner compatibility route.

Each package runs inside its own owned disposable Docker runtime using existing
provider filtering and cleanup. The batch continues after individual package
failures; JSON distinguishes passed, failed, infrastructure_failed, interrupted,
running and not_run. Every selected package is accounted for. Per-package timeout
defaults to 600 seconds (`--timeout`, maximum 7200); the whole batch defaults to
18000 seconds (`--suite-timeout`, maximum 18000). Exhausted time leaves remaining
packages not_run and fails the batch. Runtime limits bound duration, **not dollar
cost**; configure provider-side budget/quota limits separately.

Results default to `$TMPDIR/ned-eval-runs/suite-<uuid>/` (OS temporary directory).
Use `--output-root /absolute/external/results` for a durable local location.
Private atomic `summary.json` and escaped `summary.html` record candidate SHA,
dirty-source flag, model/provider, package-content hashes, timestamps and each
outcome. Raw per-package redacted reports stay in private subdirectories; they
are not included in daily artifacts. Storage failure stops additional inference.
A stale running summary is incomplete, never a pass. Repeated runs have distinct
UUIDs; results never modify the source checkout.

## Daily GitHub Actions and 90-day file history

[Daily NED evals](.github/workflows/daily-evals.yml) runs at **09:23 UTC daily**
on main (01:23 PST / 02:23 PDT), with a main-only manual skill subset
selector. GitHub may delay scheduled jobs. Its serialized, bounded job invokes
`npm run eval`; no PR workflow receives provider credentials. Ordinary code CI
and staging gates remain independent of model quality evals.

Configure repository variables `NED_EVAL_PROVIDER` / `NED_EVAL_MODEL`, and secret
`NED_EVAL_CREDENTIAL_JSON` containing a **selected-provider-only** standalone auth
JSON. The workflow writes it to a private temporary file and removes it afterward.
Do not upload a whole host profile or put a token in YAML, command arguments,
issues or artifacts. API-key/OAuth support is the existing runner's provider
support; a static OAuth snapshot is not unattended refresh persistence. Local
subscription sessions can expire or rotate; establish a durable credential source
before claiming continuous daily authentication. Missing credentials fail visibly
with not_run items, never a skill pass.

Each run uploads only the allowlisted `summary.json` / `summary.html`, named
`ned-evals-<run-id>-<attempt>`, with **90-day retention** (subject to organization
policy/storage limits). This public repository's artifacts must contain public-safe
synthetic metadata only. Prompts, agent transcripts, auth and raw exception text
are excluded. A cancelled/killed runner cannot guarantee final artifact upload;
inspect the Actions job itself for those infrastructure failures.

Browse Actions → Daily NED evals → run → Artifacts, or download outside Git:

```sh
gh run list -R DataNavAI/no-ego-dev --workflow daily-evals.yml
gh run download <run-id> -R DataNavAI/no-ego-dev --dir /absolute/external/eval-history
```

The JSON files can be filtered with Python or imported into a disposable local
SQLite database later. GitHub Actions artifacts are expiring files, not a hosted
SQL service or permanent archive. The chosen design adds no database hosting
provider and commits no runtime result files. See GitHub's
[retention rules](https://docs.github.com/en/organizations/managing-organization-settings/configuring-the-retention-period-for-github-actions-artifacts-and-logs-in-your-organization).
