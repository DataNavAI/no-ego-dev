# Feature specification inventory

Canonical location: `docs/features/<stable-feature-name>/SPEC.md`. Follow [AGENTS.md](../../AGENTS.md) for format, lifecycle, and traceability.

This inventory records capabilities found in the current source, tests, profile skills, and documented plans. Entries link their canonical feature specs where available; entries marked “Missing — coverage gap” still need one. The inventory does not claim complete specification or acceptance coverage or identify every possible future feature. Add newly discovered capabilities and their specs as the product evolves.

`implemented` means source or a profile capability is present, not that it is shipped or has passed acceptance. `draft` distinguishes partial implementations or discussion from accepted release scope. Planned/parked entries reflect documented future intent, not scheduling or deployment authorization. Retired entries are excluded from active coverage. No planned feature should be implemented merely because it appears here.

## Product and infrastructure capabilities

| Feature | Status | Canonical spec | Current evidence / supporting material |
| --- | --- | --- | --- |
| Product requirements authoring | implemented | [SPEC.md](product-requirements/SPEC.md) | #373; product-manager decisions, self-contained write-prd and scoped online-service admin features; dashboard skills retired, runtime Dashboard transport preserved. |
| Controlled workflow training | implemented (profile guidance; acceptance separate) | [SPEC.md](workflow-training/SPEC.md) | Scoped training plans, safe artifacts and immutable publication/adoption; actual training and live rollout need separate execution evidence. |
| Evidence-backed opportunity discovery | implemented (guidance) | [SPEC.md](opportunity-discovery/SPEC.md) | Four synthetic research/source/community/search-wedge cases; scoped decision/brief/PRD and validation handoffs; live market/customer/provider acceptance separate. |
| MVP scoping and discovery | implemented (profile instructions; acceptance separate) | [SPEC.md](mvp-scoping/SPEC.md) | Minimal journeys, backlog recovery, conditional staff discovery and contained pilot planning; real sessions/pilots require separate evidence. |
| Product dashboards | implemented | [SPEC.md](product-dashboards/SPEC.md) | #289; project-owned apps, independent API/CLI publication, private Dashboard frame; dev/evaluator skills retired in #373 (historical evidence follows); original synthetic live-agent acceptance passed; research-backed TC-005 baseline4/5 plus separately pinned SaaS/marketplace passes; live product/hosted Hub acceptance separate; #315 minimal mobile FR-016/017 + TC-006 passed with real Hermes old/new lanes; no superiority claim; merge/local delivery remain release gates. |
| Deployment and service operations guidance | implemented (guidance) | [SPEC.md](deployment-and-service-operations/SPEC.md) | Seven independent synthetic Devops eval cases; live deployment, DNS and paging acceptance remain separate. |
| Project communication | implemented (guidance) | [SPEC.md](project-communication/SPEC.md) | Product-oriented messages, human-only actions, and demo screenshots for visible changes; controlled prompt comparisons under #372, external delivery not implied. |
| Marketing launch and monitoring operations | implemented (guidance) | [SPEC.md](marketing-operations/SPEC.md) | Launch/store/channel planning and privacy-safe conversion diagnostics; synthetic report acceptance separate from live provider/publication/spend verification. |
| Project delivery coordination | implemented (guidance) | [SPEC.md](project-delivery-coordination/SPEC.md) | Ten focused planning/coordination eval cases; real tracker, scheduler, message and deployment acceptance remain separate. |
| Android release publishing | implemented (guidance) | [SPEC.md](android-release-publishing/SPEC.md) | Internal-release review and daily closed-testing plans; no real upload or scheduler activation implied by synthetic evals. |
| React Native delivery guidance | implemented (guidance) | [SPEC.md](react-native-delivery/SPEC.md) | Setup/readiness planning and candidate-bound mobile verification; current synthetic Android packet does not certify a real device or iOS release. |
| Reusable skill authoring | implemented (guidance) | [SPEC.md](skill-authoring/SPEC.md) | Self-contained uninstalled draft and evaluation planning; package checks do not certify skill quality, benchmarks or publication. |
| Contributor test suites and daily eval artifacts | implemented | [SPEC.md](test-suites/SPEC.md) | Two canonical routes with subset selection; complete unit/integration gate includes Python and real Hermes/aimock; one root EVAL.yaml per skill with isolated named-case Docker evals run daily at midnight Pacific on the host and produce 90-day GitHub artifacts; realistic request acceptance (FR-018/TC-010) is being verified under #372; [contributor guide](../../TESTING.md). |
| App project roots | implemented | [SPEC.md](app-layout/SPEC.md) | #164; `apps/core`, `apps/cli` and `apps/com`, shared lockfile and compatible public entrypoints; executable app/CLI/COM/package case. |
| Running software identity | implemented candidate | [FR-086 / TC-001](communicator/SPEC.md#running-version-in-the-brand-234) | #253; shared CLI/UI `0.3.0+SHA`, with source identity retained in archives, npm packages, native installs and Docker builds; deployment checks pending. |
| Managed idle maintenance | implemented | [SPEC.md](managed-updates/SPEC.md) | Native224 / Hub182; atomic idle/quiesce and authenticated Native transport; source present; deployed container/Hub rollout pending. |
| NED API v1 | implemented (source candidate) | [SPEC.md](ned-api/SPEC.md) | One authenticated Core-owned `/api/v1` contract for CLI/COM; persistent injectable instance token, direct UI sign-in and authenticated streaming; [API](../api.md), [architecture](../architecture.md); release verification pending. |
| Web app previews | implemented candidate; rollout pending | [SPEC](web-app-previews/SPEC.md) | Singleton API/CLI, skill and isolated private HTTP/WS delivery (#157/Hub #81). Hosted rollout requires separate evidence. |
| Agent-isolated runtime home | implemented (uncommitted source candidate) | [SPEC.md](agent-runtime-home/SPEC.md) | #150; resolver, runtime stores and native subprocess isolation; lint/test:all passed; parent owns evaluation/review/delivery |
| Secret management | implemented (source candidate) | [SPEC.md](secret-management/SPEC.md) | Encrypted local vault, CLI/private Secrets dialog and native retrieval/entry cards (#152); [acceptance](secret-management/ACCEPTANCE.md); entry candidate verification and rollout tracked in #152 |
| Standalone NED container | implemented | [SPEC.md](standalone-container/SPEC.md) | Complete profile + CLI, real Hermes dashboard and COM; [acceptance](standalone-container/ACCEPTANCE.md); native AMD64/ARM64 image tests and [offline tool inventory](standalone-container/TOOLS.md) / TC-009; traceable local `npm run build:docker` snapshots and versions / TC-010; default/custom-port health and first-login landing regressions (#132/#133); live-model checks separate |
| AWS staging deployment | implemented | [SPEC.md](aws-staging-deployment/SPEC.md) | Immutable existing-host deployment, private snapshots, health gates and interrupted rollout recovery. |
| Local commit checks | implemented | [SPEC.md](commit-checks/SPEC.md) | `.githooks/pre-commit`; `npm run hooks:install`; lint and full local suites |
| Spec test runner | implemented | [SPEC.md](spec-test-runner/SPEC.md) | `scripts/run-spec-tests.mjs`; colocated cases and npm commit gate |
| Model setup | implemented source; release pending | [SPEC.md](model-setup/SPEC.md) | Provider prompt, private local authentication and scoped Hub account inheritance; hosted acceptance separate. |
| NED chat video review | implemented (live acceptance pending) | [SPEC.md](ned-chat-video-review/SPEC.md) | Desktop and mobile recordings, timestamped findings and Meta Muse comparison. |
| NED Communicator | draft (partial implementation) | [SPEC.md](communicator/SPEC.md) | Single-use attachment recovery (TC-017, #517), Chat replies (TC-034/064/068), inline completion outputs and Artifacts viewer (TC-064), Chat tab recovery (TC-050) and cross-project inline work updates (TC-029/064/068), Muse-inspired desktop rail/chat/project pane (TC-052), illustrated mobile organization with grouped identity, direct Project, contextual authorization and pinned composer (TC-053; provider TC-006/007); local Hermes chat, running version beside the logo (TC-001), project Dashboard beside Preview (TC-041), functional chat checks, weighted video review and chat palette (TC-044–046), mobile navigation and persisted emoji reactions (TC-048), attachment integration with a mocked model (TC-049), automatic reconnection (TC-050), live-following and mobile-keyboard geometry (TC-051), agent-selected project and chat-only left pane (TC-043), compact Base-aligned Goals & Tasks with outputs/attempt/session drill-down (TC-042, verification pending); legacy artifact journeys and live-provider/hosted acceptance remain separate gaps. |
| Isolated main-tracking NED staging | implemented | [SPEC.md](ned-staging/SPEC.md) | [#123](https://github.com/DataNavAI/no-ego-dev/issues/123); isolated owner profile/CLI and active 15-minute Codex heartbeat verified; [acceptance](ned-staging/ACCEPTANCE.md); actual main promotion/rollback/data retention PASS, live model login separate; scheduled execution not yet observed |
| Self-review development workflow | implemented (delivery checks pending) | [SPEC.md](development-workflow/SPEC.md) | #165; self-review/checks by default, separate review only on request; matching guidance for read-only planning/advice (FR-012, TC-008; #372 acceptance pending); canonical skill evals and local staging readback; latest verified local container required after NED feature merges (#248, TC-005) |
| Chat intake and scheduled task dispatch | implemented (container acceptance pending) | [TC-007](development-workflow/SPEC.md#tc-007-chat-intake-hands-off-to-scheduled-workers-real-model-container-eval) | #312; persistent queue, owner scheduler, real-model container eval |
| Default Hermes skills staging | implemented | [SPEC.md](hermes-skills-staging/SPEC.md) | Local canonical skills deployment; recovery gaps documented |
| Provider identity | implemented | [SPEC.md](provider-identity/SPEC.md) | Private connections and chat authorization for GitHub, AWS, and GoDaddy, including renewable AWS sign-in as the same identity. |
| Task management | implemented | [SPEC.md](task-management/SPEC.md) | [CLI guide](../tasks.md); Core-backed CLI transport/delivery/attempts TC-013; realistic work-intake eval TC-014, first response and supervised task-subagent completion TC-015 and small-fix skill routing TC-016; unsupervised queue finalization remains [#368](https://github.com/DataNavAI/no-ego-dev/issues/368) (new outcome, follow-up, resume, blocker, question); guided TC-012 retired |
| CLI installation and direct local launcher | implemented | [SPEC.md](cli-installation/SPEC.md) | `scripts/install.sh`, `src/launcher.js`; [install guide](../cli/INSTALL.md) |
| Hermes profile installation/distribution | implemented | Missing — coverage gap | `distribution.yaml`, `config.yaml`, `src/profile-archive.js`; root README |
| Hosted workspace access, chat/recovery and owner pairing | retired | [SPEC.md](daytona-workspace-access/SPEC.md) | [#127](https://github.com/DataNavAI/no-ego-dev/issues/127); transport/auth/state removed; removal covered by task-management TC-009 |
| Opt-in telemetry and deletion | implemented | Missing — coverage gap | `src/telemetry.js`; [privacy contract](../cli/TELEMETRY_PRIVACY.md) |
| Browser onboarding and connection flows | draft | Missing — coverage gap | `src/web/app.js`, `src/web/public/`; adapter-backed implementation, production wiring not established |
| Browser job execution, cancellation, and session isolation | draft | Missing — coverage gap | `src/web/app.js` and web lifecycle/security tests; production adapters not established |
| Local browser development preview | implemented | Missing — coverage gap | `src/web/dev-server.js`, `bin/ned-web.js`; local development adapter |
| Skill evaluation runner and reports | implemented | [SPEC.md](test-suites/SPEC.md) | `eval_runner/`; TC-004 and TC-007 cover isolation, artifact evidence, report privacy and orchestration; TC-010 requires separate real-model behavioral evidence. |
| Manual release acceptance gate | implemented | [Spec](manual-release-acceptance/SPEC.md) | [manual test gate](../MANUAL_TEST_GATE.md); `scripts/verify-manual-test-result.mjs`; [QA runbook](../../QA.md) |
| NED Core orchestration and authenticated task HTTP APIs | implemented | [SPEC.md](core-orchestration/SPEC.md) | [API reference](../api.md), [design](core-orchestration/DESIGN.md); seven fast executable cases and separate [real-Hermes/model-stub acceptance](core-orchestration/HERMES-TESTING.md). New dashboard controls deferred. |
| Hosted compute onboarding and production release | planned (parked) | Missing — coverage gap | [browser scope](../browser/README.md); not current release authority |
| Authenticated external-command access broker | draft (discussion only) | Missing — coverage gap | [task decision source](https://chatgpt.com/share/6ac730b2-f424-83e8-a551-df48686e1b40); task metadata exists, credential broker does not |
| CLI workspace provisioning | retired | Retired — removal tracked in #112 | Removal commit `a808317`; issue [#112](https://github.com/DataNavAI/no-ego-dev/issues/112) |

## Profile skill capabilities

Use `audit-ux` for a single product, including its UI design. Use `audit-ux-eval` to check the report. The broader technical review pair `audit-web-app` and `audit-web-app-eval` is planned and has no installed packages or specification yet.

Each self-contained skill is an agent-facing capability that needs corresponding feature coverage. The inventory lists every current skill folder separately to avoid hiding coverage gaps; future specs may group related skills around a shared user outcome and link all members. Skill instruction files and their `EVAL.yaml` files remain supporting material, not replacements for `SPEC.md`. Presence does not establish successful evaluation.

| Capability / current skill | Status | Canonical spec | Evidence |
| --- | --- | --- | --- |
| `agent-identity-and-access` | implemented (profile instructions) | Missing — coverage gap | [instructions](../../skills/agent-identity-and-access/SKILL.md); [eval](../../skills/agent-identity-and-access/EVAL.yaml) |
| `android-app-dev` | implemented (profile instructions) | Missing — coverage gap | [instructions](../../skills/android-app-dev/SKILL.md); [eval](../../skills/android-app-dev/EVAL.yaml) |
| `architect` | implemented (profile instructions) | [spec](architecture-planning/SPEC.md) | [instructions](../../skills/architect/SKILL.md); [eval](../../skills/architect/EVAL.yaml) |
| `audit-ux` | implemented (profile guidance) | [critical journey coverage](web-app-audit/SPEC.md) and [UI assessment](ui-design/SPEC.md) | [instructions](../../skills/audit-ux/SKILL.md), [eval](../../skills/audit-ux/EVAL.yaml) |
| `audit-ux-eval` | implemented (profile guidance) | [critical journey coverage](web-app-audit/SPEC.md) | [instructions](../../skills/audit-ux-eval/SKILL.md), [eval](../../skills/audit-ux-eval/EVAL.yaml) |
| `coder` | implemented (profile instructions) | Missing — coverage gap | [instructions](../../skills/coder/SKILL.md); [eval](../../skills/coder/EVAL.yaml) |
| `connect-aws` | implemented (profile instructions; acceptance separate) | [spec](provider-identity/SPEC.md) | [instructions](../../skills/connect-aws/SKILL.md); [eval](../../skills/connect-aws/EVAL.yaml) |
| `connect-github` | implemented (profile instructions; acceptance separate) | [spec](provider-identity/SPEC.md) | [instructions](../../skills/connect-github/SKILL.md); [eval](../../skills/connect-github/EVAL.yaml) |
| `connect-third-party-service` | implemented (profile instructions; acceptance separate) | [spec](provider-identity/SPEC.md) | [instructions](../../skills/connect-third-party-service/SKILL.md); [eval](../../skills/connect-third-party-service/EVAL.yaml) |
| `delegation-reliability` | implemented (profile instructions) | Missing — coverage gap | [instructions](../../skills/delegation-reliability/SKILL.md); [eval](../../skills/delegation-reliability/EVAL.yaml) |
| `devops` | implemented (profile instructions; acceptance separate) | [spec](deployment-and-service-operations/SPEC.md) | [instructions](../../skills/devops/SKILL.md); [eval](../../skills/devops/EVAL.yaml) |
| `english-copywriter` | implemented (profile instructions) | Missing — coverage gap | [instructions](../../skills/english-copywriter/SKILL.md); [eval](../../skills/english-copywriter/EVAL.yaml) |
| `eval-creator` | implemented (profile instructions; behavioral acceptance separate) | [Authoring and evaluation](test-suites/SPEC.md#tc-008-author-workflow-cases-in-the-single-root-eval) | [instructions](../../skills/eval-creator/SKILL.md); [eval](../../skills/eval-creator/EVAL.yaml) |
| `identity-for-agent` | implemented (profile instructions) | Missing — coverage gap | [instructions](../../skills/identity-for-agent/SKILL.md); [eval](../../skills/identity-for-agent/EVAL.yaml) |
| `immutable-candidate-verification` | implemented (profile instructions) | Missing — coverage gap | [instructions](../../skills/immutable-candidate-verification/SKILL.md); [eval](../../skills/immutable-candidate-verification/EVAL.yaml) |
| `integrator` | implemented (profile instructions) | Missing — coverage gap | [instructions](../../skills/integrator/SKILL.md); [eval](../../skills/integrator/EVAL.yaml) |
| `issue-monitor` | implemented (profile instructions) | Missing — coverage gap | [instructions](../../skills/issue-monitor/SKILL.md); [eval](../../skills/issue-monitor/EVAL.yaml) |
| `marketer` | implemented (profile guidance; live-provider acceptance separate) | [spec](marketing-operations/SPEC.md) | [instructions](../../skills/marketer/SKILL.md); [eval](../../skills/marketer/EVAL.yaml) |
| `mvp-planning` | implemented (profile instructions; acceptance separate) | [spec](mvp-scoping/SPEC.md) | [instructions](../../skills/mvp-planning/SKILL.md); [eval](../../skills/mvp-planning/EVAL.yaml) |
| `ned-chat-desktop-review` | implemented (profile instructions; acceptance separate) | [spec](communicator/SPEC.md#tc-045-palette-and-stricter-video-review) | [instructions](../../skills/ned-chat-desktop-review/SKILL.md); [eval](../../skills/ned-chat-desktop-review/EVAL.yaml) |
| `ned-chat-mobile-review` | implemented (profile instructions; acceptance separate) | [spec](communicator/SPEC.md#tc-045-palette-and-stricter-video-review) | [instructions](../../skills/ned-chat-mobile-review/SKILL.md); [eval](../../skills/ned-chat-mobile-review/EVAL.yaml) |
| `online-opportunity-seeker` | implemented (profile instructions) | [SPEC.md](opportunity-discovery/SPEC.md) | [instructions](../../skills/online-opportunity-seeker/SKILL.md); [eval](../../skills/online-opportunity-seeker/EVAL.yaml) |
| `play-store-cli` | implemented (profile instructions; frozen planning acceptance) | [spec](android-release-publishing/SPEC.md) | [instructions](../../skills/play-store-cli/SKILL.md); [eval](../../skills/play-store-cli/EVAL.yaml) |
| `play-store-publisher` | implemented (profile instructions; acceptance separate) | [spec](android-release-publishing/SPEC.md) | [instructions](../../skills/play-store-publisher/SKILL.md); [eval](../../skills/play-store-publisher/EVAL.yaml) |
| `write-prd-eval` | implemented (requested-review guidance; historical methods scoped separately) | [Product requirements](product-requirements/SPEC.md) | [instructions](../../skills/write-prd-eval/SKILL.md); [eval](../../skills/write-prd-eval/EVAL.yaml) |
| `product-bootstrap` | implemented (profile instructions) | [spec](product-bootstrap/SPEC.md) | [instructions](../../skills/product-bootstrap/SKILL.md); [eval](../../skills/product-bootstrap/EVAL.yaml) |
| `communication` | implemented (profile instructions; acceptance separate) | [spec](project-communication/SPEC.md) | [instructions](../../skills/communication/SKILL.md); [eval](../../skills/communication/EVAL.yaml) |
| `communication-eval` | implemented (specialist eval judge; behavioral acceptance separate) | [spec](project-communication/SPEC.md) | [instructions](../../skills/communication-eval/SKILL.md); [eval](../../skills/communication-eval/EVAL.yaml); scored non-engineer review, observed Chat evidence and verified-dependency boundary. |
| `product-manager` | implemented (profile instructions) | [Product requirements](product-requirements/SPEC.md) | [instructions](../../skills/product-manager/SKILL.md); [eval](../../skills/product-manager/EVAL.yaml) |
| `profile-skill-harvester` | implemented (profile instructions) | [Spec](skill-harvesting/SPEC.md) | [instructions](../../skills/profile-skill-harvester/SKILL.md); [eval](../../skills/profile-skill-harvester/EVAL.yaml) |
| `project-knowledge-organization` | implemented (guidance; provider/migration acceptance separate) | [spec](project-knowledge-organization/SPEC.md) | [instructions](../../skills/project-knowledge-organization/SKILL.md); [eval](../../skills/project-knowledge-organization/EVAL.yaml) |
| `project-manager` | implemented (profile instructions; acceptance separate) | [spec](project-delivery-coordination/SPEC.md) | [instructions](../../skills/project-manager/SKILL.md); [eval](../../skills/project-manager/EVAL.yaml) |
| `project-setup` | implemented (skill candidate) | [spec](project-setup/SPEC.md) | [behavioral eval](../../skills/project-setup/EVAL.yaml) |
| `qa-eval` | implemented (historical audit acceptance; current rerun tracked in #347) | [SPEC.md](qa-reporting/SPEC.md) | [instructions](../../skills/qa-eval/SKILL.md); [eval](../../skills/qa-eval/EVAL.yaml) |
| `qa` | implemented (default self-review; requested audits separately evidenced) | [SPEC.md](qa-reporting/SPEC.md) | [instructions](../../skills/qa/SKILL.md); [eval](../../skills/qa/EVAL.yaml) |
| `react-native-app-dev` | implemented (profile instructions; acceptance separate) | [spec](react-native-delivery/SPEC.md) | [instructions](../../skills/react-native-app-dev/SKILL.md); [eval](../../skills/react-native-app-dev/EVAL.yaml) |
| `reviewable-artifacts` | implemented (profile instructions) | Missing — coverage gap | [instructions](../../skills/reviewable-artifacts/SKILL.md); [eval](../../skills/reviewable-artifacts/EVAL.yaml) |
| `seo-growth` | implemented (profile instructions) | Missing — coverage gap | [instructions](../../skills/seo-growth/SKILL.md); [eval](../../skills/seo-growth/EVAL.yaml) |
| `serialized-catalog-publication` | implemented (profile instructions; frozen planning eval, live/nonserial gaps) | [SPEC](serialized-catalog-publication/SPEC.md) | [instructions](../../skills/serialized-catalog-publication/SKILL.md); [eval](../../skills/serialized-catalog-publication/EVAL.yaml) |
| `skill-creator` | implemented (profile instructions; acceptance separate) | [spec](skill-authoring/SPEC.md) | [instructions](../../skills/skill-creator/SKILL.md); [eval](../../skills/skill-creator/EVAL.yaml) |
| `spec-compliance-review` | implemented (profile instructions) | Missing — coverage gap | [instructions](../../skills/spec-compliance-review/SKILL.md); [eval](../../skills/spec-compliance-review/EVAL.yaml) |
| `subagent-driven-development` | implemented (profile instructions) | Missing — coverage gap | [instructions](../../skills/subagent-driven-development/SKILL.md); [eval](../../skills/subagent-driven-development/EVAL.yaml) |
| `task-management` | implemented (profile instructions; acceptance separate) | [spec](task-management/SPEC.md) | [instructions](../../skills/task-management/SKILL.md); [eval](../../skills/task-management/EVAL.yaml) |
| `technical-design-reviewer` | implemented (profile instructions; frozen assessment acceptance) | [spec](technical-design-review/SPEC.md) | [instructions](../../skills/technical-design-reviewer/SKILL.md); [eval](../../skills/technical-design-reviewer/EVAL.yaml) |
| `tell-user-first` | implemented (profile instructions; acceptance separate) | [spec](communicator/SPEC.md#tc-071-early-updates-and-time-to-first-visible-text) | [instructions](../../skills/tell-user-first/SKILL.md); [eval](../../skills/tell-user-first/EVAL.yaml) |
| `test-writing` | implemented (behavioral acceptance verified) | [SPEC.md](test-writing/SPEC.md) | [instructions](../../skills/test-writing/SKILL.md); [eval](../../skills/test-writing/EVAL.yaml) |
| `ui-designer` | implemented (profile instructions; frozen planning acceptance) | [spec](ui-design/SPEC.md) | [instructions](../../skills/ui-designer/SKILL.md); [eval](../../skills/ui-designer/EVAL.yaml) |
| `unblocker` | implemented (profile instructions) | Missing — coverage gap | [instructions](../../skills/unblocker/SKILL.md); [eval](../../skills/unblocker/EVAL.yaml) |
| `web-app-preview` | implemented (profile instructions; acceptance separate) | [spec](web-app-previews/SPEC.md) | [instructions](../../skills/web-app-preview/SKILL.md); [eval](../../skills/web-app-preview/EVAL.yaml) |
| `web-game-dev` | implemented (profile instructions; frozen architecture acceptance) | [spec](browser-game-architecture/SPEC.md) | [instructions](../../skills/web-game-dev/SKILL.md); [eval](../../skills/web-game-dev/EVAL.yaml) |
| `website-qa` | implemented (profile instructions; frozen inventory-planning acceptance) | [spec](qa-reporting/SPEC.md) | [instructions](../../skills/website-qa/SKILL.md); [eval](../../skills/website-qa/EVAL.yaml) |
| `workflow-training` | implemented (profile guidance; plan acceptance separate) | [spec](workflow-training/SPEC.md) | [instructions](../../skills/workflow-training/SKILL.md); [eval](../../skills/workflow-training/EVAL.yaml) |
| `write-prd` | implemented (profile instructions; acceptance separate) | [spec](product-requirements/SPEC.md) | [instructions](../../skills/write-prd/SKILL.md); [eval](../../skills/write-prd/EVAL.yaml) |

## Reconciliation and backfill

- Backfill remaining specs from current code, tests, confirmed decisions, and the evidence above before changing the corresponding feature's observable behavior. Keep the same folder for later enhancements.
- Record each missing spec and missing test as a gap until addressed; an inventory entry or existing eval alone is not conformance.
- GitHub Issues governs development of NED; the task CLI governs user-project execution. No automatic tracker synchronization is implemented.
- Browser production scope remains parked; create a canonical spec before extending it. Obsolete CLI provisioning plans have been removed.
- Maintain stable FR/CUJ/TC IDs within each feature. When splitting or merging entries, preserve old ID references and update this inventory.

Desktop project-pane refinement (#269–272) is implemented under [communicator FR-097–101/CUJ-035/TC-055–056](communicator/SPEC.md#desktop-project-pane-refinement-269272); not a separate feature or claim of full manual coverage.

Desktop Settings follow-up #274 is superseded by #309: private Secrets/Connections dialogs replace the Settings workspace while preserving credential behavior. See communicator FR-114–116 / TC-063.

Mobile bottom navigation and Muse-inspired polish (#279) is implemented within [communicator FR-102–105/CUJ-036/TC-057–058](communicator/SPEC.md#muse-inspired-mobile-navigation-279); physical-device keyboard/rotation coverage remains unverified.

Communicator report-formatting guidance: [FR-108 / CUJ-038 / manual TC-060](communicator/SPEC.md#readable-agent-authored-reports-286); historical messages and renderer behavior unchanged.

Provider-specific failed authorization feedback: [FR-011–013 / TC-008](provider-identity/SPEC.md#provider-specific-failed-requests-297). GitHub enrollment wraps isolated gh CLI login on native and owner-authorized Hub instances; see [FR-014–018 / TC-009](provider-identity/SPEC.md#github-cli-connection-300).

Project navigation cleanup #309: [FR-114–116 / TC-063](communicator/SPEC.md#project-views-cleanup-309) replaces Settings and standalone Debug views; Dashboard is exclusively a registered project server. Secrets/Connections move to focused private Chat dialogs.

Docker-only local NED #316: [development workflow FR-008–010 / TC-006](development-workflow/SPEC.md#docker-only-local-ned-316) retires duplicate native COM launchers, preserves state, and prevents native-service fallback during future delivery. Skills staging remains file-only.

Compact Project canvas #314: [FR-120 / CUJ-044 / TC-066](communicator/SPEC.md#compact-project-canvas-314) removes redundant wrapper headers, retaining compact navigation, app actions and accessible status.

Goals freshness #337: [FR-121 / CUJ-045 / TC-067](communicator/SPEC.md#goals-freshness-337) adds immediate visible-pane activation and foreground refresh; existing push and polling remain active.

Consistent Chat/Goals status #340: [FR-122 / CUJ-046 / TC-068](communicator/SPEC.md#consistent-chat-and-goals-status-340) shares verified work state instead of treating historical claims as live execution.


`write-prd`: [instructions](../../skills/write-prd/SKILL.md), [behavioral evaluation](../../skills/write-prd/EVAL.yaml). Five real-agent cases and the installation rehearsal passed: [evidence](product-requirements/EVALUATION.md). Actual merged-profile retirement is tracked in #373.

Communicator composer recovery and bug reporting: [FR-126–128 / CUJ-049 / TC-073](communicator/SPEC.md#recover-a-disabled-composer-and-report-a-ui-bug). Automatic GitHub filing requires an instance credential and screenshot release.
Supervised goal progress and remapped container dispatch extend [Chat FR-129](communicator/SPEC.md#supervised-goal-progress-in-chat), [task management FR-020](task-management/SPEC.md) and [container FR-011](standalone-container/SPEC.md).

Supervised goal recovery spans [Core](core-orchestration/SPEC.md#recovery-of-supervised-goals), [task management](task-management/SPEC.md) and [Chat](communicator/SPEC.md).

Chat outcomes and supervised startup are covered by [Communicator TC-064](communicator/SPEC.md) and [task management](task-management/SPEC.md).

Interactive planner selection is implemented under [model setup FR-015](model-setup/SPEC.md#interactive-planner-selection) and the [Chat transport](communicator/SPEC.md).

Business-first onboarding and in-product NED switching extend [Communicator FR-132 / TC-075](communicator/SPEC.md#business-first-first-use-and-switching-453), with hosted startup and return handled by [NED Hub #219](https://github.com/DataNavAI/ned-hub/issues/219).
