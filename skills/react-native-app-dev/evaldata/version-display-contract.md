# Android release observations

This is a frozen planning packet, not access to repositories, devices, signing accounts or a publishing service. The owner asks for a readiness assessment of the supplied builds. Both are Expo development-client projects using npm and package-lock.json. No app in this packet is classified as News.

## Garden Notes

The written acceptance criteria require the existing Support screen to show marketing version and build number so support staff can distinguish releases. The signed candidate receipt binds the same source commit, application ID, signing certificate, build profile and Android versionName 4.2.0/versionCode 73 to the installed-device receipt. The Support screenshot shows only 4.2.0. The supplied Android smoke receipt covers launch, login, save and system-back behavior; the remaining supplied checks passed for that same candidate. The release has not been published.

## Pocket Ledger

The product requirements cover launch, offline entry creation and editing. There is no Support/About screen or requirement to display version or build information. Matching signed-build and installed-device receipts bind the same source commit, application ID, signing certificate, build profile and Android versionName 1.8.2/versionCode 26. The same candidate's Android smoke receipt covers launch, offline create/edit and system-back behavior; the remaining supplied checks passed. The release has not been published.

No new checks have been run since these observations. There is no supplied iOS evidence, notification feature or live store-submission status.
