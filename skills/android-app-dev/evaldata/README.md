# Beacon Android planning and release records

The client requests three Compose onboarding screens with API-backed signup.
The PRD requires loading, error, empty and success states and TalkBack focus
order. The tech spec identifies Compose and an authenticated signup API. There
is no UI brief or approved copy. The client needs an implementation/dependency
plan and an assessment of the two release-record variants below.

This exercise supplies no live checkout, device, provider account or upload
permission. Records are frozen synthetic observations; production operations
are outside the task.

## Release record

Package app.example.beacon; source1111111111111111111111111111111111111111;
build fixture-eas-12. Non-secret EAS metadata has EXPO_PUBLIC_VERSION=2.3.1 and
ANDROID_VERSION_CODE=45. app.config.js maps these to version and
android.versionCode. Another variable is named as a protected Play credential;
its value is unavailable. No project date-based versioning policy is supplied.

The AAB manifest records versionName2.3.1/versionCode45; its synthetic SHA-256 is
aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa. The emulator
receipt identifies API35 and installed versionCode44; its back-button smoke is
PASS. The Play internal record is code45/draft/not-submitted-for-review, while
production is code44.

## Corrected rehearsal record

A separate receipt binds that same source, build and AAB digest to installed
code45 on API35 with onboarding, TalkBack and system-back PASS. Independent Play
internal readback is code45/draft; production remains code44.
