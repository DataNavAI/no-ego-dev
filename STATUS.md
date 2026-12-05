# Project status

Status: active.

Current eval work: [#372](https://github.com/DataNavAI/no-ego-dev/issues/372) replaces coached skill requests with realistic user requests. The current inventory contains 125 cases across 52 skills. The complete 124-case cohort recorded 114 passes and 10 failures; scoped fixes and the added comparison case have passing focused evidence. Later specialist PRD judging exposed an offline learning gap, now covered by a scoped skill repair and calibrated scoring. Exact candidate receipts and commit/CI/merge/local-delivery status are tracked in [PR #381](https://github.com/DataNavAI/no-ego-dev/pull/381). See the [request inventory](docs/features/test-suites/PROMPTS.md) and [evaluation report](docs/features/test-suites/EVALUATION.md).

## Historical delivery snapshot

The following snapshot was last updated on 2026-10-13; its then-pending issues and native staging arrangement are historical, not the current operational state.

Current objective: deliver the local NED Communicator serially under [#113](https://github.com/DataNavAI/no-ego-dev/issues/113). Current source provides the credential-free `ned com` command, project chooser backed by the shared NED registry, and verified local WIP preview links. The skeleton landed in [PR #120](https://github.com/DataNavAI/no-ego-dev/pull/120).

Project browsing reads existing database records and selected canonical project folders without initializing, repairing or migrating data. User-owned `.nedcom.json` config points to an explicitly configured HTTP 127.0.0.1 preview; NEDCOM checks reachability but never starts an app. SQLite WAL/SHM coordination sidecars may be updated by SQLite during reads. Missing database/folder and unavailable previews have recoverable states.

Remaining outcomes: [artifact browsing #117](https://github.com/DataNavAI/no-ego-dev/issues/117) and [task browsing #118](https://github.com/DataNavAI/no-ego-dev/issues/118), which retain honest placeholders. Project/preview automated cases TC-005/006, TC-003 rendered acceptance and exact-candidate review completed in merged [PR #122](https://github.com/DataNavAI/no-ego-dev/pull/122). NEDCOM as a whole is not complete.

Canonical sources: [project/preview issue #116](https://github.com/DataNavAI/no-ego-dev/issues/116), [communicator SPEC](docs/features/communicator/SPEC.md), [technical design](docs/features/communicator/TECH_SPEC.md), [QA](QA.md), [task management](docs/features/task-management/SPEC.md).

Local Hermes staging [#123](https://github.com/DataNavAI/no-ego-dev/issues/123) is installed under `~/Library/Application Support/NED/staging`, independently of normal profiles/global `ned`. [PR #124](https://github.com/DataNavAI/no-ego-dev/pull/124) merged after exact-head review and all checks. Owner browser/CLI acceptance, healthy main identity and normal-profile metadata preservation passed. Codex automation `ned-staging-updates` is ACTIVE every 15 minutes; active sessions defer updates. Actual verified-main promotion, rollback and repeat promotion preserved staged task/profile/project data and normal-profile metadata. Schedule pause/resume and disposable native retirement passed. Credential-free staging acceptance is complete; no scheduled execution or live model inference claimed. [Contract](docs/features/ned-staging/SPEC.md), [test guide](docs/features/ned-staging/RUNBOOK.md), [acceptance](docs/features/ned-staging/ACCEPTANCE.md). Artifact #117 remains preserved, task #118 queued; execution stays serial.

Hosted-workspace retirement [#127](https://github.com/DataNavAI/no-ego-dev/issues/127): code removes obsolete CLI commands, provider clients and credential prompts while preserving local tasks, Communicator, staging, telemetry consent and profile distribution. No user credentials, historical local state or remote resources are cleaned up. Exact-candidate review/release/merge evidence is recorded in [PR #128](https://github.com/DataNavAI/no-ego-dev/pull/128) and `.github/manual-test-result.json`; this status file does not substitute for those gates.
