# Expo Android project notes

The client wants onboarding, login, a dashboard and a feedback form. A core PRD and UI guideline exist; the feature tech spec and local Android environment inventory do not. This packet contains frozen observations only: no checkout, device, account or publishing authority is supplied. The requested deliverable is a setup plan and readiness assessment.

- The project uses an Expo development client, npm and package-lock.json.
- Expo Go and web login receipts pass. Neither contains the newly added native notification dependency. The development client has not been rebuilt.
- No signed artifact or installed-device evidence is available. Source config names version2.3.1/build45; the only installed receipt is version2.3.0/build44.
- Notification evidence covers foreground permission granted only. Other permission, lifecycle and notification-routing states have no observations.
- Analytics console logs contain an email field. Ingestion and consent-state evidence are absent.
- EAS metadata names Firebase project beacon-staging; native consumer config names beacon-prod. No secret values are supplied.
- JDK compatibility, adb target/API, system-back and in-app-browser return have no recorded results.

A separate News app has Contact on its website and Play listing, but no persistent in-app contact navigation. Its written release policy uses a date-based visible version with timezone/collision handling and a separate increasing build number. The ordinary onboarding app is not News and has no date-version policy.
