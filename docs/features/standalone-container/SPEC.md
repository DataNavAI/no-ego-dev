# Feature: Standalone NED container

Status: implemented
Related issues: [#132](https://github.com/DataNavAI/no-ego-dev/issues/132) (custom-port health), [#133](https://github.com/DataNavAI/no-ego-dev/issues/133) (dashboard landing). Communicator artifact #117 and task #118 are separate scope.

## User outcome and scope
Operators run the complete NED profile and CLI with Hermes's real browser dashboard and NED COM in one container. Fresh named volumes isolate this installation from existing host profiles. Image-owned code is immutable; profile, SQLite database and project work persist independently. This replaces the proposed local staging approach without changing its files or schedules.
Hosted deployment is owned by [AWS staging deployment](../aws-staging-deployment/SPEC.md).
Non-goals: cloud provisioning, messaging delivery, model billing/login automation, new COM artifact/task capabilities, mounting a Docker socket, automatically importing host profiles or deleting old staging data. Live model calls require operator-supplied runtime credentials and are separate from credential-free service acceptance.
Assumptions: Docker supports Linux arm64 or amd64; ports are published on host loopback. Each installation owns its volumes; concurrent containers sharing volumes are unsupported.

## Requirements
- FR-001: Build from a suitable maintained official Hermes image pinned by digest, recording registry and source evidence. Install locked NED CLI dependencies and every distribution-owned component; exclude host secrets/runtime state from the build context. Stamp the source commit from `NED_BUILD_REVISION` or exported source metadata, so CLI/UI reports the base version plus its actual seven-character source SHA (communicator FR-086). Maintained builders pass the exact source commit; acceptance verifies CLI identity against the tested checkout. An existing `--image` must match that checkout.
- FR-002: Default startup serves the real Hermes dashboard on 9119 and COM on 8787, reachable through loopback-published ports. Preserve COM's loopback-only core and same-origin request policy through a container adapter. Private Preview/product-dashboard generation hosts use the configured published COM port with grants/leases and separate origins; unknown aliases fail closed. The adapter passes both Preview and dashboards to the capability-negotiated Hub connector; see [product dashboard TC-003](../product-dashboards/SPEC.md#tc-003-project-dashboard-ui-and-navigation) for actual mapped-listener HTTP/WS browser coverage. Dashboard and every NED API require runtime authentication. The public COM shell requests an access token before loading data; health probes authenticate explicitly. Separate COM username/password must be supplied as a complete pair; otherwise plaintext dashboard credentials may be reused, while the private instance key always authenticates independently.
- FR-003: Supervise both services, restart failed processes, forward logs, stop gracefully on SIGTERM, and declare healthy only when both HTTP services respond correctly. Startup/config failures fail visibly.
- FR-004: Seed a fresh persistent profile with complete distribution contents and container-specific workspace configuration. Repeated startup preserves edited profile/config, credentials, SQLite state and projects. Existing unrecognized nonempty profile volumes fail closed. No automatic overwrites or migrations of operator profile content.
- FR-005: Use separate persistent volumes for Hermes profile, NED database and projects; services run as the upstream unprivileged user. Credentials are supplied only at runtime by environment/secret file, never baked into images. Explicitly authorized runtime token snapshots are permitted; the host profile must not be mounted or modified.
- FR-007: Provide `npm run test:container` for on-demand actual image build/run acceptance. It must create only uniquely named test containers/volumes, use synthetic runtime credentials outside the checkout, verify both services/authentication/recovery/persistence and negative startup, and remove test containers/volumes/credential files on success or failure. Missing Docker or failed checks exit nonzero, never skip as a pass. It must not use host Hermes profiles or provider credentials.
- FR-006: Document build/run/Compose, service URLs, runtime auth, health/log inspection, backup, upgrade and explicit cleanup. State COM's current projects/preview capability and unavailable artifact/tasks honestly.

- FR-008: Image acceptance must execute both Linux AMD64 (also called x64/x86-64) and ARM64 binaries and record native versus emulated execution honestly. The CI matrix runs natively on each architecture; `--expected-architecture` verifies the host, Docker daemon, image and executed Node binary against its expected architecture and fails on mismatch. Native CI results are a final PR verification gate. Keep live provider testing separate from synthetic-credential image tests.

- FR-009: Operators may explicitly reuse a locally stored OpenAI Codex access token through the upstream runtime `HERMES_AUTH_JSON_BOOTSTRAP` interface. Export only the selected access token, not refresh tokens, unrelated providers or profile state. Keep temporary files private and outside the checkout; preserve the source authentication file. Access-only snapshots expire and do not promise automatic refresh.
- FR-010: After authentication, the dashboard root redirects to `/sessions`, retaining the query string (including profile selection). Unauthenticated access must still use the existing authentication gate; explicit dashboard/API/asset routes remain unchanged. A compatibility patch to the pinned upstream server must fail the image build if the expected upstream source identity changes.
- FR-011: Health checks connect only to the internal dashboard and COM endpoints while sending the exact configured COM Host, including a custom external port. Default and remapped loopback origins must both report healthy when the real services are healthy. Non-200 responses, malformed or wrong health payloads, connection errors and bounded request timeouts must fail health.

- FR-016: The image exposes its preinstalled Google Chrome for Testing as `google-chrome` on PATH without downloading a duplicate browser. Actual-image CI on native AMD64 and ARM64 runs credential-free functional checks of the essential toolchain as `hermes`, in an isolated network-disabled container with disposable HOME/fixtures. Missing tools, incorrect results and bounded timeouts fail with a named case; no version-only browser pass.

- FR-017: `npm run build:docker` builds a private source snapshot with a known full Git HEAD, UTC build time and source-dirty marker. Use the shared CLI version formatter: `<base>+<YYYYMMDDHHmmss>.<short-SHA>` plus `.dirty` for uncommitted/nonignored source changes. Supply that identity to Docker stamping and OCI labels; tag `ned-standalone:local` by default plus a version tag (replace `+` with `-`). `--tag`, `--context`, `--platform linux/amd64|linux/arm64`, `--no-cache` and `--dry-run` are supported; never change the global context, push or start services. Missing Git/HEAD, unknown source, invalid options and Docker failures exit nonzero. Snapshot only Git-tracked/nonignored source, retain the canonical Docker allowlist, reject symlinks/submodules, exclude Git metadata and ignored state, and remove private snapshots after success/failure/cancellation. Clean builds export the selected immutable commit; dirty builds explicitly identify working source rather than pretending it is that exact commit. No host build-info, credentials, profile, container or volume is changed.

## Critical user journeys
### CUJ-001: First run
Actor: operator. Critical because assembling both actual services and the entire profile cannot be proven by syntax tests.
Starting state: clean checkout, Docker available, three new volumes, synthetic dashboard password.
Actions: build pinned image, launch with loopback ports and runtime password, wait for health, open dashboard and COM, inspect distribution files and CLI.
Success: sign-in lands directly on the complete Sessions view; authenticated dashboard and COM projects API work; unauthenticated dashboard access is refused; all distribution components exist. Default and custom COM host ports work with correct health. Failure: inspect logs, correct runtime configuration, recreate container retaining volumes.
### CUJ-002: Repeat use and recovery
Actor: operator. Critical for protecting work across container lifetimes.
Starting state: healthy installation with synthetic task/project/database and profile edits.
Actions: kill service, verify restart, stop, recreate using same volumes, read data.
Success: services recover and state is unchanged; graceful shutdown exits within 30 seconds. Failure: preserve volumes, inspect logs, restore backups with a compatible image.
### CUJ-003: Safe setup and cleanup
Actor: operator. Critical because images must not contain existing personal runtime state.
Starting state: checkout and runtime-only credential file outside build context.
Actions: inspect build context allowlist, start without auth, try hostile COM Host/Origin, remove test container and test-owned volumes.
Success: missing dashboard auth fails visibly/unhealthy, hostile requests return 403, no host profile changes, cleanup affects only test-owned resources.

### CUJ-004: Reuse an authorized local model token
Actor: operator. Critical because healthy services alone do not prove model access.
Starting state: valid locally stored OpenAI Codex token, explicit operator authorization and fresh test-owned volumes.
Actions: export a private access-only runtime snapshot, start the container, run a bounded one-shot model query, remove test resources.
Success: expected model reply, unchanged source auth file, no refresh token or unrelated credentials imported. Failure: expired or rejected tokens require operator reauthentication; never rotate the host refresh token or automatically copy other stores.

### CUJ-005: Use the installed development toolchain
Actor: agent/operator. Critical because an installed binary can still have missing native libraries or fail to execute on one architecture.
Starting state: built NED image; no model/provider credentials or host profile mounts.
Actions: run `npm run test:container`; the runner executes the offline tool suite as hermes, then existing lifecycle acceptance.
Success: shell, source control/search, archive/crypto, compilers, Python/Node/native SQLite, local npm/npx, media, CLI and Chrome JS/screenshot roundtrips pass. Failure: named nonzero case, preserve image identity in CI and correct the image; test-owned container/fixtures are removed.

### CUJ-006: Build a traceable local image
Actor: developer. Critical because Docker context excludes `.git` and a bare Docker build otherwise loses source identity. Starting with an initialized source checkout, Node/npm, Git, tar and Linux Docker available, run `npm run build:docker`, optionally selecting a Docker context/tag/platform. Inspect the printed version/tags, then run the image's `ned --version`. Success: printed identity, image metadata, CLI and labels agree; uncommitted builds visibly end `.dirty`, never `unknown`. Failure: keep the prior image and source intact, correct the reported prerequisite/options/build failure and retry; temporary snapshot cleanup still runs. Each build owns a private snapshot; concurrent builds do not share temporary paths, while a deliberately shared mutable tag follows Docker's normal last-writer behavior. Staging promotion is a separate operation.

## Detailed test cases
### TC-001: Container COM adapter enforces origin and shutdown
- Journey / requirements: CUJ-001, CUJ-003 / FR-002, FR-003
- Level / automation: integration; tests/TC-001.test.js
- Preconditions / fixtures: temporary synthetic SQLite DB/home and private instance credential; random local listener port; no external provider dependencies.
- Given: adapter wraps the real loopback COM server.
- When: authenticate and GET health/capabilities with configured Host/Origin, then hostile Host/Origin, POST and missing route, then SIGTERM/close.
- Then: health 200 and exact service identity; capabilities match authoritative main; hostile access 403; POST 405; unknown route 404; all listeners close.
- Steps and assertions: create adapter on ephemeral local port with explicit synthetic origin; send each request and assert precise status/body; close and assert listener closed.
- Variants / negative cases: invalid/non-HTTP origin rejected before listening; upstream failure returns 502; synthetic instance authentication is required; partial explicit COM credential pairs reject before listener creation; persistence/concurrent writes are covered by other cases.
- Cleanup: close servers and delete only temporary DB directory.
- Pass evidence: named automated assertions.
### TC-002: Profile initialization preserves ownership and state
- Journey / requirements: CUJ-001, CUJ-002, CUJ-003 / FR-001, FR-004, FR-005
- Level / automation: integration; tests/TC-002.test.js
- Preconditions / fixtures: temporary source/profile directories with synthetic distribution manifest and files, Python with PyYAML.
- Given: empty profile.
- When: initialize, edit config/add synthetic auth and state, initialize again; try unrecognized occupied profile and interrupted initialization.
- Then: complete manifest components copied, container cwd set; repeat initialization retains exact edited/state bytes; occupied or partial profile rejected without overwrites. Reject escaping or symlink distribution paths.
- Steps and assertions: invoke actual initializer subprocess with explicit test paths; assert file bytes, exit codes and no mutation on failures.
- Variants / negative cases: missing component fails before copying; malformed manifest rejected; concurrent init rejected by exclusive marker; external provider auth inapplicable.
- Cleanup: delete temporary fixture roots only.
- Pass evidence: named automated assertions.
### TC-003: Build and run both actual services
- Journey / requirements: CUJ-001, CUJ-003 / FR-001, FR-002, FR-003, FR-005, FR-006, FR-007, FR-008, FR-010, FR-011
- Level / automation: manual; scripted end-to-end `npm run test:container` ([script](tests/container_acceptance.py)); [procedure](RUNBOOK.md#acceptance)
- Preconditions / fixtures: Linux Docker with AMD64/ARM64 image execution available; CI uses native runners (`ubuntu-24.04` and `ubuntu-24.04-arm`); local emulation must be labeled as such; fresh test-owned volumes; synthetic dashboard password at runtime; no model key or host profile mount.
- Given: image built from clean candidate using default pinned Hermes base.
- When: launch documented command and request both services and dashboard authenticated API.
- Then: Docker health healthy; dashboard HTML renders and authenticated API responds; unauthenticated protected API refuses; COM /api/projects returns 200 empty list; CLI version works; all distribution-owned files are present. Image/context contains no host state; services run unprivileged.
- Steps and assertions: run `npm run test:container -- --context <Docker-context>` (or omit context to use the current daemon), then follow runbook Compose acceptance; record digest, platform, statuses and redacted service identity. The script checks authenticated `/?profile=default&qa=landing` ends at `/sessions` with the same query. Its first launch uses COM origin port8787; recreation uses port8790 and repeats live health/HTTP assertions. In a real browser, sign in from the root and require the Sessions counters, filters and empty state without an extra navigation or refresh; repeat after recreation. Capture the final URL and screenshot.
- Variants / negative cases: run without dashboard password and verify fail-closed; bad COM Host/Origin returns 403. Missing Docker blocks manual acceptance; no skip counts as pass.
- Cleanup: stop/remove test container; retain volumes for TC-004.
- Pass evidence: redacted acceptance report bound to candidate contents, no passwords/log payloads.
### TC-004: Service crash, restart, persistence and cleanup
- Journey / requirements: CUJ-002, CUJ-003 / FR-003, FR-004, FR-005, FR-006, FR-007, FR-008
- Level / automation: manual; scripted end-to-end `npm run test:container` ([script](tests/container_acceptance.py)); [procedure](RUNBOOK.md#acceptance)
- Preconditions / fixtures: TC-003 healthy installation; synthetic DB task, project and profile sentinel files.
- Given: persistent state and running processes.
- When: kill each service separately, wait for recovery; stop within 30 seconds; recreate with same volumes.
- Then: replacement process and successful HTTP prove recovery; shutdown clean; DB/project/profile sentinel bytes persist; no host profiles changed.
- Steps and assertions: run the same script, which records service process replacement and fresh live HTTP readiness, checks stop exit/time, recreates and verifies sentinels and public CLI task readback, and removes only its unique test resources in finally cleanup. Capture inherited anonymous volume IDs before early container removal; assert they disappear while named-volume sentinels persist, and keep those exact IDs in the cleanup ledger even if the assertion fails. Shutdown diagnostics expose only elapsed seconds and the numeric exit code; distinct stage names identify retention failures without printing runtime configuration, credentials or arbitrary container logs. Use `--image <existing-image>` to reuse an image; that image must be preserved. A caller interruption exits nonzero and still cleans owned resources. Docker-host crashes may require explicit removal of the printed unique test resource names.
- Variants / negative cases: occupied unrelated profile rejected; concurrent volume sharing unsupported; interrupted init rejected; incompatible schema recovery uses backup/compatible image rather than destructive reset.
- Cleanup: remove test container and explicitly named test volumes only; preserve host credentials/staging/candidate worktrees.
- Pass evidence: redacted acceptance report with exact commands and observed outcomes.

### TC-005: Authorized local token produces a live model reply
- Journey / requirements: CUJ-004 / FR-005, FR-006, FR-009
- Level / automation: manual; provider-authenticated [runtime token procedure](RUNBOOK.md#reuse-a-local-openai-codex-token).
- Preconditions / fixtures: explicit operator authorization, Docker, built image, valid OpenAI Codex access token in a selected local auth.json, provider entitlement/quota, fresh uniquely named volumes; no existing container state. Real credentials remain outside source control.
- Given: the source token has not expired and its authentication file hash is recorded privately.
- When: follow the runtime export procedure and run the bounded one-shot query.
- Then: exit0 and final reply contains `NED_CONTAINER_MODEL_OK`; source auth hash is unchanged; exported JSON contains only the selected access token and no refresh token; image build had no credentials.
- Steps and assertions: export with private permissions; start using the generated env file; wait for health; execute the documented provider/model command with no tools, one turn and 90-second budget; record only exit code and expected-reply assertion. Compare source file hash before/after. Remove test resources and runtime env file.
- Variants / negative cases: missing file/token or expired token fails export before Docker startup; missing provider entitlement, network or quota is a failed/blocked live case, not a pass. Repeated startup preserves existing auth rather than reseeding it. Access-only snapshots cannot refresh; a durable independent login is required for ongoing use. Concurrent host refresh is outside this snapshot's contract; never write back to source.
- Cleanup: remove only test-owned container and its volumes plus the exported env file; never delete source auth or existing host state.
- Pass evidence: candidate/image identity, provider/model, redacted exit/reply assertion, unchanged source hash assertion and cleanup confirmation. No raw model/provider logs or tokens.

### TC-006: Health honors configured COM authority and fails closed
- Journey / requirements: CUJ-001, CUJ-002 / FR-003, FR-011
- Level / automation: integration; [tests/TC-006.test.js](tests/TC-006.test.js).
- Preconditions / fixtures: local ephemeral HTTP listeners, real container COM adapter and synthetic dashboard health responses; no Docker/provider credentials or persisted state.
- Given: a dashboard health endpoint and a COM adapter enforcing its configured loopback origin.
- When: invoke the real health checker against both listeners with origin `http://127.0.0.1:8787`, `http://127.0.0.1:8790`, or `http://localhost:8790`.
- Then: healthy responses succeed using the configured Host, even when the listener's internal port differs. Wrong Host, HTTP503, malformed JSON, wrong health identity, absent dashboard authentication and connection failure reject. A stalled response rejects within the configured bounded test timeout.
- Steps and assertions: run `node --test docs/features/standalone-container/tests/TC-006.test.js`; assert exact received Host and success/failure for named variants, using a short injected request deadline only for the stall fixture.
- Variants / negative cases: default/custom port and localhost aliases; invalid service payloads and unavailable endpoints. Live authentication, persistence and concurrent writes are inapplicable to read-only health requests; real image/supervision wiring remains TC-003/004.
- Cleanup: close all test listeners and connections through test teardown; no files or external resources created.
- Pass evidence: named assertions with no skips, plus actual TC-003/004 image evidence.

### TC-007: Local maintenance is private and atomic

- Journey / requirements: CUJ-002 / FR-013.
- Level / automation: integration; [tests/TC-007.test.js](tests/TC-007.test.js).
- Preconditions / fixtures: disposable SQLite file and Unix socket, fixed synthetic image and identity, controlled clock and process state.
- Given: a recent or active local container; when a prepared claim is interrupted by work, then commit is denied. When an idle claim commits, new work is rejected until release.
- Steps and assertions: run `npm run test:spec -- --feature standalone-container --case TC-007`. Assert private socket permissions, wrong-generation and wrong-method denial, live agent deferral, unavailable activity evidence, invalidation on work, blocked admission, and release.
- Cleanup: close the socket and remove its temporary directory.
- Pass evidence: named automated case with every assertion passing.

### TC-009: Essential installed tools execute real workflows
- Journey / requirements: CUJ-005 / FR-007, FR-008, FR-016
- Level / automation: manual; actual-image integration procedure below is also executed by native container CI. [tool suite](../../../scripts/container/test-tools.py), [Docker runner](tests/container_acceptance.py).
- Preconditions / fixtures: Docker daemon, built pinned NED image, native host matching `--expected-architecture`; fresh network-disabled, read-only-root test container running as hermes with writable test-only `/tmp`; [synthetic broken browser](tests/fixtures/broken-chrome.sh) for negative variants. No credentials, host HOME, provider access or persisted state.
- Given: image includes its documented essential tools and a Google Chrome for Testing browser.
- When: run `npm run test:container -- --context <context> --expected-architecture arm64` (amd64 on a native x64 runner), or reuse `--image <tag>`.
- Then: all nine named tool groups return pass; final receipt includes tool results, image/platform identity and cleanup. Any missing/broken tool, nonzero subprocess, wrong payload or deadline failure exits nonzero, never skip.
- Steps and assertions: shell pipelines operate on synthetic text; Git commits/reads a local fixture and rg matches/misses; tar/gzip preserve binary bytes, OpenSSL matches SHA256 and OpenSSH derives a generated key; Make/GCC/G++ build and run exact-output binaries; Hermes Python SQLite and NED YAML roundtrip; Node native SQLite returns42 and offline npm packs/installs a local package whose npx CLI returns `NED_NPM_42`; FFmpeg generates audio that ffprobe identifies as mono PCM; NED/Hermes/browser-harness CLI load and AWS generates a credential-free JSON skeleton; curl reads a loopback fixture and Chrome executes JS to render `NED_BROWSER_42` plus emits a PNG screenshot.
- Variants / negative cases: an unavailable-browser fixture returns127 and fails the browser case; a synthetic browser that reports a valid version but leaves DOM pending must fail JavaScript assertion. A test-owned derived image with null build-info.revision and the correct OCI revision label must fail the known-source assertion; preserve the original image and remove only the two fixture image tags and verification container. Both native architectures run the same suite; emulation is not a native pass. Network is disabled at Docker level; package registry/provider availability is inapplicable. External OAuth, cloud authorization, media codec breadth and interactive GUI behavior are outside this smoke contract.
- Cleanup: runner removes only uniquely named test container and its anonymous volumes on success/failure. Python temporary HOME, package/cache, SQLite, keys, Chrome profiles and screenshots live only in test `/tmp` and are removed; no user data or image writes.
- Pass evidence: actual image-ID/native-architecture receipt, nine named pass rows, negative probe fails for intended browser defect; CI on both native architectures. Merely discovering a file or reading this procedure is not a pass.

### TC-010: Local build command preserves source identity and isolation
- Journey / requirements: CUJ-006 / FR-001, FR-006, FR-017
- Level / automation: integration; [tests/TC-010.test.js](tests/TC-010.test.js), shared formatter regressions in [build-version.test.js](../../../tests/cli/build-version.test.js).
- Preconditions / fixtures: synthetic Git checkout/worktree with package version 0.3.0, Dockerfile and source sentinels, fixed clock 2026-11-30T12:34:56Z, ignored `.env`/auth/cache sentinels, injected Docker boundary; no daemon, network, credentials or persisted app state.
- Given: committed source or tracked edits/deletion plus a nonignored new file.
- When: invoke the actual build helper/CLI with native default, explicit tag/context/platform, dry-run, invalid inputs and a failing/cancelled Docker boundary.
- Then: clean version is `0.3.0+20261130123456.<HEAD7>` and dirty adds `.dirty`; Docker receives the full SHA, identical timestamp/dirty state and OCI identity, mutable/version tags and requested options. Snapshot bytes match admitted source; no `.git`, ignored secrets or external symlink contents reach the snapshot. Source remains unchanged. Dry-run does not invoke Docker. Failure propagates nonzero and snapshot cleanup is verified.
- Steps and assertions: run `npm run test:spec -- --feature standalone-container --case TC-010`; inspect captured real snapshot contents during the injected Docker call and verify its removal afterward. Existing shared version tests prove valid/invalid timestamp stamping, dirty metadata and native/npm compatibility. Direct `npm run build:docker -- --help` must succeed without Docker/auth.
- Variants / negative cases: unborn/missing/enclosing Git repository, unsupported platform, unknown/duplicate or missing option value, malformed tag/context, symlink/submodule, Docker failure and abort; separate snapshots for repeated/concurrent runs. No model authorization, deployed persistence or cloud mutation is part of this command.
- Cleanup: test teardown removes only synthetic repos/temp data; the helper removes its snapshot in finally. Never touch real host profiles or Docker contexts.
- Pass evidence: automated named assertions. Actual-image supplement: run the npm command in `colima-eval` on working source and again on the clean committed candidate using unique test tags; inspect image build-info and `ned --version`, require matching known SHA/time/dirty label and no `unknown`, then remove only owned verification containers/images. TC-009 also rejects null embedded metadata despite a correct revision label. Native ARM64 local execution is not an AMD64 execution claim; native image CI remains FR-008.

### TC-011: Local promotion preserves staging identity and retires verified rollbacks

- Journey / requirements: CUJ-002 / FR-013.
- Level / automation: integration; [tests/TC-011.test.js](tests/TC-011.test.js).
- Preconditions / fixtures: synthetic Docker inventory with current source revision, legacy and corrected registration, and synthetic account verification outcomes.
- Given: a running owned container with a current revision.
- When: run `npm run test:spec -- --feature standalone-container --case TC-011`. Include a current-revision container with the legacy profile-only write guard. The verified promotion path must run, and the replacement must restrict Hermes writes to `/opt/data` and `/projects`. The database and image filesystem remain outside those roots.
- Then: the correct registration is unchanged, identity drift is eligible for promotion, and a wrong account blocks before maintenance or downtime.
- Variants / negative cases: incorrect name, origin, token mount, or writable token mount. Missing token or unavailable Hub blocks the credential preflight. With a temporary promotion journal and synthetic Docker inventory, exercise failed readiness, successful promotion, a failed removal before Docker deletes the stopped previous container, and an interrupted removal after Docker deletes it. Verify the original is restored before acceptance, and after acceptance the same candidate remains live while removal retries by original container ID. Verify a changed container ID or a running previous container blocks cleanup.
- Cleanup: no live registry, credentials, container, or volumes are changed in the automated case.
- Pass evidence: passing named cases and a local Hub token readback before rollout.

## Coverage and acceptance
| Requirement | Journey | Test cases | Automated test / manual procedure |
| --- | --- | --- | --- |
| FR-001 | CUJ-001, CUJ-003, CUJ-006 | TC-002, TC-003, TC-010 | initializer integration / local build and image identity |
| FR-017 | CUJ-006 | TC-010 | local build command / shared version / actual-image supplement |
| FR-002 | CUJ-001, CUJ-003 | TC-001, TC-003 | adapter integration / real HTTP |
| FR-003 | CUJ-001, CUJ-002 | TC-001, TC-003, TC-004, TC-006 | shutdown / service recovery / health HTTP contract |
| FR-004 | CUJ-001, CUJ-002 | TC-002, TC-004 | initializer / volume retention |
| FR-005 | CUJ-001, CUJ-003 | TC-002, TC-003, TC-004 | context and runtime inspection |
| FR-006 | CUJ-001, CUJ-003 | TC-003, TC-004 | documented commands exercised |
| FR-007 | CUJ-001, CUJ-002, CUJ-003, CUJ-005 | TC-003, TC-004, TC-009 | `npm run test:container`; on-demand actual Docker script |
| FR-008 | CUJ-001, CUJ-002, CUJ-005 | TC-003, TC-004, TC-009 | Native GitHub matrix; `--expected-architecture amd64` / `arm64` |

| FR-009 | CUJ-004 | TC-005 | Runtime-only token export and bounded real provider query |
| FR-010 | CUJ-001 | TC-003 | Actual image redirect/query/auth assertions and first-login browser procedure |
| FR-012, FR-013 | CUJ-002 | TC-006, TC-007, TC-011 | Staging registration adapter and local promotion admission |
| FR-011 | CUJ-001, CUJ-002 | TC-006, TC-003, TC-004 | Real HTTP health integration and default/custom image origins |

| FR-016 | CUJ-005 | TC-009 | Offline image tool suite; native AMD64/ARM64 CI |

## Open questions and coverage gaps
Linux arm64 Docker build/run and HTTP acceptance passed; see [acceptance](ACCEPTANCE.md). Native AMD64 and ARM64 matrix acceptance is required for the new architecture coverage; results in PR checks and the final manual-test receipt must identify actual executed candidates. Native browser visual inspection remains separate. Live model calls are outside credential-free acceptance; TC-005 records separate authorized provider evidence. No claim of artifact/task support before those independent changes merge.

## Local container registration

- FR-012: A standalone container can opt in to staging Hub registration with a dedicated private Hub token file and a stable instance name. The authenticated outbound tunnel and direct loopback UI use the same COM server. Ordinary standalone containers without registration settings continue to start independently of Hub.
- TC-006 also exercises opt-in registration wiring using a synthetic token and connector, including shared COM identity and connector shutdown.
- FR-013: The opt-in Mac updater follows current main only after native CLI and smoke CI pass for that exact commit. It uses one local update process, builds before downtime, and takes a Core maintenance lease before replacing an already-running container. Working agent sessions or unavailable live activity evidence defer updates. In-flight admissions are fenced against replacement. Replacement boots on copies of all three volumes. Failed readiness restores the previous container and its original volumes. After health, Hub online and maintenance status pass, the updater records the accepted candidate ID and removes the exact stopped previous container. Interrupted cleanup resumes from the accepted journal without rolling back that candidate. Images and named volumes remain available for separate retention review. See [#435](https://github.com/DataNavAI/no-ego-dev/issues/435). The Mac target registers as `andrew-local-ned` with Andrew’s staging Hub account. The updater verifies credential ownership before maintenance and reconciles a wrong Hub name, origin, or credential mount even at the current revision.
- TC-007 covers the lease admission and protected local control boundary. The live updater setup, registration, and stopped-volume copy/rollback are verified separately with the [runbook](RUNBOOK.md).

- FR-014: Publish one public standalone GitHub Container Registry image with native AMD64 and ARM64 variants for Linux-container Docker. A single `docker run` command pulls it anonymously, starts the local container, and registers it using the operator’s private staging Hub token. Named volumes persist runtime data. Published COM ports bind to loopback.
- FR-015: Publish only from canonical main after its exact CLI and smoke checks and per-architecture container acceptance pass. The manifest contains both architectures, an immutable full-revision tag, and a latest tag updated only for current verified main.

### TC-008: Public staging Hub container startup

- Journey / requirements: CUJ-001 / FR-014, FR-015.
- Level / automation: manual; [portable startup](RUNBOOK.md#portable-staging-hub-startup) and the [release workflow](../../../.github/workflows/public-container.yml).
- Given: a verified main release, Docker with a fresh credential directory, and disposable synthetic runtime and Hub token inputs.
- When: inspect and pull the GHCR image without registry credentials, then use the documented `docker run` command.
- Then: the manifest advertises AMD64 and ARM64, Docker selects the host architecture, the single container becomes healthy, and the authenticated tunnel comes online against a fixture. Only loopback COM is published. The unprivileged Hermes user owns the staged Hub token at mode 0600. The Hub token is absent from container environment and logs.
- Variants: a missing or unusable bind-mounted token prevents opt-in startup. A stale revision cannot advance the latest tag. Ordinary standalone startup without Hub remains supported.
- Cleanup: stop the isolated container and its fixture. Verify named volumes persist through container recreation. Delete only disposable test-owned resources.
- Pass evidence: public package and manifest URL, anonymous pull readback, native CI and Docker runtime results.

GitHub CLI extension (#300): FR-016 / TC-009 now includes pinned official gh2.88.1 (native AMD64/ARM64 digests), offline `github-cli/auth-config` isolated configuration and synthetic auth-token selection. No network, host credentials or live provider grant is used by the tool probe. Actual GitHub approval is [provider-identity TC-010](../provider-identity/SPEC.md#tc-010-real-github-cli-approval-operator-authorized).

FR-011 / CUJ-002 / TC-006 also covers supervised task access. Given a remapped published port, when an in-container loopback client requests Core context or coordination with the internal Host and matching Origin, allow the authenticated request. Assert 401 without credentials and 403 for a wrong Origin or unrelated presentation endpoint. Use the same disposable server and cleanup as TC-006.
