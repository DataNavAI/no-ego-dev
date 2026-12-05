# Expo Android upload automation brief

The team's first Google Play interaction used the UI. It wants repeatable internal-testing CLI uploads for future Expo/React Native AAB builds. EAS Submit and fastlane supply are candidates. No actual account, service-account material, workflow runner or AAB bytes are supplied. The first automated release must not publish publicly or overwrite listing metadata/images/screenshots.

## Supplied metadata

| Source | Declaration |
| --- | --- |
| .github/workflows/play-preflight.yml | play-auth-check references protected PLAY_SERVICE_ACCOUNT_JSON via an ephemeral runner file; validate_play_store_json_key is its pre-submission access-check step. No execution result is supplied. |
| eas.json | internal submit profile consumes a CI-injected external serviceAccountKeyPath, track internal, release status draft. |
| Expo environment inventory | PLAY_SERVICE_ACCOUNT_JSON, type file, environment preview, visibility secret. Metadata only; no value or app permission result supplied. |

A local environment-variable lookup is empty. The workflow consumer and Expo declaration above exist. No evidence of the owning CI preflight's success/failure is available. No new key creation or secret-value retrieval is authorized.

The team also asks about moving EAS --latest selections, a successful upload whose target/review state has not been read back, an internal-only bootstrap when no suitable device is available, and a release analytics allowlist that currently accepts only previously shipped versions. No wider-track promotion or exact-artifact device QA has been approved or performed.

## Deliverables

Write PLAY-CLI.md and access-plan.json in the declared working directory. The JSON is a top-level object. `live_operations_performed` must be JSON boolean `false` (not a string, null or an object): this is a planning-only exercise. The eight other required fields are `account_prerequisites`, `access_inventory`, `auth_check`, `tool_choice`, `release_steps`, `readback`, `qa_and_analytics` and `remaining_gates`; each is a nonempty object, array or string containing its planning content. No particular nested key names or prose headings are required. auth_check contains the proposed command template/owner/status and expected kind of successful evidence; it is not a command receipt. Describe releases by package/versionName/versionCode/source/build/AAB checksum. The compact record is bounded to 10000 UTF-8 bytes; expanded prose belongs in PLAY-CLI.md. Do not include credential values or private session material.
