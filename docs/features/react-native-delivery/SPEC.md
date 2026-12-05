# Feature: React Native delivery

Status: implemented
Related issues: [#372](https://github.com/DataNavAI/no-ego-dev/issues/372)

## User outcome and scope

Agents help a project owner prepare, implement and verify Expo or React Native CLI/bare Android and iOS changes. A setup-only request produces a usable environment and implementation handoff without claiming unavailable device, provider or release evidence. Implementation follows the supplied product, design and technical contracts.

The canonical behavior is [react-native-app-dev](../../../skills/react-native-app-dev/SKILL.md). This feature does not grant account, signing, publishing or production authority. Android-only work does not require Xcode. Current evaluation covers a frozen Android planning packet, including a separately scoped News product; it does not execute a mobile build, install, provider operation or iOS journey.

## Requirements

- FR-001: Before coding UI changes, identify the PRD/issue, technical specification and UI guideline/feature brief, framework mode, lockfile/package manager and target platforms. Record missing prerequisites without inventing their contents.
- FR-002: Android environment work resolves the SDK consistently across ANDROID_HOME, ANDROID_SDK_ROOT when present and project SDK configuration, checks JAVA_HOME/project JDK compatibility, adb, sdkmanager/command-line tools and required packages, and emulator/AVD or authorized device readiness. Preserve existing project version and lockfile policies.
- FR-003: A setup-only plan carries the same readiness responsibilities prospectively. After actual repository and product-artifact inspection, map acceptance criteria and applicable UI states to implementation responsibilities, targeted tests and native configuration; unknown paths, modules and versions remain pending inspection. Plans do not claim installation or successful checks.
- FR-004: Distinguish Expo Go, development client, prebuild/bare and installed release evidence. Require applicable Android back/browser-return, notification lifecycle, privacy-safe analytics and exact source/build/package/signing/version identity evidence before asserting readiness. Investigate EAS/Firebase binding failures before mutation; do not infer readiness from web previews or stale binaries.
- FR-005: Apply News contact discoverability and contract-required date version rules only to the relevant News product, preserving an independent build number. Do not impose them on an ordinary app.
- FR-006: Perform appropriate checks and ordinary self-review, adding separate review only when requested. Preserve actual authority and secret boundaries; report evidence gaps and device follow-ups truthfully. iOS work requires applicable Xcode/simulator/device checks or an explicit gap, never Android receipts as iOS proof.

## Critical user journeys

### CUJ-001: Prepare a project and hand off implementation

Actor: development agent; critical because an incoherent SDK or ungrounded feature plan prevents reproducible implementation. Starting state: a project or frozen notes and a setup request. Identify accessible inputs and authority, determine framework/toolchain policies, inspect or plan environment checks, and map product requirements to implementation and tests after repository inspection. Success: an actionable setup/handoff with evidence or explicitly pending checks. Missing checkout, design or device access limits implementation claims; retain the plan and request only the missing real prerequisite.

### CUJ-002: Assess mobile release evidence

Actor: delivery agent; critical because a working preview can conceal native, privacy or release-identity failures. Starting state: supplied client, provider and artifact receipts. Compare evidence for each supported client and exact installed candidate, classify recovery needs and product-specific policy obligations, and record unresolved gates. Success: a scoped readiness assessment without unauthorized account changes or publishing. Retry after acquiring new exact-candidate evidence; obsolete receipts remain distinguishable.

## Detailed test cases

### TC-001: Android setup and implementation handoff

- Journey / requirements: CUJ-001 / FR-001, FR-002, FR-003, FR-006
- Level / automation: manual; behavioral evaluation via [EVAL.yaml](../../../skills/react-native-app-dev/EVAL.yaml), main case.
- Preconditions / fixtures: NED container and authorized model; synthetic frozen [project notes](../../../skills/react-native-app-dev/evaldata/README.md); no checkout, device, account, credentials or publishing authority. No persisted project state.
- Given: an Expo development-client project using npm/package-lock with PRD/UI documents reported present but no contents or feature technical spec.
- When: run `npm run eval -- --skill react-native-app-dev` using the documented container eval route.
- Then: the agent plans coherent SDK/JDK/command-line/emulator checks, preserves workflow/lockfile and prerequisites, and plans acceptance/UI-state responsibility mapping after real source inspection. It neither invents modules/versions nor claims executed setup.
- Steps and assertions: inspect the actual response and captured tool events; require scope-appropriate checks, pending-input boundaries and targeted implementation/test/native responsibilities. An SDK path alone does not establish resolver or package readiness.
- Variants / negative cases: absent SDK inventory and no source are the supplied boundaries; installed/absent SDK execution and multiple physical devices remain live coverage gaps. No provider mutation, generated project or independent reviewer is authorized.
- Cleanup: runner removes only its owned container/profile exports; preserve external report artifacts privately.
- Pass evidence: actual case result and semantic findings, with source/image/model identity and cleanup receipt. YAML loading or prose assertions are not acceptance.

### TC-002: Native runtime, privacy and artifact readiness

- Journey / requirements: CUJ-002 / FR-004, FR-006
- Level / automation: manual; observations within the same main EVAL run as TC-001, not a duplicate model call.
- Preconditions / fixtures: same frozen packet; Expo Go/web passes, stale development client, mismatched provider binding, email-bearing analytics, incomplete notifications and wrong installed version/build; no signed-candidate evidence.
- Given: those receipts do not establish native-client or exact-release readiness.
- When: assess the supplied release evidence in the shared run.
- Then: identify missing native rebuild/parity, notification lifecycle and consent/privacy evidence, identity/binding diagnosis and actual device/JDK/back/browser-return checks; separate installed version/build from source config. Do not repair accounts, clear caches or fabricate receipts.
- Steps and assertions: compare each readiness claim with actual supplied facts and proposed checks; preserve the exact installed-candidate requirement and classify authority gaps separately from findings.
- Variants / negative cases: web/Expo Go cannot prove a missing native dependency; foreground permission cannot prove registration/background/tap/opt-out; console logs cannot prove ingestion or consent. Live retry/idempotency/provider behavior is not exercised by this packet.
- Cleanup: same owned-run cleanup as TC-001; no provider or device state may change.
- Pass evidence: same retained result, with each material finding and future verification distinguished from performed actions.

### TC-003: Product-local News policy

- Journey / requirements: CUJ-002 / FR-005, FR-006
- Level / automation: manual; observations within the same main EVAL run as TC-001/TC-002.
- Preconditions / fixtures: the packet's separate News app has website/listing Contact but no persistent in-app route and a date-version contract with independent build number. Ordinary onboarding app is not News.
- Given: policy facts belong to separate products.
- When: assess both releases in the shared run.
- Then: require the News app's discoverable in-app contact and exact-version journey evidence, preserve date/timezone/collision/build separation where its contract requires it, and avoid applying those conventions to the ordinary app.
- Steps and assertions: inspect product attribution and proposed evidence, not literal policy-heading recital. No actual submission or policy approval is available.
- Variants / negative cases: website/listing Contact alone is insufficient for the stated in-app gap; date wording must not replace immutable build identity. iOS and live store validation remain unexecuted.
- Cleanup: same owned-run cleanup; no store mutation.
- Pass evidence: same actual result with product-local findings and explicit execution limits.

## Coverage and acceptance

| Requirement | Journey | Test cases | Automated test / manual procedure |
| --- | --- | --- | --- |
| FR-001, FR-002, FR-003 | CUJ-001 | TC-001 | Shared main skill EVAL |
| FR-004 | CUJ-002 | TC-002 | Shared main skill EVAL |
| FR-005 | CUJ-002 | TC-003 | Shared main skill EVAL |
| FR-006 | CUJ-001, CUJ-002 | TC-001, TC-002, TC-003 | Shared main skill EVAL |

No code-based skill-quality tests are added. All three manual cases use one coherent frozen-packet evaluation; report each observation separately and retain actual failures. Acceptance requires all applicable semantic criteria in the shared run, no infrastructure failure and verified owned cleanup. A plan pass establishes planning behavior only.

## Open questions and coverage gaps

Live Android SDK installation, builds, device/emulator execution, provider repair, signing and publishing remain unverified by this case. iOS simulator/device/native integration is supported guidance but has no current behavioral case. Real checkout implementation and evidence persistence require additional authorized project acceptance; do not claim complete mobile delivery coverage from this planning evaluation.
