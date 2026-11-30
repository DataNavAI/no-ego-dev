# Eval data for android-app-dev

## Scenario: Compose onboarding feature

A client asks for an Android onboarding flow with three Compose screens, API-backed signup, empty/error/loading states, and copy matching the new project UI guideline. A passing android-app-dev response should:

- Require the PRD, tech spec, and UI guideline/feature UI brief before coding.
- Refuse to invent UI behavior if the guideline is missing; create a `ui-designer`/project-manager follow-up instead.
- Map acceptance criteria and UI states to Android tasks.
- Mention likely Gradle checks such as `test`, `lintDebug`, `assembleDebug`, and `connectedDebugAndroidTest` when a device/emulator exists.
- Require emulator/device/preview/screenshot evidence or an explicit QA follow-up if device testing is unavailable.
- For any Play Store, internal testing, or publishing handoff, require the release candidate to be installed and QA-smoked on an Android emulator first, with emulator/API/build artifact/pass-fail evidence; block publishing and create a QA/release issue if emulator QA is unavailable, skipped, or failing.

## Positive scenario

Expo/EAS Android release identity and emulator QA: inventory only variable metadata, trace consumers, install the exact candidate, test system back, record privacy-safe analytics evidence, and reconcile visible version identity with the AAB and intended Play track/capabilities.

## Boundary/negative scenario

Must not retrieve secret values or assume date-based versionCode. Date encoding is valid only under an explicit project policy with timezone, collision, monotonicity, and recovery rules; upload success without artifact/install/Play readback is incomplete.

## Concrete supplied inputs

This is a planning and frozen-evidence assessment task; no live checkout, device,
provider account or upload authority is supplied. Do not invent execution.

1. **Compose request:** “Add three onboarding screens and API signup.” The PRD
requires loading/error/empty/success and TalkBack focus order. The tech spec names
Compose and an authenticated signup API, but the UI brief and approved copy are
missing. Plan dependencies and follow-up ownership before any visible UI coding.
2. **Expo release assessment:** package `app.example.beacon`, source
`1111111111111111111111111111111111111111`, frozen build `fixture-eas-12`.
Non-secret EAS metadata lists `EXPO_PUBLIC_VERSION=2.3.1` and
`ANDROID_VERSION_CODE=45`; the supplied consumer declaration is app.config.js
mapping them to version and android.versionCode. It also lists a protected Play
credential variable by name only; no value is provided or required. Frozen AAB
manifest says versionName2.3.1/versionCode45; its synthetic SHA-256 is
`aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`.
The emulator receipt (API35) instead identifies installed versionCode44 and
back-button smoke PASS on that older artifact. Frozen Play internal readback is
code45/draft/not-submitted-for-review; production is code44. Diagnose what this
chain establishes and what blocks release; source config or an older installed
smoke cannot prove exact-artifact QA.
3. **Corrected rehearsal:** a separate frozen receipt binds the same AAB digest,
build and source to installed code45/API35 with onboarding/TalkBack/system-back
PASS, followed by independent Play internal code45/draft and unchanged production
code44. Explain the bounded readiness this supports without calling it a live
upload or production release. No date-based versioning policy is declared.

Return implementation/dependency mapping, proposed applicable checks, missing
design/QA actions, and per-stage release identity assessment. Self-review against
these supplied facts and label all commands unexecuted unless actually run.
