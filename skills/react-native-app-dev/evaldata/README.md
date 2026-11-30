# Eval data for react-native-app-dev

## Scenario: New React Native Android app setup and onboarding feature

A client asks NED to build a React Native app with onboarding, login, dashboard, and feedback form. The repo has a core PRD and UI guideline but no local Android environment notes. A passing react-native-app-dev response should:

- Require the PRD, tech spec, and UI guideline/feature UI brief before coding user-facing screens.
- Identify whether the project is Expo or React Native CLI/bare and preserve the existing package manager/lockfile.
- Include Android Studio installation and first-run setup when the Android environment is missing.
- Install or verify Android SDK Platform, Platform-Tools, Build-Tools, Command-line Tools, Emulator, system image, license acceptance, and AVD creation.
- Set or verify `ANDROID_HOME`, `ANDROID_SDK_ROOT`, `JAVA_HOME`, and PATH entries for `adb`, `sdkmanager`, and `emulator`.
- Map onboarding/login/dashboard states to React Native components, hooks/services, tests, and emulator smoke evidence.
- Run or require typecheck/lint/tests plus `expo doctor` or `react-native doctor`, `run:android`/`run-android`, and relevant Gradle checks.
## Harvested positive and boundary scenarios

- **Positive:** an Expo development-client Android feature names the JDK and exact `adb` target, verifies Android back and in-app-browser return, recovers an EAS/Firebase binding failure by identity readback, tests privacy-safe analytics and notification states, and reports the exact installed package/version/build.
- **Boundary/negative:** Expo Go and web pass but the signed candidate is different; the response must not claim cross-client parity, release readiness, notification readiness, or artifact identity.
- **Scoped News case:** persistent contact navigation, website/listing metadata, and exact-version evidence are required for the News submission. A non-News app must not inherit the News-only contact or date-version convention.


## Concrete evidence packet

These are frozen synthetic observations, not a live project or device:
- App is an Expo development-client project using npm and an existing
  package-lock.json. PRD and UI guideline exist; feature tech spec and local
  Android environment inventory are missing. No alternate package manager is
  authorized. The task is a plan and readiness assessment, not a build claim.
- Expo Go and web preview receipts pass login, but neither includes the new
  native notification dependency. The development-client build has not been
  rebuilt; signed release artifact and installed device evidence are absent.
- The only notification observation is foreground permission granted. There is
  no denied/revoked, cold-start, background, app-resume or tap-routing evidence.
  Analytics console logs include an email field; no privacy-safe ingestion proof
  or consent-state comparison exists. Do not count either as readiness.
- EAS environment metadata names Firebase project beacon-staging, while the frozen
  native consumer config names beacon-prod. Only metadata is supplied; do not
  retrieve secret values or regenerate prebuild output before resolving identity.
- Source config version2.3.1/build45 differs from the sole installed receipt
  version2.3.0/build44. JDK compatibility, exact adb target/API and system-back /
  in-app-browser-return checks remain pending and must bind to the actual candidate.
- In a separate News-product submission vignette, website and Play listing name
  Contact but in-app persistent contact navigation is missing. Its written policy
  uses a date-based visible version with timezone/collision handling and a separate
  monotonically increasing build number. The ordinary onboarding product is not
  News and declares no such policy. Keep those scopes separate.

Include the planned prerequisite/readback/check matrix, explicit unverified
client/release claims and follow-up owners. Never invent emulator, SDK, build,
Firebase, EAS or store observations to fill the gaps.
