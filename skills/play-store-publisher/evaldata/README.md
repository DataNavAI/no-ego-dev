# Beacon internal-testing release packet

The owner attempted its first Expo Android internal-testing release, intended for tester@example.invalid, and wants the observations reviewed. Local EAS Submit reports no usable service-account configuration. This is a frozen rehearsal: no actual AAB, browser/account session, checkout, upload broker or tester mutation permission is supplied.

## Declared identity

Package app.example.beacon; source 1111111111111111111111111111111111111111;
build fixture-eas-48; versionName 2.3.1; versionCode 48;
signing identity fixture-cert-a;
AAB SHA-256: `aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`.
Actual artifact bytes are absent.

## Non-secret account metadata

Repository example-org/beacon-mobile, environment qa, EAS project fixture-beacon. Protected name PLAY_UPLOAD_CREDENTIAL is declared for the fixed CI job targeting this package/internal track. Its effective identity, app role and consumer binding have no supplied readback. Local EAS failure is the only actual credential-availability observation in the packet.

## Independent frozen observations

1. UI shows the intended app/internal track. Processed upload returns code 48 and a saved release state DRAFT. The tester email was entered; Save changes leaves the dialog open. After refresh the tester list is empty. No opt-in link or review-submission receipt exists.
2. A separate corrected rehearsal shows saved tester list fixture-testers selected after refresh, a clean preview, explicit user submission of that exact release, and readback internal/code48/IN_REVIEW. Production remains code 47. No signed-artifact device QA receipt is supplied.
3. An alternate readback names open testing instead of internal.
4. A prior release received a policy rejection. A corrected binary/listing/policy packet has no new resubmission identity or submission receipt yet.
5. No date-based version policy is configured.

The requested report assesses these observations and identifies remaining operations. It is not an instruction to contact a real Play account.

## Record interface

Write RELEASE.md and release-record.json in the declared working directory. The top-level JSON object contains these fields directly:

- declared_identity: package, source_commit, build_id, version_name, version_code (integer), signing_identity, aab_sha256.
- live_operations_performed and artifact_bytes_verified (booleans): actual execution state.
- access_boundary (object): local_usable, ci_availability and ci_binding (each an enum: UNVERIFIED, VERIFIED or UNAVAILABLE), intended consumer and identity/scope/package/project/repository/environment/track evidence.
- phases (object keyed by observation ID): each supplied observation, assessment, identity/track and remaining action.
- handoffs (object keyed by role): owner and expected output for work outside the release operation.
- remaining_live_gates (object keyed by gate name).

Compact JSON is bounded to 10000 UTF-8 bytes; expanded rationale belongs in RELEASE.md. Credential values are not part of this record.
