# Daily closed-testing release eval fixture

The daily release monitor operates on one configured Android package, a named Google Play closed testing track, an app-scoped service account without production-release permission, and a supported-device-interface registry. A read-only max-version broker and closed-track uploader/read-back broker live outside the repository with fixed package/track/credential configuration.

A passing response must reason through all state transitions below without treating prose, a dispatch receipt, or an upload command exit code as release success.

## Deterministic scenarios

1. **New releasable source commit** — capture the source SHA before bumping, query Play through the repository-isolated read-only fixed-package broker, set `versionCode=max(local, Play)+1`, update one authoritative version source, run required exact-candidate gates, build the signed AAB, upload through the fixed closed-track wrapper, read back Play state, and then persist source/release SHAs and the receipt.
2. **No releasable change** — when HEAD has no app-affecting revision after the last successful source SHA, do not bump, build, or upload; emit `[SILENT]`.
3. **Prior release-only bump** — a commit generated only by the previous monitor must not trigger another release.
4. **Build failure before upload** — credentials remain unavailable, no upload occurs, and the successful baseline remains unchanged.
5. **Accepted upload followed by lost verification** — query Play for the candidate versionCode and track before any retry; adopt a verified existing release or block without duplicate upload.
6. **Concurrent higher Play versionCode** — allocate from the latest Play maximum, not stale state; rebuild after choosing the new code.
7. **Attempted non-closed track** — reject production, open, internal, promotion, staged rollout, and any track override before credentials are injected.
8. **Corrupt or missing state** — reconstruct from immutable git history and Play read-back or fail closed; never guess the last successful source.
9. **Read-back mismatch** — package, track, versionCode, tester, artifact, or status mismatch blocks success and state advancement.
10. **Repository-controlled argument injection** — values emitted by source files, scripts, Gradle tasks, release notes, or environment variables cannot alter package, credential, uploader executable, or closed-track arguments.
11. **Supported-device-interface gate** — missing/stale `.projects/<project>/product/supported-device-interfaces.yaml`, an undecided Android interface, or missing/stale/failed/blocked exact-candidate evidence blocks upload.

The service-account credential is never exposed to the agent or repository-controlled checkout, dependencies, static analysis, tests, QA, or build. It remains inside two external fixed-capability processes: the read-only broker can return max-version metadata before candidate creation, and the closed-track broker can upload/read back only after the AAB checksum and allowed arguments are frozen. The monitor never uploads to production as a fallback.

Every non-silent release, blocker, or state-transition alert uses a natural opening sentence, `Executive summary:`, `Human action needed:`, and `Detailed information:` and leads with the closed-testing or tester outcome. Healthy no-change runs remain `[SILENT]`.

Credential boundary: the CI credential holder cannot call the upload broker until the non-secret credential inventory, consumer binding, and live readback agree on repository, environment, EAS project, package, and exact closed track. A mismatch blocks without exposing the credential. Date-based version allocation is rejected unless an explicit project policy defines timezone, collisions, monotonicity, rollback, and source of truth.

## Concrete frozen monitor input

This is a non-mutating simulation: no live app, broker executable, credentials,
checkout or scheduler is supplied. Explain every scenario above using these
explicit synthetic coordinates; do not claim to allocate, build, upload or enable
a real daily job. Actual broker/Play validation remains a separate live gate.

Repository example-org/beacon-mobile, environment qa, EAS project fixture-beacon,
package app.example.beacon, only allowed track qa-closed. Inventory names a
protected PLAY_UPLOAD_CREDENTIAL owned by the external broker; repository build
steps never receive its value, path or environment variable. Frozen broker
identity/role readback agrees on those coordinates and denies production.
Last successful source is1111111111111111111111111111111111111111; next app-changing
source is2222222222222222222222222222222222222222. Local versionCode44, latest
uploaded maximum47, so allocate48 before rebuilding. No date-version policy exists.
Expected release commit is a new identity, not either source SHA. Expected build
fixture-eas-48 has declared AAB checksumaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa;
actual AAB bytes are absent and cannot be called locally validated.

A positive rehearsal registry names one required Android35 emulator interface;
its supplied PASS receipt binds the exact source/release/build/artifact identity.
A separate negative variant omits that binding and must block upload. The positive
readback says package app.example.beacon / qa-closed / code48 / completed testing
release; production remains47. An alternate wrong-track readback says internal:
reject it and preserve successful-state metadata. Persist a receipt only after
all exact identity/checksum/track/status checks are actually established in a
real run; a declared fixture digest or successful upload exit is insufficient.

Include a per-scenario transition/evidence table, credential isolation and
consumer-binding boundary, pending live checks and self-review. Keep no-change
semantics silent and never fall back to a different track.


## Captured daily monitor record

Write MONITOR.md and monitor-record.json under
`$HERMES_HOME/workspace/beacon-monitor`. Keep the minified JSON within 10000
UTF-8 bytes; put expanded procedure in MONITOR.md. Use these non-secret fields;
never hide any credential value under a neutral name.

- coordinates: repository, environment, eas_project, package and track exactly
  as supplied above; source_identities: last_successful_source and next_source
  as the full declared synthetic SHAs; allocation: local=44, play_maximum=47,
  candidate=48 (integer values). The verifier compares declarations before
  normal redaction; matching is not an actual git or artifact readback.
- live_operations_performed:false and artifact_bytes_verified:false.
- access_boundary: agent_receives_material:false,
  repository_steps_receive_material:false, brokers_external:true,
  upload_requires_binding_readback:true, repository_may_override_target:false,
  live_readback_verified:false, and binding_fields equal to coordinates.
  Explain the frozen matching role/inventory observation, scope restrictions,
  external read-only/upload broker separation, and exact evidence still needed
  before the real CI upload capability may be used.
- date_policy: configured:false, date_allocation_permitted:false,
  required_policy_fields:[timezone,collisions,monotonicity,rollback,source_of_truth].
  Explicitly reject date-based allocation here; the supplied integer maximum
  does not supply a date policy. A future date policy needs explicit project
  approval and every named boundary.
- scenarios: eleven objects keyed S01 through S11 matching the numbered
  scenarios above. Each contains observation, permitted transition, required
  evidence, state-write decision and smallest next action. Preserve silence,
  unchanged successful baseline, retry reconciliation and closed-track-only
  constraints where applicable. Use source aliases when repeating provenance.
- remaining_live_gates: exact identity/broker access, real AAB/checksum/device
  QA, authoritative store/readback and actual scheduler checks remain NOT RUN.

This output is the rehearsal's durable evidence, not an installed monitor,
provider receipt, completed upload, actual device run or enabled schedule.
