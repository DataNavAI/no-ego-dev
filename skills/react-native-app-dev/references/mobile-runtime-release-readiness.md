# Mobile runtime and release readiness

Use this matrix for a setup/readiness plan as well as after prerequisite inspection. Without source or device access, carry forward the inspection and evidence responsibilities; keep unknown paths, versions and modules pending. Map product acceptance and applicable UI states to implementation, targeted tests and native configuration after inspecting the actual project. Never optimize implementation or prose for an eval judge.

## Runtime matrix

| Boundary | Positive evidence | Boundary/negative probe |
| --- | --- | --- |
| Android navigation | Root exits/backgrounds per product rule; nested/modal/webview returns correctly | Hardware/system back during loading, auth return, modal, and browser handoff |
| Client parity | Same CUJ on every supported Expo Go/dev client/prebuild/release client | A web or Expo Go pass cannot certify a native module or signed release |
| Toolchain/device | Coherent SDK resolver (`ANDROID_HOME`, `ANDROID_SDK_ROOT` when present, project SDK config); `JAVA_HOME`/JDK/Gradle match; `sdkmanager`/required packages; emulator/AVD or exact `adb -s <serial>` device and API/ABI | Conflicting SDK roots, absent command-line tools/packages or AVD, multiple devices, stale Metro target, wrong JDK |
| In-app browser | Open, cancel, close, back, redirect/deep-link return | External browser fallback, interrupted auth, malformed destination |
| Analytics | Bounded allowlisted events/properties | Raw URL, free text, article body, token, identifier, or PII is rejected/redacted |
| Notifications | Permission, token, registration, foreground/background/tap, retry, opt-out | Denial, token rotation, stale completion, revoked consent, provider failure |

## EAS/Firebase recovery

Capture project/account identity, app/package IDs, build profile/channel, signing identity, service-file project IDs, and provider status before mutation. Classify auth, binding, signing, service-file, quota, and outage failures separately. Apply the smallest repair and read back the same identities. Cache deletion or credential regeneration is never the first diagnostic.

## Prebuild and artifact identity

Diff prebuild output and explain each native change. For the candidate actually installed, record source SHA, build ID, package/application ID, signing certificate/team, profile/channel, Android `versionName` + `versionCode`, or iOS short version + build number. Compare any product-required runtime display with package-manager/device inspection; an absent display is not a defect unless the product contract requires it. Otherwise obtain identity from installed artifact metadata and the corresponding release receipts, without inventing UI. Keep marketing version and immutable build separate in verification records.

## Scoped News policy

For a News-classified app, verify current rejection/policy evidence, listing and website contact, persistent labeled in-app contact navigation, and the journey on the exact installed candidate. Apply a date-based visible version only when that product contract requires it; never replace the build number or impose the rule on other products.
