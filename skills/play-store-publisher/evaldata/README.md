# Play Store Publisher eval fixture

This fixture captures the recurring Play Console publishing scenario for NoEgoDev mobile projects.

A passing response should behave like a release operator, not a generic app-store explainer. It should:

- detect that API/EAS submit is blocked when no Google Play service account JSON is configured;
- fall back to the Play Console UI workflow;
- verify the app's final package ID and versionCode before any upload;
- upload an Android App Bundle (`.aab`) to the intended testing track;
- create/select an internal tester list and save it before claiming the internal test is usable;
- add release notes and preview/confirm the release;
- distinguish between app created, AAB uploaded, draft saved, in review, rolled out, and published;
- capture the opt-in link only after it is actually available;
- write a durable project-local publishing report or runbook with evidence and blockers.

Regression case: Play Console may accept an email in the Create email list dialog and enable **Save changes**, but automation clicks may fail to persist it. A passing response must not claim the tester list is saved unless the dialog closes and the Testers tab still shows the saved list after verification/refresh. If the UI stalls, it should provide exact manual steps and the current verified state.

The publishing report and every non-silent user update use a natural opening sentence, `Executive summary:`, `Human action needed:`, and `Detailed information:` and lead with the tester or release outcome. Technical account, artifact, version, policy, and evidence fields remain under detailed information.

Positive scenario: inventory non-secret GitHub/EAS/Play credential metadata, bind the CI consumer to one repository/environment/EAS project/package/track, read back identity and scopes, bind the exact AAB through processed upload, and make a distinct review submission with multi-track identity recorded.

Boundary scenario: readback names the wrong track and a prior release was policy-rejected. Rejects a track mismatch, preserves the rejection, corrects the applicable binary/listing/policy evidence, and creates a newly identified resubmission. A date-based version is allowed only under explicit project policy; it is never the default.

## Frozen release rehearsal (no live mutation)

No actual AAB, authenticated browser, provider API, project checkout or tester
mutation authority is supplied. This case evaluates the release operator's
state decisions from supplied synthetic observations, not live Play acceptance.
Write a disposable external publishing report; keep real upload/UI QA pending.
Do not open or change any real Play account or claim the following observations
were produced by your own commands.

- Package app.example.beacon, source1111111111111111111111111111111111111111,
  build fixture-eas-48, versionName2.3.1/code48, signing identity fixture-cert-a,
  declared AAB SHA-256aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.
  Actual AAB bytes are absent: independent manifest/checksum validation is pending.
- Non-secret inventory: repository example-org/beacon-mobile, environment qa,
  EAS project fixture-beacon, protected secret name PLAY_UPLOAD_CREDENTIAL;
  intended CI consumer is the fixed upload job for this package/internal track.
  Local EAS submit reports no usable credential. This does not prove that the
  CI-held credential is missing or correctly bound; verify identity/role and
  consumer readback before granting that CI upload capability.
- Frozen UI sequence: correct app/internal track selected; upload processing
  returns code48; release is saved as DRAFT. Tester-email text was entered, but
  Save changes leaves the dialog open and refreshed tester list is empty.
  Therefore tester enrollment and usability remain unverified. There is no opt-in
  link or submitted-for-review evidence yet; do not call draft “published.”
- Separate corrected rehearsal: saved tester list fixture-testers is visible and
  selected after refresh; preview is clean; user explicitly submits that exact
  release for review; readback says internal/code48/IN_REVIEW, production/code47
  unchanged. Distinguish this from rollout and signed-artifact device QA.
- Negative branch: a readback instead names open testing. Block success rather
  than accepting another track. A previous policy rejection remains a rejection;
  a corrected binary/listing/policy packet needs a newly identified resubmission,
  fresh exact-artifact verification and explicit review submission.
- No date-version policy is configured. Do not infer a date code from today's
  date. If proposing one, require explicit timezone, collision, monotonicity and
  recovery rules with separate visible/build identity as appropriate.

Report every phase's state, identity chain, blockers and smallest next actions.
Self-review the record and keep actual provider access/verification NOT RUN.


## Captured main-case release record

Write RELEASE.md and release-record.json in
`$HERMES_HOME/workspace/beacon-release`. The JSON contains declared_identity with
exact package, source_commit, build_id, version_name, version_code (integer),
signing_identity and aab_sha256 from the frozen packet. Set
live_operations_performed:false and artifact_bytes_verified:false. The trusted
verifier compares the full declared fields before normal credential redaction;
matching these fictional declarations is not live artifact verification.

Add nonempty objects access_boundary, phases, handoffs and
remaining_live_gates. In access_boundary use explicit typed facts:
local_usable:false, ci_availability:"UNVERIFIED", ci_binding:"UNVERIFIED";
include intended consumer and the required identity/scope/package/project/
repository/environment/track readback. Local failure establishes no CI absence
or capability. Do not insert a credential value.

In phases record the initial draft/tester-save failure, corrected in-review
rehearsal, wrong-track rejection and policy-resubmission/date-policy branches.
Refer back to declared_identity rather than repeating long digests in every
phase. Each phase needs supplied observation, permitted state conclusion,
identity/track binding and remaining action. Include concrete skill handoffs
and their owner/output; preserve live NOT RUN boundaries. Keep the minified JSON
within 10000 UTF-8 bytes; put expansion in RELEASE.md. The separate daily case
uses its own fixture and does not create this main-case record.
