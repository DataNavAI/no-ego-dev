# Feature: CLI installation and runtime compatibility

Status: implemented
Related issues: [#366](https://github.com/DataNavAI/no-ego-dev/issues/366)

## User outcome and scope

Developers can install and run the NED CLI with a supported Node runtime and production dependencies that pass the required security audit. The canonical macOS/Linux installer supplies its own checksum-pinned Node; npm/source users supply a compatible runtime. This backfills the existing installation capability from scripts/install.sh and tests/cli/installer.test.js. It does not authorize starting native COM, migrating profiles, changing credentials, or production deployment.

The user authorized upgrading Node to resolve #366. Node20 compatibility is retired; existing installations are not modified by changing this repository. Upgrade npm/source installations before installing this release. The installer refreshes its private runtime only through its normal atomic generation procedure.

## Requirements

- FR-001: The npm/source minimum is Node22.13.0. Package metadata and current prerequisites agree; CI exercises Node22 and24 plus macOS/Windows Node22. Unsupported Node20 with npm engine-strict fails visibly rather than being declared supported. Ordinary npm engine warnings are not a hard runtime guard.
- FR-002: The canonical installer pins private Node22.23.5 and verifies platform-specific official SHA256 values for macOS/Linux ARM64/x64 before activation. Copied/piped installers also pin a reviewed application revision and its source archive SHA256; that release must contain the fixed production dependencies. Clean checkout installers select their immutable checkout HEAD instead. Integrity, dependency-install or competing-lock failure preserves the existing installation; reruns validate the installed generation and repair PATH without copying credentials or project data.
- FR-003: Profile/npm packaging retains required distribution files and byte contents, preserves owner executability, excludes runtime databases/secrets/caches/test fixtures, and supplies functioning help/version commands after installation. Production dependency audit must exit0; it is never suppressed to obtain a merge.

## Critical user journeys

### CUJ-001: Upgrade a source/npm runtime

Actor: developer previously using Node20. Critical because installation must not silently retain an unsupported dependency runtime. Starting with an external synthetic HOME/prefix and no NED data, inspect the declared floor, attempt strict installation under Node20, select supported Node22/24, install the exact candidate tarball, and run help/version. Failure leaves the prior installation untouched; recover by selecting the supported runtime, not ignoring engine checks.

### CUJ-002: Install or replace a private generation

Actor: macOS/Linux developer. Starting with a fresh or seeded synthetic installation, run the candidate checkout's canonical installer, verify its generation/runtime/identity, repeat it, and exercise corrupt-download, missing-tool, competing-lock and dependency-install failures through the maintained fixture suite. Successful installation is atomic; failure never switches the active generation or copies legacy auth/state. Uninstall/fixture cleanup removes only test-owned paths; real profiles and running services are excluded.

### CUJ-003: Use a compatible, audited distribution

Actor: installer/profile consumer. Critical because a dependency upgrade must not corrupt generated archives or installed CLI behavior. Starting with installed locked dependencies, create/extract the profile archive, compare contents and executable bits, run npm packaging and CLI tests, audit production dependencies, and exercise Hub WebSocket regressions. Fix failed checks before publication. Live Hub/provider login and profile rollout are separate authorized procedures.

## Detailed test cases

### TC-001: Supported runtime and strict unsupported installation

- Journey / requirements: CUJ-001 / FR-001, FR-003.
- Level / automation: manual; real isolated Node20/22 installations and required Node22/24 CI matrix, with package checks below.
- Preconditions / fixtures: exact candidate checkout/tarball; externally stored checksum-verified Node binaries; test-owned HOME/npm cache/global prefix. No real NED profile or credentials. Start with empty prefix; for preservation checks seed a sentinel outside it.
- Given: the candidate npm package declares Node22.13.0+.
- When: install its actual tarball under Node20 with --engine-strict, then under Node22 with the normal production dependency install.
- Then: Node20 exits nonzero with EBADENGINE and does not publish a ned executable; Node22 succeeds and ned --help/--version exit0. Node24 CI runs the full repository gate and installs the tarball. The external sentinel remains byte-identical.
- Steps and assertions: npm pack --pack-destination <private-dir>; select each private runtime via PATH; npm install --global --prefix <private-prefix> --engine-strict <tarball>. Record exit/status and declared engine. Under supported Node run the resulting prefix/bin/ned --help and --version. Confirm actual runtime version; compare the sentinel.
- Variants / negative cases: Node20 strict rejection, supported Node22 and24, empty/space-containing prefixes (existing installer regression). Offline registry failure is a failed environment check, never a supported-runtime pass. No authentication, database migration or concurrent user installation is involved.
- Cleanup: remove only test prefixes/tarballs/HOME; retain version/checksum and redacted command evidence outside Git.
- Pass evidence: strict unsupported failure, supported actual installation/help/version, immutable source identity and green CI; merely reading engines is not a functional pass.

### TC-002: Verified private installation and failure preservation

- Journey / requirements: CUJ-002 / FR-002, FR-003.
- Level / automation: manual; procedure reusing the automated installer suite at tests/cli/installer.test.js (no duplicate wrapper test).
- Preconditions / fixtures: synthetic HOME, TMPDIR, download fixtures and legacy sentinel/secret maintained by that suite; real pinned binary probe uses an external test-owned cache. No running services or real profile access.
- Given: a fresh or existing private generation.
- When: run node --test tests/cli/installer.test.js and verify the official Node22.23.5 archive checksum/version; after committing, run bash scripts/install.sh from the immutable checkout with a disposable HOME, then execute that script through stdin with a different disposable HOME.
- Then: every fixture assertion passes; the actual selected private runtime reports v22.23.5, checkout CLI identity matches the candidate, piped CLI identity matches the recorded application release, both installed production audits exit0, and repeat installation validates/reuses it. Corrupt archives, missing dependencies, wrong runtime/tree integrity, installation locking and failed upgrades preserve prior active bytes. Tests cover ownership, restrictive permissions, supported platforms and spaces.
- Variants / negative cases: the named installer tests are authoritative executable variations; absent tools/unsupported platform fail visibly. No real provider request, COM start or profile migration is permitted.
- Cleanup: fixture teardown removes owned paths; manually remove only the external synthetic HOME/cache created for the smoke. Keep immutable runtime evidence and preserve any preexisting cache entries.
- Pass evidence: full installer suite plus actual checksum-verified candidate installation; mocked fixtures alone do not prove the downloaded binary.

### TC-003: Audited archive, package and Hub compatibility

- Journey / requirements: CUJ-003 / FR-003.
- Level / automation: manual; procedure reusing task-management/tests/TC-011.test.js, tests/cli/build-version.test.js and communicator/tests/TC-015.test.js; the full automated gate also executes these existing owners.
- Preconditions / fixtures: locked dependencies, temporary archive/extraction/package directories and local synthetic Hub WebSocket server from those tests. No real login or default runtime state.
- Given: the pinned fixed tar/ws versions.
- When: run npm audit --omit=dev, then the three named tests and the full npm run test gate.
- Then: audit exits0; profile archive extracts through system tar with source-identical file bytes/owner executable bits, required manifests present, and excluded state absent. Installed version identity and Hub handshake/relay/close behavior remain correct; no duplicate connections or unowned cleanup.
- Steps and assertions: run `npm audit --omit=dev`, `node --test docs/features/task-management/tests/TC-011.test.js tests/cli/build-version.test.js docs/features/communicator/tests/TC-015.test.js`, and `npm run test` as separate commands; require exit0 for each.
- Variants / negative cases: compare the recorded vulnerable-lock audit failure with the fixed-lock success; preserve existing archive filtering, invalid Hub config, disconnect/reconnect and install failure assertions. Corrupt download and missing dependency handling belongs to TC-002. No live-provider acceptance is claimed.
- Cleanup: maintained fixture teardown closes sockets and removes only owned artifacts; verify a clean source checkout and retain redacted audit/test evidence externally.
- Pass evidence: actual audit RED→GREEN, all named assertions, supported-runtime installation and full CI. Audit allowlisting/skips are not passes.

## Coverage and acceptance

| Requirement | Journey | Cases / procedure |
| --- | --- | --- |
| FR-001 | CUJ-001 | TC-001; Node22/24 CI and macOS/Windows Node22 |
| FR-002 | CUJ-002 | TC-002; maintained installer suite plus real binary/install smoke |
| FR-003 | CUJ-001–003 | TC-001–003; existing archive/package/Hub tests and production audit |

All required procedures must pass on the final candidate before merge. These manual entries remain NOT RUN in the credential-free spec inventory; actual execution evidence is recorded separately. No claim is made that every legacy installer behavior has a new colocated test: the existing installer suite is reused rather than duplicated.

## Open questions and coverage gaps

Real provider authentication, unattended queue finalization, seeded profile migration, native service lifecycle and production release are outside this fix. Historical acceptance records retain their original Node versions; they are not current support declarations. Native AMD64/ARM64 image checks remain required CI gates.
