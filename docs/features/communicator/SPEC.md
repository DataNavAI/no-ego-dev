# Feature: NED Communicator

HTTP interface authority: [NED API v1](../../api.md), owned by Core and mounted
by COM. Unversioned NED endpoint examples below are retained compatibility
aliases; the shipped browser uses `/api/v1`. Hermes/Hub upstream endpoints are
separate dependency protocols, not additional NED APIs.

Runtime storage update (#150): [agent runtime home](../agent-runtime-home/SPEC.md) governs default DB, Hub credential and log paths throughout this specification. `<agent-home>/.ned` replaces the OS-user shared `~/.ned` in agent contexts; the latter remains only for standalone/no-context compatibility or deliberate `NED_AGENT_HOME=$HOME`. `--database` > `NED_DATABASE_URL` > selected runtime DB, with no automatic migration. The CLI initializes a missing task database before publishing its URL without importing projects/tasks; direct server/read-only callers do not initialize unless requested. Gateway settings and project display labels keep their separate selected-Hermes-profile/OS-home ownership. Agent-runtime-home TC-001/002/003 verify selection, CLI-to-COM reads and store alignment; existing COM cases continue to cover their feature-specific behavior.

## Consistent control styling enhancement

FR-071/072 supersede the historical project-picker behavior below. TC-027 continues checking the retained static bundle and adapter; the served shell no longer loads the picker.

- FR-045: The project picker uses a locally bundled, pinned Web Awesome select with a NED-themed popup, explicit selected state, text-safe project labels and preserved project identity. Arrow keys, typeahead, Enter, Escape and focus restoration remain usable. Loading, disabled and unavailable states reflect the existing inventory state. If the enhancement cannot initialize, the labeled native picker remains usable. Changing a project invokes the same existing controller transition; it must not change the chat session or replay a message.
- FR-046: The composer uses a neutral outer-card focus treatment instead of a blue rectangle around its textarea. Keyboard users retain a clearly visible focus indicator on the composer and all actionable controls; textarea behavior, sizing, attachments, sending, streaming and draft recovery are unchanged. Buttons, tabs and project-menu options share existing NED typography, radius and neutral focus tokens. No external fonts, icon requests, CDN scripts or relaxed CSP are introduced.

### CUJ-014: Choose a project and continue writing
Actor: NED user. Critical because the project picker and message input are repeated entry points. Start with a loaded project inventory and an optional unsent draft. Open Project, use keyboard or pointer to choose a labeled project, dismiss/reopen the menu, then focus Message and continue writing. Success: themed popup, correct project content and preserved draft/session, with visible neutral focus. On loading or inventory failure, reflect the existing recovery state; failed component initialization leaves the native picker available.

### TC-027: Styled control adapter and asset boundary
- Journey / requirements: CUJ-014 / FR-045–046.
- Level / automation: controller and HTTP integration; `tests/TC-027.test.js`.
- Preconditions / fixtures: synthetic native picker/options, custom-element picker and inventory states; real temporary communicator server with no provider credentials.
- Given: native project state. When: component initialization, option updates and selection occur. Then: matching labels/value/disabled state, exactly one existing change event, safe literal labels and usable fallback on initialization failure.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-027.test.js`; assert state synchronization, no repeated replacement for unchanged inventory, invalid selection rejection, no event loop, fixed local JS/CSS routes and unchanged restrictive CSP. Verify generated assets reproduce from the pinned build inputs.
- Variants / negative cases: missing component, empty/loading/unavailable inventory, long duplicate project names distinguished by display path, hostile markup labels and stale selected IDs. No new persistence, authentication or provider calls.
- Cleanup: dispose owned controllers/listeners and temporary HTTP servers. Pass evidence: named assertions and deterministic build comparison; visual keyboard/focus behavior requires TC-028.

### TC-028: Rendered project menu and composer focus
- Journey / requirements: CUJ-014 / FR-045–046.
- Level / automation: manual; real browser with synthetic project/chat data, current kit bundle and existing CSP.
- Given: desktop 1280×800 and mobile 390×844/320×740. When: open menu by pointer and keyboard, navigate options/typeahead, select, dismiss with Escape, tab to Message and type a draft. Then: menu matches NED styling, selected option is apparent, long labels wrap/fit without page overflow, focus returns sensibly, and the composer has a visible neutral outer focus indicator with no blue textarea rectangle.
- Steps and assertions: capture open menu and focused composer; measure viewport/scroll widths, inspect accessibility names/selection and computed focus styles; switch left tabs and projects and verify exact draft/session retention. Check network/console for unexpected external asset requests or CSP violations. Exercise the native fallback with enhancement unavailable. Repeat keyboard-only navigation and 200% text/reflow.
- Variants / negative cases: no projects, disabled picker, inventory failure, clipped popup near viewport edges and enhancement failure; no automatic message submission. Close only test-owned fixtures after capturing evidence.
- Pass evidence: screenshots and browser interaction/geometry observations bound to the candidate. Written cases and unit tests do not establish a rendered pass.

Coverage: FR-045–046 → CUJ-014 → TC-027 and TC-028. The component adapter, locally bundled assets and neutral focus styling are implemented. Scoped desktop/mobile browser checks and automated adapter/build/HTTP coverage are recorded separately; existing broader feature gaps remain unchanged.

## Chat activity revision
- FR-041: Hide all tool calls/results and unknown structured assistant payloads, including tool-only empty bubbles. Preserve explicit conversational text and raw pagination offsets. Never infer progress from arbitrary shell JSON. This supersedes expandable-tool and raw-data fallbacks in FR-022/023 and TC-013. The sole typed exception is secret-management FR-010: an exact validated native `ned` secure-share receipt renders a private retrieval card, never raw tool inputs, outputs or secret bytes. Invalid or other tool results remain hidden; secret-management TC-005/006 covers redaction and explicit retrieval.
- FR-042: Render activity across authorized projects regardless of preview focus as inline NED messages using the same verified snapshot as Goals (FR-122). The existing workspace SSE and five-second visible fallback refresh the transcript. Show the project name, current status and literal title. The heading reveals the exact work item in Goals, including collapsed and completed items. Reply on a goal or task attaches the reference without sending or replacing a draft. No top toast, raw metadata, private worker text or extra Hermes messages. Keep the legacy activity API compatible.
### CUJ-015: Read conversation and project progress
Actor: project owner. Prerequisites: connected chat and registered project. Select project, read conversational text and latest work status, switch project. Success is readable text plus trustworthy progress without tool noise. Failures clear stale status and recover by reselecting or refreshing. This is critical to understanding agent outcomes.
### TC-029: Hidden tools and authoritative live progress
- Journey / requirements: CUJ-015 / FR-041–042.
- Level / automation: unit and HTTP integration; [tests/TC-029.test.js](tests/TC-029.test.js) and revised TC-013; browser procedure separately required.
- Preconditions / fixtures: temporary two-project SQLite database and synthetic mixed text/tool rows; no credentials.
- Given: distinct project events and unrelated shell JSON.
- When: project A is selected, its ledger changes, then B is selected or connection fails.
- Then: show text and validated updates labeled by project. Never mix tasks with a same-ID goal in another project or expose tool output.
- Steps and assertions: run TC-013 and TC-029 with `node --test`; assert hidden mixed/tool-only/unknown/malformed/large structured data, literal user JSON, bounded event projection, project isolation, missing DB and SSE updates. Browser: update a synthetic task during chat; observe status before chat completes; switch projects and disconnect; capture desktop and 320px with no overflow.
- Variants / negative cases: empty ledger yields no activity cards, preview selection does not filter Chat, invalid/oversized events fail closed, unregistered project unavailable, disconnected stream clears previous status. Pagination uses original rows. History controls occupy a wrapping normal-flow row above the transcript; at 320px and enlarged text, assert their bounding boxes do not intersect the transcript. No writes or model calls.
- Cleanup: close owned streams/servers and delete temporary database. Pass evidence: named assertions plus separately audited browser evidence; written procedure alone is not a pass.
Coverage: FR-041–042 → CUJ-015 → TC-029.

Status: draft

Chat and the workspace controls described below are implemented; the complete workbench remains partial. Legacy artifact/task journeys and manual acceptance gaps are listed under Coverage and acceptance and Open questions and coverage gaps.
Related issues: integrated COM login [#142](https://github.com/DataNavAI/no-ego-dev/issues/142), native Hub OAuth [#140](https://github.com/DataNavAI/no-ego-dev/issues/140), Hub registration [#138](https://github.com/DataNavAI/no-ego-dev/issues/138), [#113](https://github.com/DataNavAI/no-ego-dev/issues/113), skeleton #114, CLI #115, projects/previews #116, artifacts #117, tasks #118, Retry focus [#131](https://github.com/DataNavAI/no-ego-dev/issues/131).

## User outcome and scope
### Desktop pane resizing enhancement
- FR-040: At widths of at least 768px, a visible focusable vertical separator resizes the preserved left Chat/Goals/Artifacts pane by pointer drag or Left/Right keys (16px; Shift 64px), Home and End. Left and Preview retain at least 320px each, with an 8px separator. FR-073 defines the initial chat width. Store the chosen width locally when storage is available; malformed or unavailable storage must not prevent use. Clamp the rendered width when the viewport shrinks without replacing chat nodes or losing drafts. Mobile retains the single-pane switch and has no separator.

### CUJ-013: Adjust conversation space
Actor: desktop chat user. Critical because longer messages need adjustable reading and writing width without losing Preview. Starting state: existing chat draft, desktop workspace. Drag the separator or focus it and use arrows/Home/End; continue typing; reload to restore the chosen width. Resize to mobile and back without losing selected tab/draft. Storage failure falls back to usable in-memory resizing; no network or session mutation occurs.

### TC-021: Desktop pane sizing and controller
- Purpose / journey / requirements: CUJ-013 / FR-040.
- Level / automation: unit and controller integration; [TC-021.test.js](tests/TC-021.test.js).
- Preconditions / fixtures: Node dependencies, synthetic elements/event targets/storage, widths 1280, 800, 768, 390; no gateway or credentials.
- Given: an initialized desktop separator. When: drag, keyboard, viewport and storage events occur. Then: exact bounded widths and ARIA values update; mobile disables/hides the separator, ends dragging and leaves workspace navigation intact.
- Steps and assertions: `node --test docs/features/communicator/tests/TC-021.test.js`; assert bounds/defaults, malformed storage fallback, keyboard increments/boundaries, pointer identity and cancellation, reload preference, unavailable storage, desktop/mobile transition and teardown. Pure sizing covers numeric boundaries; controller tests exercise actual exported wiring.
- Variants / negative cases: non-primary input and unrelated pointer IDs do not resize; storage exceptions do not escape; narrow viewport clamps saved width rather than corrupting it. No authentication/concurrent server writes are involved.
- Cleanup: dispose listeners and synthetic resources. Pass evidence: named automated assertions; geometry/actual pointer capture requires TC-022.

### TC-022: Rendered resizable pane acceptance
- Purpose / journey / requirements: CUJ-013 / FR-040.
- Level / automation: manual; actual COM with synthetic gateway/browser, independent QA and evidence audit.
- Preconditions / fixtures: desktop1280×800 and800×900, mobile390×844/320×844; a multiline synthetic draft, no personal conversation content.
- Given: ready desktop chat. When: drag right/left past bounds, use Tab/Arrow/Shift/Home/End, reload, shrink viewport and switch mobile Chat/Preview. Then: visible separator/focus and accurate ARIA values, no overlap/page overflow, preserved320px Preview, multiline input reflows without draft loss, persisted chosen desktop width, hidden nonfocusable mobile divider and unchanged pane navigation.
- Steps and assertions: capture default and resized desktop; measure both panes and separator; test pointer release/cancel and mobile crossing during drag; focus separator and exercise all keys; reload saved width; verify390/320px Chat and Preview with no horizontal overflow. Clear only test-owned width preference and close owned services.
- Variants / negative cases: disabled storage leaves resizing usable; desktop viewport shrinking clamps current width; mobile does not inherit desktop fixed tracks. No server side effects or message submission expected.
- Pass evidence: timestamped screenshots, dimensions and browser actions tied to frozen source. Written cases are not a pass.

Coverage: FR-040 → CUJ-013 → TC-021 (automated controller/bounds), TC-022 (manual rendered acceptance). Acceptance requires all automated assertions plus independently audited browser evidence; pending until performed.

Local NED users browse a selected project's work through a web app. Delivery is serial. #114 supplies server lifecycle and an honest navigation shell; it does not open databases/project folders or implement CLI/domain routes. Existing onboarding is separate. See [technical design](TECH_SPEC.md), [UI brief](design/ui-brief.md), [tokens](design/design-system.md) and [specimen](design/mockup.html).

Non-goals: provisioning remote hosting, multi-user auth, editing, GitHub sync, credential brokering, arbitrary app startup/build/deploy or duplicate artifact/task stores. The #114 server and navigation shell are implemented; skeleton acceptance is complete; project/preview implementation and domain acceptance are pending. Production must never show synthetic projects as registered data.

## Requirements
- FR-038: The message textarea automatically grows for typed, pasted and wrapped multiline text, and shrinks when text is deleted or a confirmed send clears the draft. It starts at 34px, grows to at most the smaller of 160px or 25% of the dynamic viewport height, then scrolls internally. Width changes and inserted links recalculate height. Existing Enter/Shift+Enter, focus, attachments, draft recovery and visible mobile send controls remain intact. Coverage: CUJ-008 / TC-010 autosize controller case plus focused rendered desktop/mobile acceptance.
- FR-031: The composer accepts up to four attachments, each at most 4 MiB and at most 16 MiB together: PNG, JPEG, WebP, UTF-8 TXT/MD/CSV/JSON, PDF and DOCX. All images together are at most 2 MiB per turn. Validate filename, declared MIME and file signature server-side, fully decode images with a 16-megapixel limit; reject unsupported, corrupt, empty, oversized or textless documents before a chat request. Extract documents as bounded plain text (128 KiB each), splitting text parts below Hermes' normalization cap; image content uses Hermes' supported image_url data parts. Do not claim OCR or native file upload support. Image-heavy history retains fifty stable chronological rows by adaptively splitting upstream requests, at most 64 reads under the existing fifteen-second deadline, with each upstream/browser response at most 4 MiB. Project inline image bytes into readable `Image attachment` text rather than showing opaque JSON or fetching remote media; individually oversized external rows fail safely.
- FR-032: If an upload batch is rejected as invalid or delivery is uncertain, retain removable filenames, retire those receipts from the composer and prevent reuse even after reload. Explain how to check delivery before replacing files. Keep rejected queued messages removable without allowing resume with stale files. Attachment receipts are opaque, session- and gateway-credential-bound, process-memory only, expire after fifteen minutes, and are capped at 64 MiB of original input / 32 receipts, including capacity reserved for uploads. Only two uploads/parsers may run concurrently; upload reads have a fifteen-second deadline and each parser runs in an isolated child with a 128-MiB V8 heap and ten-second deadline. Native decoding memory is separately bounded by file/16-megapixel limits. No arbitrary filesystem paths, URL fetching, external DOCX relationships or document scripts are permitted. DOCX archives have at most 256 entries, eight MiB total declared/actual uncompressed data, twelve path components, no encryption, duplicate entries, DTDs or external relationships; PDF extraction accepts at most 100 pages. Chat accepts each receipt once; rejection never calls Hermes. Restart/expiry requires removing and attaching the file again. Node22.13.0 or newer is required for supported parser dependencies.
- FR-033: Attach file opens the native multi-file picker. Show filename/status/removal chips and actionable errors; disable sending while uploads or chat are pending. Allow attachment-only sends. Retain text if admission is uncertain and keep attachment chips for explicit recovery after an interruption. Never replay automatically. Preserve Enter/Shift+Enter, focus and reader-position behavior.
- FR-034: Add link exposes URL and optional label fields with Insert link and Cancel. Only explicit credential-free HTTP(S) links can be inserted at the saved caret; reject malformed/unsafe links without changing the draft. Pasted URLs and inserted links are keyboard-accessible safe links in user messages, while other user text remains literal, including ordinary JSON arrays. Mixed native image records retain unknown/scalar data, replacing only image URLs. COM never fetches link targets. Controls reflow at 320px with existing 44px targets. Intrinsic composer sizing and bounded attachment/context scrolling keep Attach file, Add link, URL, Insert link and Send inside the viewport at 1280×844, 390×844 and 320×844 even with four long-named attachments and the link editor open; the whole page does not scroll to reach them.
- FR-023: After a send settles and input is enabled, return focus to the composer without scrolling, unless the user moved focus to another control while waiting. Keep duplicate-send and uncertain-delivery protections. User conversational text stays literal; assistant prose renders sanitized Markdown; tool calls/results and unknown structured assistant content are hidden under FR-041. Existing transport/message bounds remain. Coverage: CUJ-008 / TC-010 focus regression and TC-013 literal-user and sanitized-assistant rendering, plus focused browser verification.
- FR-020: On startup and Reload, ensure and open the single current gateway session (initially `nedcom-main`, titled `NED Chat` with source `api_server`; see FR-106 for explicit reset), then load its latest history before enabling input. Never select by recency, list sessions, or create a random session. The idempotent fixed-session ensure and GET history reads may retry HTTP 502/503/504 or fetch-level network TypeError at most twice after 250ms/750ms, using the identical canonical request or history offset. Keep input disabled until initial history succeeds; after exhaustion show the existing unavailable state and explicit Reload. Never retry aborts, timeouts, authorization/input failures, malformed successful responses, chat sends or attachment uploads automatically. An accepted turn’s event read can reconnect once after transport loss (FR-083). Each attempt retains privacy-safe diagnostics. This compensates for transient transport failures; it does not certify the underlying edge infrastructure as repaired. Failures remain recoverable without automatic message replay. No transcript, session identity, or credential is persisted in browser storage.
- FR-021: Enter in the message input submits through the same guarded form action as Send; Shift+Enter inserts a newline. IME composition, held-key repeats, empty input, busy and uncertain-delivery states never trigger a send. Coverage: CUJ-008 / TC-010 default-session and keyboard controller cases; live keyboard browser procedure in CHAT.md.
Chat extension: FR-011–014, CUJ-008 and TC-007/008 below govern chat; [CHAT.md](CHAT.md) supplies research, responsive design and connection details. These additions permit explicit authenticated chat writes while project/task/file browsing remains read-only; FR-007's read-only restriction applies to project data. The Antigravity-aligned conversation shell supersedes the earlier two- and three-pane compositions for chat-enabled NED COM.

Parent IDs remain stable:
- FR-001: `ned com` starts NEDCOM, reports usable local URL and handles startup/shutdown failures. #114 internal lifecycle; #115 CLI.
- FR-002: List registered projects; retain one explicit selected-project context. #116.
- FR-003: Read selected-project goals/subgoals/tasks/issues with hierarchy, state, ownership, blockers, dependencies, history and derived progress where available. #118.
- FR-004: Browse supported canonical artifacts without duplicate store/tracker. #117.
- FR-005: Open a configured running local Preview or explain unavailability; never build/start/deploy it. #116.
- FR-006: Reuse shared database resolution and task read semantics; explicit configuration > NED_DATABASE_URL > ~/.ned/ned.sqlite. Preserve unrelated data/project isolation. The #116 slice adds an explicitly readonly existing-database opener; its reads do not init/migrate/chmod/mkdir or write application data. The CLI startup explicitly authorizes creation of a missing empty database (agent-runtime-home FR-006/TC-002), but never imports old work or migrates an existing DB. SQLite live WAL may coordinate through sidecars; record actual sidecar behavior separately from preserved database records/project files.
- FR-007: Loopback only and read-only; restrict files to registered selected project; reject traversal, symlink escapes, sensitive runtime/auth files and cross-project leaks. Safely render untrusted content. Skeleton owns HTTP perimeter; domain slices own data enforcement.
- FR-008: Loading, empty, folder/preview unavailable and database-error states recover without task/file changes. A keyboard-activated Retry restores focus to Retry when it remains actionable after settlement, or the content heading when Retry disappears. Never override focus moved to another control during loading; project/section navigation cancels the prior Retry focus intent. Skeleton owns shell states; actual domain recovery is planned.
- FR-009: Skeleton semantic responsive project-first shell follows A1–A6/UI-AC-01–05 in UI brief, with honest capability-unavailable state and no demo inventory.
- FR-010: Fixed assets and GET/HEAD health/capability contracts are stable; invalid local context/method/routes fail safely. Close is idempotent, releases listener, and startup rejection leaks no listener.
- FR-011: Chat uses a server-side authenticated, loopback-only, allowlisted Hermes adapter. Require exact Origin and JSON for writes; bound request/response sizes and duration. Browser never receives the configured key or raw provider errors.
- FR-012: Send and reopen the one persisted gateway-profile session independently of selected NED project. Single-flight UI writes; preserve drafts and require Reload after uncertain delivery. Never automatically replay a send.
- FR-013: Initially fetch latest 50 messages, progressively load older pages automatically on upward scrolling under FR-059, and render at most 200 message articles. Preserve the visible anchor when prepending and retain older reading position during a reply; Jump to latest restores recent messages and reconciles changed history. Respect reduced motion when scrolling.
- FR-013 continuation integrity: accept only bounded pages with unique stable message IDs. Before applying older/newer results, re-read the latest bounded page and compare its newest ID with the retained initial history head. Unexpected overlaps, changed head, missing or repeated IDs must preserve the current transcript/scroll position and require Latest/Reload reconciliation rather than displaying false successful continuation. Deliberate partial-newer-page overlap must match the retained boundary exactly.
- FR-014 (historical layout, superseded by FR-071): NED uses a two-column preview-oriented workspace: a compact project toolbar, left pane with Chat, Goals, Artifacts and protected Settings tabs, and flexible main Preview. Goals replaces the visible name Goal & Tasks; the internal Tasks key remains compatible. There is no project inspector; the hideable right Debug pane follows FR-050–052. Selecting a left tab shows its single panel, marks the selected tab, supports Arrow/Home/End tab navigation and preserves the one NED Chat session, draft and transcript DOM. Repeating a selected tab keeps it open. Goals and Artifacts remain selectable before project selection so their panel explains the next step. Preview retains truthful loading, availability and recovery states and opens a validated local app explicitly in a new tab; no embedding or automatic startup. Below 768px Chat is initial; the modal left menu contains project/view navigation under FR-055–057 and preserves the selected panel. Hidden panels/workspaces are inert. All retry, delivery, isolation and stale-response protections remain.
- FR-024: Same-origin JSON POST `/api/chat/sessions/fixed` accepts only an empty object and resolves the persisted current chat identity, initially `nedcom-main`. It GETs that exact session; only a 404 permits POST `/api/sessions` with the exact current identity, title, and source. A create 409 permits one bounded re-GET for a concurrent winner. Every successful response must match all three identity fields; malformed, mismatched, redirected, oversized, title-conflict, timeout, or other provider responses fail with sanitized unavailability and never scan, rename, adopt, delete, or mutate unrelated sessions. A later explicit ensure may recreate the same ID after external deletion without replaying messages. Resolution has no cache, so endpoint/key changes use their own gateway context.
- FR-015: By default connect to the local Hermes profile selected by HERMES_HOME, otherwise ~/.hermes. Read its API endpoint and credential server-side from config.yaml/.env without exporting unrelated credentials. Explicit NED_HERMES_URL/NED_HERMES_API_KEY override discovery; explicit remote endpoint configuration never receives a discovered profile credential. Default host is literal 127.0.0.1, port 8642. Re-read local settings on each request so Retry observes configuration/credential changes. Missing/malformed/insecure profile settings yield sanitized unavailability; never initialize a profile or silently start/reconfigure a gateway from NED COM.

- FR-016: A stable NED_INSTANCE_NAME (default: the normalized operating-system hostname), the selected Hub origin and an explicit or saved Hub credential configure authenticated automatic registration only after COM listens; optional NED_HUB_NAME defaults to slug. Slugs match authoritative Hub admission: first lowercase letter, then 2–39 lowercase letters/digits/hyphens, excluding api/auth/tunnel/healthz/assets/connect/favicon/robots/login/logout; retained trailing-hyphen identities remain valid. A saved per-origin token automatically connects COM using the default hostname. Fresh installations without credentials or explicit registration configuration remain local-only. Explicit invalid names reject before credential/network access. Hostnames normalize to lowercase ASCII letters/digits/hyphens, prefixed with ned- when needed for a lowercase initial letter, padded to at least three and truncated to forty characters; reserved results receive ned- prefix. Hostname collisions require an explicit distinct NED_INSTANCE_NAME; permanent claims never transfer. Obsolete NED_HUB_ENV/NED_HUB_SLUG reject with migration guidance before credential/network access. Partial/invalid configuration exits 2 with sanitized guidance. Remote origins require HTTPS and tokens stay server-side.
- FR-017: Register via bearer POST /api/instances with {slug,name}; retry transient failures using bounded backoff, including reconnect with unchanged identity. Registration 400/401/403/409 stops remote retries while local COM remains available. Never follow redirects or send credentials to an untrusted returned tunnel endpoint. Default trusted proxy is proxy.<Hub hostname>; explicit NED_HUB_PROXY_URL overrides it (required for differing local proxy ports). For loopback-only local API/proxy origins, NED_HUB_INSTANCE_ORIGINS defaults false (shared origin) and explicit true uses slug.localhost; remote origins require isolation and reject false. Other mode values reject. API and proxy URLs are HTTP(S) origins without credentials, path, query or fragment.
- FR-018: Stream authenticated Hub HTTP traffic to loopback COM without buffering responses. At most 64 concurrent channels; bounded registration body, connection deadlines, heartbeat and idle resources; stop releases timers, sockets and listeners. Validate forwarded instance host, scheme, slug and exact browser Origin before translating Host/Origin to the local COM origin. Preserve unchanged local COM perimeter. The bridge has no public listener; only token-authenticated outbound data channels reach it.

- FR-019: `ned com --login [--no-browser]` uses external-browser authorization code OAuth with S256 PKCE, random state and an ephemeral `http://127.0.0.1:<port>/oauth/callback`; the default issuer is https://staging.hub.datanav.app; NED_ENV=production selects https://hub.datanav.app. NED_HUB_URL overrides either for validated custom/local origins, and unknown NED_ENV values reject. There is no public --hub option or ned hub subcommand. The Hub public client is `ned-cli`. No Google client secret, provider access token or refresh token is handled by NED CLI. After successful login COM starts and registers the configured or default instance name. A cached token is validated by bounded no-redirect GET /api/oauth/token: valid matching account reuses the same token without browser or issuance; only HTTP401 starts fresh OAuth. Other errors preserve credentials and fail closed. With --login an explicit NED_HUB_TOKEN is rejected before browser or server side effects to avoid account ambiguity. Failed login never starts COM. --no-browser is valid only with --login. A five-minute deadline, SIGINT/SIGTERM and exact callback Host/path/state validation bound the attempt. No secrets appear in URLs or output.
- FR-020: Exchange the single callback code by JSON POST to the exact configured origin's /api/oauth/token without redirects, with bounded response and timeout. Require a Bearer ned_ token, token identity and account shape before atomically saving per-canonical-origin credentials under ~/.ned/hub-credentials (directory0700/file0600, owned regular files, no symlinks or unsafe write permissions). Failed/denied/cancelled login preserves existing credentials. Atomic replacement is authoritative: auxiliary lock cleanup failure returns successful login with a fixed recovery warning and must never revoke the saved credential. COM uses explicit NED_HUB_TOKEN first, then the configured origin's saved token; absent credentials and explicit registration configuration remains local-only.
- FR-021: `ned com --logout` sends native bearer DELETE /api/oauth/token, accepts 204 or already-revoked401, then removes only the matching local credential. Network/server failure returns1 and retains it for retry. No saved credential succeeds without a network request. Logout is terminal and does not start COM; conflicting login/logout or server flags reject. No global provider logout or other Hub credential deletion occurs. Local removal is authoritative: a later lock cleanup failure keeps the successful logout result and reports recovery guidance instead of falsely claiming credentials were retained. Failures before mutation still propagate; cleanup never removes a replacement lock.

## Critical user journeys
### CUJ-001: Start, inspect, stop and restart
Actor: local developer/user. Critical foundation for subsequent views. Prerequisites Node22.13+, installed dependencies; initially no listener. Start internal factory, open reported URL, inspect health/shell, stop twice, restart released port. Success: usable loopback shell, no persisted change. Correct invalid config/occupied port then retry; failures leave no listener.

### CUJ-002: Navigate and recover the shared shell
Actor: browser user. Critical because unavailable capability must differ from empty successful inventory. Start loading capabilities; skeleton success shows project browsing unavailable with disabled chooser/sections. Request error shows inventory error/Retry; retry is single-flight and returns to settled state. Test-only intercepted responses supply empty/two-project/folder/database specimens; these prove shared renderer, not actual domain integration. Retain opaque project ID separately from name; changing project clears stale content and resets Tasks.

### CUJ-003: Reject unintended local access
Actor: local owner. With running skeleton, send foreign Host/Origin, mutation methods and unknown/traversal paths. Success: sanitized rejections and no writes/leakage; subsequent valid reads work. Shutdown releases resources.

Future journeys remain gaps: CUJ-006 safe artifact list/open (#117); CUJ-007 task hierarchy/history/CLI refresh (#118). Their owners add detailed cases before implementation.

### CUJ-004: CLI start, stop and restart
Actor: local user. Prerequisites: Node/dependencies, no listener. Run `ned com`, open printed URL, stop with SIGINT/SIGTERM, restart released port. Critical public entry point. Flags: --port decimal integer 0–65535 (default 0 ephemeral), --database SQLite-path/local-fileURL, --help. Explicit database > NED_DATABASE_URL > ~/.ned/ned.sqlite. Unknown/duplicate/missing flags and invalid configuration exit 2/no URL; startup failures exit 1/no URL. Normal shutdown exits 0. No browser launch, credentials or telemetry.
The command passes resolved databasePath and explicit first-use initialization to the server. A missing DB is created empty before listening (agent-runtime-home FR-006/TC-002); existing DBs are read without migration. Direct #116 read-only opener/server callers keep their noncreating missing-DB error. Raw DB path is not an HTTP field; registered project folder context is deliberately visible metadata.

### CUJ-005: Browse registered projects and open a local preview
Actor: local project owner; critical first useful project workbench. Prerequisites: existing schema-v1 NED DB with registered canonical directories; app started separately. Start NEDCOM, choose a project by readable folder context, inspect Tasks/Artifacts placeholders or Preview, open reachable app, change projects and retry failures. No automatic selection. Repeat refresh reads current registry/config; CLI registry changes appear on next request. Missing DB/schema/empty registry/folder/removed project produce distinct recoverable states without application writes. Preview failure never breaks valid project selection. Interrupted/stale reads cannot restore another project's link; shutdown closes every DB/probe handle.

### CUJ-010: Authenticate the native CLI with the Hub
Actor: COM operator; priority P1. Starting state: a selected Hub origin and a browser account eligible for that Hub. Run `ned com --login` (optionally select NED_ENV or NED_HUB_URL), approve the named CLI request in the browser, and return to the terminal. Success saves a private per-origin credential and subsequent configured COM startup uses it without copying a token. Denial, timeout, interruption, malformed callback, wrong state or failed exchange leave the previous credential unchanged. `ned com --logout` revokes the saved token and then removes that matching local credential; offline failure keeps it for retry. This is critical because browser identity must never be guessed or copied across Hub origins.

### CUJ-009: Connect running COM through NED Hub
Actor: an invited Hub owner with a CLI token and permanent instance slug. Set the variables described in [Hub setup](HUB.md), run ned com and open that instance from Hub. Local URL prints first; remote registration occurs after readiness. Repeated starts use the same slug. A transient Hub outage reports offline/retrying while local access remains usable; recovery registers the same identity and resumes the tunnel. Invalid/revoked credentials require a new token/restart. SIGINT/SIGTERM closes remote and local resources. This journey is critical because browser registration is intentionally absent.

### CUJ-008: Converse and resume long sessions
Actor: configured Hermes gateway owner; critical because communication must remain usable while inspecting project work. Starting state: local NED COM and private API server/key configured. First and repeat use ensure `nedcom-main` and resume its latest page under the fixed `NED Chat` heading. Scroll upward to load older messages automatically and use Jump to latest to return; no Load older/newer controls are exposed. Gateway outage preserves draft and offers Reload; uncertain sends require reconciliation before another send. A reader scrolling up during a reply retains their transcript and sees Jump to latest when new replies are available; history pagination pauses until reconciled. Success: the same persisted gateway turn survives browser refresh and COM restart without browser transcript storage or adoption of unrelated sessions. Cleanup closes browser/server, retaining gateway sessions. Project choice never relabels or rebinds the chat.

## Detailed test cases
### TC-001: Lifecycle, read contracts and HTTP perimeter
- Purpose / journey / requirements: safe boot/restart/access; CUJ-001/003 / FR-001, FR-007, FR-010.
- Level / automation: integration; [`tests/TC-001.test.js`](tests/TC-001.test.js), named lifecycle/perimeter assertions.
- Preconditions / fixtures: Node22.13+, dependencies; disposable temp dir with sentinel.txt bytes `unchanged`, no DB; isolated private authentication home, `{port:0,home}` factory and credential-bearing raw HTTP helper for unnormalized paths/headers.
- Given: no listener or communicator persistence; startup creates a private instance key in the owned authentication home.
- When: listen, authenticate GET/HEAD root/assets/health/capabilities, send negative requests, close twice and restart same port.
- Then: actual loopback URL; canonical health200 `{status:"ok",service:"ned-api",version:1}`; capabilities match the canonical API reference; HTML/CSS/JS MIME correct. HEAD same status/type, no body. Foreign Host/Origin -> 403; unsupported method -> 405 with Allow; unknown/traversal -> 404; sanitized JSON errors/no paths/stacks. Valid reads still work.
- Steps and assertions: verify listening address; compare sentinel/directory entries before/after; inspect CSP/nosniff/no-store/no CORS grant; close then connection fails, restart succeeds.
- Variants / negative cases: negative/fractional/>65535 port and nonloopback host reject; occupied port rejects without leaked listener; concurrent reads; POST/PUT/PATCH/DELETE/OPTIONS; /api/projects; raw/encoded traversal; foreign/null Origin; absent/exact Origin accepted. Context validation precedes authentication, then method/route. Query never expands the asset allowlist. Missing/wrong authentication401s are covered by NED API TC-001; synthetic instance authentication needs no external provider auth.
- Cleanup: close servers in finally, remove sentinel and owned authentication temp directories, leaving no files/DB/processes.
- Pass evidence: named assertions for each variant on exact candidate SHA; written case is not a pass.

### TC-002: Client states, identity and retry
- Purpose / journey / requirements: honest unavailable/navigation/recovery; CUJ-002 / FR-008/009.
- Level / automation: unit and client integration; [`tests/TC-002.test.js`](tests/TC-002.test.js), inline synthetic inventory fixtures and deferred fetches through the actual browser client.
- Preconditions / fixtures: pure state helpers; production capabilities from TECH_SPEC; injected rows `{id:"fixture-a",name:"Alpha"}` / `{id:"fixture-b",name:"Beta <script>"}`, empty rows, sanitized project_unavailable/database_unavailable errors. No production mock adapter.
- Given: loading without selected project.
- When: success/failure, retry, select ID, select section, switch project; resolve delayed old response.
- Then: unavailable differs from empty; error -> loading -> settled recovery; only one pending retry; IDs retained separately from labels; project change clears old content/resets Tasks and ignores stale response; unknown ID unavailable; absent selection disables sections.
- Steps and assertions: exercise each transition/copy mapping and hostile-name text handling; production capabilities cannot create fixture rows. DOM safety additionally manual below.
- Variants / negative cases: error->success/error; long names; delayed response after selection change. Pagination/providers/mutation inapplicable to skeleton.
- Cleanup: reset state/mock requests, no persistence.
- Pass evidence: named state assertions on exact candidate.

TC-002 Retry regression: start with one selected project and an unconfigured preview, focus Retry and activate it. Hold its detail response; assert Retry is disabled and duplicate activation makes no request. Release with unconfigured preview or database error: Retry is visible, enabled and focused. Release with available preview: Retry is hidden and heading focused. Move focus to Project during the hold: settlement preserves Project focus. Switch project or section during the hold: stale completion cannot restore old Retry focus. No database/files are used or changed by this client integration case; discard the isolated harness after each variant. Browser pass evidence additionally records the same keyboard interaction on the served candidate.

### TC-003: Rendered browser acceptance
- Purpose / journey / requirements: usable responsive read-only shell; CUJ-001–003 / FR-007–010.
- Level / automation: manual; procedure below; QA evidence under project run records.
- Preconditions / fixtures: exact candidate loopback server; registry interfaces nedcom-desktop-web/nedcom-mobile-web; TC-002 inventory fixtures through browser interception/test harness only, never production routes/config.
- Given: browser at 1280×800 then 390×844 and 320 CSS px.
- When: load production shell; intercept delayed/failed/successful capability responses; inspect empty/two-project specimens; retry; navigate entirely by keyboard.
- Then: one H1, landmarks/labeled chooser, skip first, visible focus, current section semantics, >=44px controls, no overflow at 320px/200% text; polite loading and single-transition error announcements; distinct unavailable/empty/error; hostile text does not execute.
- Steps and assertions: capture production shell and every state/section desktop/mobile; inspect A1–A6 focus/Retry recovery/selection retention, stale content clearing, contrast and accessible order. Network uses only local assets/read contracts; normal refresh restores honest unavailable state.
- Variants / negative cases: offline/recovery, repeat retry, long names. Folder/database rendered recovery is planned in #116/#118; pure helper copy tests do not establish domain rendering. Physical phone/LAN/provider auth/task writes inapplicable.
- Cleanup: remove interception, close browser/server; no runtime fixture/log commit.
- Pass evidence: candidate SHA/time/browser/version, viewport/state captures, keyboard/contrast results and independent UI review. HTML source alone is insufficient.

### TC-004: CLI entry and cleanup
- Purpose / journey / requirements: credential-free lifecycle; CUJ-004 / FR-001, FR-006, FR-007, FR-010.
- Level / automation: integration; [tests/TC-004.test.js](tests/TC-004.test.js), spawned-process and injected configuration assertions.
- Preconditions / fixtures: temporary HOME and sentinel DB bytes; Node/dependencies; no provider authorization/listener.
- Given: isolated HOME, no listener, explicit/environment/default database configuration.
- When: spawn `node bin/ned.js com`, fetch printed URL/health, signal, restart same port.
- Then: loopback URL remains live until signal; exits 0, listener released, existing fixture bytes preserved and only authorized runtime files added; config precedence reaches server options. CLI first use creates an empty missing DB; direct read-only opener/server access does not. First-use creation/repeat-start assertions are owned by agent-runtime-home TC-002.
- Steps and assertions: bounded readiness/exit waits, root/health reads, SIGINT and SIGTERM separate runs, exact-port restart. Help exits 0 with usage and no listener.
- Variants / negative cases: default/explicit 0; file URL overrides invalid environment; environment/default resolution; missing DB starts an empty workspace (agent-runtime-home TC-002); invalid remote/empty DB, negative/fractional/>65535/missing port, unknown/duplicate flags -> 2/no URL; occupied port -> 1/no URL. Provider auth inapplicable; domain DB failures deferred #116.
- Cleanup: terminate/await children, close collision listener, remove only temporary directories.
- Pass evidence: named assertions/exact candidate output; coordinator records printed-URL browser acceptance separately.

### TC-005: Read-only registry and project-root isolation
- Purpose / journey / requirements: live registered selection and safe recovery; CUJ-005 / FR-002, FR-006–008.
- Level / automation: integration; [tests/TC-005.test.js](tests/TC-005.test.js).
- Preconditions / fixtures: temporary HOME, database schema v1 initialized by fixture writer, two real directories `a/shop` and `b/shop`, distinct registered opaque IDs, sentinel project bytes and unrelated task/feature rows; fixtures/helper remain inside tests/, runtime files in temp only.
- Given: running loopback NEDCOM configured for existing fixture DB.
- When: GET registry, choose each ID, modify registry with separate CLI/domain writer, refresh, close/restart.
- Then: capability projects/preview true, tasks/artifacts false; registry returns both matching names with distinct readable displayPath and opaque IDs. Detail returns only requested registered project metadata; no scanning/auto-registration. Next read observes committed writer update. Registry empty is 200 empty; absent/unreadable/corrupt/unsupported-schema DB is sanitized 503 database_unavailable, shell still boots; unknown/malformed ID 404 project_unavailable; missing/non-directory/replaced-symlink root 404 project_folder_unavailable. Preview failures remain separate from valid metadata.
- Steps and assertions: inspect GET/HEAD shapes; compare main DB logical task/feature/project records, project bytes and permissions before/after; assert opener cannot execute writes and no initialization/migration/chmod/mkdir/journal-mode change; close all connections; repeat read after restoration recovers. Separate writer-authorized modifications from communicator effects.
- Variants / negative cases: explicit/env/default config precedence; missing parent DB directory stays absent; unsupported schema; concurrent reads/live WAL writer; duplicate names; arbitrary path/encoded separators/other nonregistered ID; replace registered directory with symlink to other project's root, deny until restored. Record WAL/SHM sidecar creation or coordination honestly; do not assert impossible zero SQLite coordination writes. No remote provider authentication applies.
- Cleanup: stop NEDCOM/fixture writer, restore replaced roots, remove temp fixture only; no production DB touched.
- Pass evidence: named variants, before/after records/files/permissions and observed sidecars on exact candidate, plus browser project switch evidence under TC-003.

### TC-006: Preview validation, probe, stale selection and workspace navigation
- Purpose / journey / requirements: truthful safe WIP access; CUJ-005 / FR-002, FR-005, FR-007–009.
- Level / automation: integration and client-state assertions; [tests/TC-006.test.js](tests/TC-006.test.js).
- Preconditions / fixtures: TC-005 projects; temporary preview HTTP servers with HEAD 204, 302, 500 and >1s delay; fixed `.nedcom.json` configs; injected deferred client responses. No actual project execution.
- Given: selected registered project, no cached authority for preview link.
- When: read detail/preview, vary config/probe, Retry or switch selected ID while old success/error is pending.
- Then: validated configured HEAD 2xx -> available with safe URL; absent config -> unconfigured; invalid config/URL -> invalid; unreadable config -> unavailable; timeout/refused/non2xx/redirect -> stopped. Detail remains selected. Only available current response produces Open app link with target=_blank, rel=noopener noreferrer and accessible new-tab label. Switch/retry immediately removes link; stale successes and errors ignored; chooser remains enabled during detail load; Retry single-flight for current generation.
- Steps and assertions: assert 4096-byte config bound, HEAD/no credentials/no redirects/<bounded completion>, full raw URL validation before normalization, no query/body data or unsafe target traffic, zero app spawn/build/write calls; inspect task/artifact placeholders and refresh config recovery.
- Shipped-client regression: defer project A detail, select and settle B first, then resolve A; chooser, current section and preview link must remain B's. While the same project's detail is held, changing to Tasks must survive settlement. Execute both navigation variants through the actual shipped client, not just the pure state helper; resolve network data before consulting the current controller state.
- Variants / negative cases: missing config, >4096 bytes, non-object/malformed/unknown keys/wrong version/nonstring URL, symlink config, path-root escape; remote hostname/localhost/nonliteral IP/nonloopback/alternate numeral IPv4/userinfo/query/fragment/HTTPS/missing explicit port; HEAD 200/204 success, 302 denied without follow, 500/refused/timeout stopped; delayed A after B success/error and after same-project retry; invalid config never probes. Only exact IPv4 127.0.0.1 accepted this revision, IPv6 deferred.
- Cleanup: close probe fixture servers/client requests and temp files; restore intercepted browser traffic.
- Pass evidence: named validation/probe/stale-response assertions, byte/record preservation, TC-003 desktop/mobile running/unavailable/retry/duplicate-name keyboard/link evidence at candidate SHA. No source-only browser pass.

### TC-016: Native OAuth, credential isolation and COM reuse
- Purpose / journey / requirements: CUJ-010 / FR-019–021; authenticate public native clients without exposing credentials to URLs or terminal logs.
- Level / automation: integration; [tests/TC-016.test.js](tests/TC-016.test.js), local HTTP issuer/browser callback and real private temporary credential files.
- Preconditions / fixtures: Node22.13+, synthetic issuer using the frozen Hub public client `ned-cli`, fresh temporary home, no live provider credentials. Hub origin is defaulted or explicitly overridden; HTTP is permitted only for loopback fixtures.
- Given: a fresh or previously authenticated native installation with an optional stable configured COM slug.
- When: login starts, the browser fixture returns an authorization code, and the CLI exchanges its original PKCE verifier; repeat with wrong state/Host/path, denial, timeout, cancellation, exchange failure and logout failure.
- Then: callback listener is loopback-only and bounded; only the exact successful code/state exchange writes a private credential. Tokens/verifiers never appear in the browser URL or output. Failures preserve the prior credential; logout revokes then removes only the matching saved token. Different Hub origins cannot reuse it. COM prefers an explicit environment token and otherwise loads only its configured Hub's saved credential after valid configuration. Explicit tokens are rejected with --login; normal startup retains explicit-token precedence.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-016.test.js`; named cases assert renamed environment variables, hostname default and invalid legacy rejection, persistent token reuse and revocation/transient validation, staging/production/custom selection, removed command/flags, login-before-COM and failed/interrupted login cleanup, S256 challenge, exact redirect/token endpoint with redirect rejection, callback validation and single settlement, mode0700 directories/mode0600 files, unsafe/symlink rejection, host separation, logout semantics and COM token selection.
- Variants / negatives: malformed response, denial, wrong callback/state, timed-out and interrupted login, unsafe existing file, unconfigured local COM. Inject post-rename and post-unlink lock cleanup EIO through the real credential store: login/logout exit0 with correct saved/deleted state, exact remote revocation count and recovery warning; clearing the owned stale lock permits retry. Inject pre-rename failure: exit1, old credential unchanged and newly issued token revoked. No live Google grant is performed by automated fixtures.
- Cleanup: stop each loopback issuer/callback listener and remove only test-owned temporary homes. No runtime credentials are committed.
- Pass evidence: focused assertions and canonical gates on the exact candidate. Hosted Google approval and real remote-COM access remain separate release evidence; these fixtures do not certify them.

### TC-015: Hub registration, real COM streaming and trust boundary
- Purpose / journey / requirements: CUJ-009 / FR-016–018; automatically publish only a running COM while keeping credentials and local isolation intact.
- Level / automation: integration; [tests/TC-015.test.js](tests/TC-015.test.js).
- Preconditions / fixtures: ephemeral loopback HTTP/WebSocket Hub protocol fixture, real COM server with nonexistent synthetic database path, synthetic ned_ token; no provider login or persisted records.
- Given: either no Hub environment, incomplete/invalid environment, or complete explicit configuration.
- When: run CLI; registration first receives503 then201; authenticate control/data channels, request health/assets, disconnect/reconnect, return hostile endpoint and stop.
- Then: unconfigured startup makes no Hub call; invalid config rejects; registration follows local readiness; stable {slug,name} and bearer are sent only to configured origins; health/assets stream through real COM; foreign Origin and protocol-relative path reject; reconnect repeats same identity; stopping tunnel leaves local health usable until CLI stops.
- Steps and assertions: run node --test docs/features/communicator/tests/TC-015.test.js. Named cases assert exact ordering, POST route/body/auth,503 recovery,200health/CSS,403foreignOrigin,400invalidpath, repeated stable registration, endpoint rejection and no hostile request.
- Variants / negative cases: insecure remote URL, missing fields, malformed token/slug and non-origin proxy rejected. Existing moon- and 40-character identities accepted; leading digit/reserved names rejected. Actual localhost default and explicit isolated modes stream real COM; remote shared mode rejects. Real ownership/permanent slug enforcement lives in Hub API tests. Live hosted SSO, TLS, cross-account browser access and deployment are separate Hub acceptance; this local fixture does not certify them.
- Cleanup: stop connection and COM, terminate fixture channels, close all fixture servers; no real credentials/files are created. Existing manual browser cases remain independently required for UI changes; this CLI-only enhancement changes no COM UI.
- Pass evidence: named automated assertions at exact candidate; hosted verification recorded separately by Hub operator.

### TC-007: Hermes session transport and bounded history window
- Purpose / journey / requirements: CUJ-003/008; FR-007, FR-011–013; preserve credentials and persistent session identity while paging long history.
- Level / automation: integration; [tests/TC-007.test.js](tests/TC-007.test.js).
- Preconditions / fixtures: Node dependencies; isolated synthetic loopback HTTP gateway, synthetic key, no real gateway or DB; zero initial calls. In-memory chronological 10,000-message sequence for window logic.
- Given: NED COM configured with the synthetic gateway.
- When: list, create, read history offset 50, send one turn, then submit forbidden or invalid requests.
- Then: exact gateway source/limit/order/offset and Bearer header; browser responses contain only projected fields. Invalid requests never reach gateway. Missing key/provider error yields sanitized 503; unsafe configured URL rejects startup. History windows preserve order, contain distinct rows and never exceed 200 entries after 99 prepend pages and a newer page.
- Steps and assertions: execute `node --test docs/features/communicator/tests/TC-007.test.js`; named HTTP test checks precise paths, bodies, response projections, 403 missing/foreign Origin/wrong MIME, 400 empty/oversized input/bad pagination, 413 byte bound and 404 unknown route. Named history test checks chronological boundaries and cap at every page.
- Variants / negative cases: provider redirect, malformed JSON and oversized response return sanitized failures automatically (turn-status failure for accepted sends, HTTP503 for reads). Network timeout and interrupted sends also need browser/manual acceptance below; process environment never uses production auth. COM serializes pending sends per gateway/session; independent clients bypassing COM remain gateway-owned. Client double-send is TC-008.
- Cleanup: runner closes all fixture sockets and servers; no DB/project files written.
- Pass evidence: two named automated tests; browser behavior is separate.

### TC-008: Desktop/mobile chat and long-session recovery
- Purpose / journey / requirements: CUJ-008; FR-012–014, preserved left chat panel and mobile workspace navigation.
- Level / automation: manual; [CHAT.md procedure](CHAT.md#browser-acceptance-procedure-spec-tc-008).
- Preconditions / fixtures: synthetic gateway with canonical session, 10,000 messages, unrelated sessions, deferred response and hostile text; browser at 1280×800, 390×844, 320px, reduced motion and 200% text. No real gateway data.
- Given: latest 50 messages in selected session; When load older/newer, send, refresh, switch mobile View and recover failures; Then DOM <=200 message articles, anchor preserved, recent history reachable, only one send pending, draft retained on uncertain outcome, Reload required before another send, mobile defaults Chat and Project remains reachable.
- Steps and assertions: follow the linked ordered procedure, capture desktop/mobile and error states, inspect network pagination and text safety, test keyboard focus and scrolling during delayed replies. Verify refreshed transcript from gateway, no token or transcript in browser storage, no horizontal overflow. Network disconnection does not claim agent cancellation.
- Variants / negative cases: offline/missing key, deleted session, malformed/large reply, ambiguous delivery, delayed history selection, long content; explicit Retry for reads only. Detailed procedure includes cleanup and pass evidence.
- Cleanup: close browser/server and remove only test-owned fixtures; retain redacted evidence outside runtime state.
- Pass evidence: real rendered screenshots, keyboard/geometry/network assertions and independent review; no live-model pass implied.

### TC-009: Default local Hermes connection discovery
- Purpose / journey / requirements: CUJ-008 / FR-011, FR-015; connect existing local Hermes without copying credentials into NED configuration.
- Level / automation: integration; [tests/TC-009.test.js](tests/TC-009.test.js).
- Preconditions / fixtures: temporary home with private .hermes/.env, synthetic gateway HTTP listener, no real HOME/auth; optional YAML at selected HERMES_HOME. Initial listener observations empty.
- Given: configured local Hermes profile and no NED_HERMES overrides; When NED COM lists sessions; Then the discovered endpoint receives its profile's bearer key, browser receives only projected session fields. Replacing the private key is observed on next request without restarting COM.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-009.test.js`. Assert exact synthetic bearer header/path, default port 8642 when unconfigured, environment > dotenv > YAML precedence, gateway.api_server > top-level platforms > gateway.platforms merging with extra precedence, explicit overrides and isolated HERMES_HOME, and no mutation of provided environment.
- Variants / negative cases: a different explicit endpoint receives no discovered key; malformed YAML, symlink .env, oversized settings and invalid port fail without unsafe traffic. Missing files leave gateway unavailable without creating any profile. Browser error is sanitized; unrelated settings never appear in response. Both .env and credential-bearing YAML require current-user/private POSIX permissions checked from the opened file metadata. Real permission tests and a mocked process UID against real file metadata cover both rejection paths; UID comparison is inapplicable on platforms without process.getuid. Concurrent reads use independent file handles; config rotation may produce safe temporary unavailability, recovered by Reload.
- Cleanup: close listener/COM and remove only temporary profile fixture; real gateway/model testing remains separately evidenced.
- Pass evidence: named discovery/credential-isolation assertions; live browser session creation, minimal test prompt, reload/persisted history readback and deletion of test-owned session recorded in CHAT_ACCEPTANCE.md.

## Coverage and acceptance

### Asynchronous public-tunnel turns (2026-10-26)
- FR-018: A validated chat POST returns HTTP 202 with an opaque turn ID before Hermes completes. Same-origin GET `/api/chat/sessions/:session/turns/:turn` returns pending/completed/failed; each request is short, and browser polling never resends input. Only the accepting session and unchanged gateway credential context can observe a turn. Completed replies must identify the accepting session.
- FR-019: COM owns at most 16 in-memory turns (each upstream response bounded to 4 MiB), with one pending turn per session/gateway context. Concurrent sends return 409 without upstream side effects. Pending work survives browser disconnect, times out after ten minutes, and terminal results expire after fifteen minutes or earlier when the oldest finished result is evicted to admit a new turn. Only sixteen simultaneously pending turns exhaust capacity and return 503; process restart loses transient status, not Hermes history. Unknown/expired status returns 404; browser retains the draft and requires Reload, never automatically replaying.

### TC-012: Short asynchronous turn requests and bounded ownership
- Journey / requirements: CUJ-008/009 / FR-018–019, FR-012.
- Level / automation: focused HTTP integration in [tests/TC-012.test.js](tests/TC-012.test.js); shipped controller unit assertions in TC-010.
- Preconditions / fixtures: isolated COM and deferred synthetic loopback gateway, synthetic key and sessions; no real credentials or persisted state.
- Given: the gateway holds a reply beyond the accepting HTTP response.
- When: send once, poll while pending, attempt competing send, then release reply.
- Then: POST completes202, pending GET completes200, duplicate is409 with exactly one upstream request, completed status contains only the matching assistant reply; cross-session/unknown IDs404. Failed or mismatched replies are sanitized, never replayed. Closing the accepting connection does not cancel the pending upstream turn.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-012.test.js docs/features/communicator/tests/TC-010.test.js`. Exercise capacity, credential context rotation, expiry using injected clock, and shutdown/unknown status. Public browser acceptance must repeat the actual130-second tunnel journey without524 or manual Reload; lower-layer tests do not certify provider policy.
- Variants / negative cases: invalid input and origin keep existing TC-007 perimeter; restart/expired job remains ambiguous and reconciles through existing history Reload. No replay/idempotency claim across process restart; only explicit user send starts a turn.
- Cleanup / pass evidence: close owned servers and deferred replies, remove fixtures; named assertions plus separately audited public-URL report. Mapping FR-018/019 → CUJ-008/009 → TC-012/TC-010.
### TC-010: Chat controller unit regressions
- Purpose / journey / requirements: CUJ-008 / FR-012–014; deterministic asynchronous controller coverage without a browser or live gateway.
- Level / automation: unit/client integration; [tests/TC-010.test.js](tests/TC-010.test.js), isolated DOM and deferred network boundary in [tests/chat-harness.js](tests/chat-harness.js).
- Preconditions / fixtures: load shipped controller in an isolated VM, fake semantic elements, synthetic session IDs and 50-row chronological pages, no persisted state or credentials.
- Given: the canonical session is ensured; When duplicate submit, send/readback failure, recovery, reader scroll and history pagination occur; Then one pending send, acknowledged prompts stay out of the composer, and new sends remain disabled until successful Reload, stable reading content and a chronological unique 200-row history window.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-010.test.js`; named assertions prove no automatic replay and next action identity, full/partial-page boundaries, reduced-motion instant versus smooth scroll intent, safe text rendering and mobile View state.
- Variants / negative cases: failed post-send read, disabled duplicate send, 225-message partial oldest page with 25-row overlap on returning newer, hostile content, unexpected overlapping pages after an external append, a whole-page external append detected by retained head, and repeated/missing IDs. Rejected continuation preserves the old transcript and scroll, disables further paging and recovers through Latest. Browser geometry, real scroll animation and provider persistence remain TC-008/live acceptance; not asserted by simulated DOM.
- Cleanup: discard isolated VM and deferred requests per case; no files, network sockets or environment changes.
- Pass evidence: named controller tests plus TC-007 unit paging test, TC-009 settings boundary tests and TC-014 fixed-session integration; source loading alone is not a pass.

### TC-014: Single persistent named NED chat
- Purpose / journey / requirements: CUJ-008 / FR-012, FR-014, FR-020, FR-024; prove fixed identity persistence and fail-closed creation at the actual COM-to-gateway HTTP boundary.
- Level / automation: focused integration; [tests/TC-014.test.js](tests/TC-014.test.js).
- Preconditions / fixtures: isolated synthetic loopback gateways with in-memory rows, synthetic keys, canonical/unrelated/conflicting records and no real Hermes DB or credentials. Initial state varies by named subcase.
- Given: a gateway with the canonical row, no canonical row, a concurrent creator, a conflicting identity/title, a different endpoint, or malformed/unavailable responses.
- When: POST the empty object to `/api/chat/sessions/fixed`, repeat concurrently, refresh, or restart COM.
- Then: exact existing identity is reused; absence creates only `{id:"nedcom-main",title:"NED Chat",source:"api_server"}`; a 409 race performs one successful canonical re-read; restart and refresh retain the ID; separate gateway contexts create/reuse independently. Unrelated rows remain byte-for-byte equivalent in the fixture. Mismatch, title conflict, malformed JSON and provider failure return sanitized 503 without adoption or mutation.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-014.test.js`; assert exact upstream methods/paths/body, returned projection, final row sets and no upstream call for foreign-origin, wrong-MIME, array or nonempty-object requests.
- Variants / negative cases: existing wrong source/title, unrelated row owning the title, malformed JSON, provider 503, concurrent ensure, COM restart, endpoint isolation, foreign Origin and invalid bodies. Timeout/ambiguous live transport uses the same GET-before-create retry rule but is not wall-clock tested here; real gateway persistence is manual acceptance.
- Cleanup: close every owned COM/gateway listener; discard in-memory rows. No real session, DB, browser storage or profile is touched.
- Pass evidence: named integration assertions; browser appearance and a real Hermes restart remain TC-008/manual evidence.

| Requirement | Journey | Coverage |
| --- | --- | --- |
| FR-001 | CUJ-001/004 | TC-001/003 internal; TC-004 CLI |
| FR-002 | CUJ-005 | TC-005/006 implemented; TC-003 browser evidence pending |
| FR-003 | CUJ-007 | #118 gap |
| FR-004 | CUJ-006 | #117 gap |
| FR-005 | CUJ-005 | TC-006 implemented; TC-003 browser evidence pending |
| FR-006 | CUJ-004/005/007 | TC-004 configuration; TC-005 readonly registry; task adapter gap #118 |
| FR-007 | CUJ-003/005–007 | TC-001/003 perimeter; TC-005/006 projects/preview; artifact/task isolation gaps |
| FR-008 | CUJ-002/005–007 | TC-002/003 renderer; TC-005/006 project/preview recovery; task/artifact gaps |
| FR-009 | CUJ-002 | TC-002/003 |
| FR-010 | CUJ-001/003 | TC-001 |
| FR-019–021 | CUJ-010 | TC-016 native fixture; hosted provider acceptance separate |
| FR-016–018 | CUJ-009 | TC-015 real COM/protocol fixture; hosted provider acceptance separate |


| FR-011/012 | CUJ-008 | TC-007 transport; TC-010 controller; TC-014 fixed identity; TC-008 browser/live acceptance |
| FR-013/014 | CUJ-008 | TC-007 window; TC-010 controller; TC-014 fixed UI identity; TC-008 browser acceptance |
| FR-015 | CUJ-008 | TC-009 discovery and credential isolation; CHAT_ACCEPTANCE.md live default gateway |
| FR-020/024 | CUJ-008 | TC-010 initialization; TC-014 fixed-session integration; TC-008 browser acceptance |

Skeleton acceptance needs TC-001/002 automated, TC-003 rendered evidence and onboarding regression. Before commit run lint, all Node/spec cases and Python pytest. Parent closure additionally needs all serial domain/CLI cases and integrated two-project/CLI-refresh/preview evidence.

## Attachment and link acceptance
### CUJ-011: Send context as files and links
Actor: local or authenticated remote COM owner. Critical because context must arrive in the existing Hermes conversation without unsupported file payloads or unsafe server-side URL fetching. Start with the canonical session/history loaded and an empty draft. Attach a supported file, inspect its ready chip, optionally remove/reselect it, add an HTTP(S) link at the message caret, then Send or press Enter. Success: exactly one Hermes turn includes verified image bytes or complete bounded document text and the link; confirmation clears files/text and retains normal reader/focus behavior. First use with no text supports attachment-only sends. Interrupted upload is removable and retryable; rejected files retain draft/other files. Uncertain delivery retains context, disables sending until Reload and never replays. Expired/used receipts require explicit removal/reattachment. Stop COM to clear transient receipts without deleting gateway history. No cross-session/profile adoption is allowed.

### TC-017: Bounded attachment transport and link-composer regression
- Purpose / journey / requirements: CUJ-011 / FR-031–034. Prove real parser and HTTP trust boundaries plus shipped-controller state transitions at the smallest reliable layers.
- Level / automation: integration and unit; [TC-017.test.js](tests/TC-017.test.js), named parser/validation/capacity/HTTP/history/link/controller cases; synthetic builders in [media-fixtures.js](tests/media-fixtures.js), existing [chat harness](tests/chat-harness.js).
- Preconditions / fixtures: Node >=22.13, installed pinned dependencies, isolated loopback gateway with synthetic key; initial in-memory receipt/turn stores empty. Minimal genuine PDF/DOCX builders and Sharp-generated PNG/JPEG/WebP contain synthetic content; no real profiles/tokens or files are read.
- Given: ready canonical chat and selected synthetic file. When: upload then submit its receipt. Then: exactly one supported Hermes text/image turn is accepted; receipt ownership, single-use and bounds apply before upstream side effects.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-017.test.js`; every named test exits successfully. Extract exact synthetic PDF/DOCX text, decode all three image formats, reject invalid type/signature/corruption/UTF-8/JSON/empty/oversized/archive-declared bomb/external relationships; preserve 128-KiB text via parts <=60000 characters. Two held uploads reject a third; 32 retained receipts reject another. Aggregate images over two MiB reject before consumption. Real COM enforces Origin, MIME, session/key binding, 201 receipt and 202 turn; replay returns 400 and no second gateway request. Two image-heavy history pages preserve all fifty ordered IDs with no data URLs. Link unit case preserves selected surrounding text and caret; unsafe/credential-bearing/overlength links reject. Actual controller blocks Enter while uploading, sends attachment-only once, retains uncertainty, handles removal before upload completion and keeps draft after rejection; editor restores saved caret/focus.
- Variants / negative cases: In TC-017, lose the reply stream after acceptance and reload an empty history. Require a visible warning, no replay with the original receipt, and exactly one submission after deliberate removal and replacement. Also reject the upload batch before admission and preserve the draft. Server expiry uses injected clock; rotation and foreign session cannot consume receipts; malformed and duplicate receipt IDs never call Hermes. Browser disconnect/retry is covered by existing TC-012 turn semantics plus TC-018 browser procedure. Restart removes transient receipts by construction; no persistence files are created. Missing gateway credentials retain existing TC-009 coverage. Concurrent parsing and process deadline/memory stress are bounded implementation controls; no claim of an operating-system RSS hard limit.
- Cleanup: registered teardown closes COM/gateway sockets and worker children; receipt stores close, no filesystem artifacts or remote side effects remain.
- Pass evidence: complete Node TAP/log with zero failures/skips and focused RED/GREEN mutation for unsafe links; parser fixture failures must be assertion failures, not missing-dependency skips.
- Regression: the named image-projection case covers ordinary numeric/string/object/typed-text/malformed JSON strings and actual ordinary arrays unchanged, plus mixed native image/text/unknown objects/scalars retaining every non-image field and no data URL. Capture assertion RED on `[1,2]`, then GREEN after correction; image-heavy chronological paging remains covered independently.

### Composer presentation refinement
- FR-039: The existing composer presents one softly bordered rounded card with a readable growing prompt, single-row layout with a 44px Message options disclosure and a distinct 44px Send action. The redundant static Hermes footer label is omitted. In the ready empty state with no optional context, the textarea fits one line and the entire form is at most 72 CSS pixels tall at 1280×900, 390×844 and 320×740. Optional context does not reserve an empty row. Supported file limits expand in the bounded context scroller; the disclosure reports its expanded state and Escape closes it and restores its focus. Attachment chips and the link editor remain in that scroller; footer actions remain reachable at 320px with four long filenames and a maximum-height draft. Preserve FR-038 growth/shrink sizing, Enter/Shift+Enter, focus, pending/uncertain states and all upload/link/stream contracts. The existing Model provider button remains available inside Message options. Governing visual contract: UI-AC-16 in [ui-brief](design/ui-brief.md).
- Coverage: FR-039 → CUJ-008 / CUJ-011 / CUJ-012 → TC-010 existing controller regressions, TC-037 automated compact/grow/clear/context geometry, TC-018 and TC-020 rendered procedures. At 1280×800, 390×844 and 320×844, capture empty, focused draft, wrapped/multiline capped draft, ready/disabled send, four long selected filenames, open Supported files, URL validation and streaming states. Assert no page overflow, 44px non-overlapping actions, visible focus, footer reachability and unchanged left tabs/Preview. Expand/collapse Supported files by keyboard, insert/cancel a link and remove a file. Repeat at 200% text. Use synthetic data; cleanup closes owned fixtures. A screenshot or this written procedure is not a pass; independent rendered evidence remains required.

### TC-018: Rendered attachment and link journey
- Purpose / journey / requirements: CUJ-011 / FR-031–034. Verify the irreducible browser-native picker, focus, layout and actual rendered hyperlinks; do not duplicate parser-format permutations already automated below the UI.
- Level / automation: manual; fresh QA executor uses actual Chrome and a real isolated COM server with a contract-tested synthetic Hermes gateway. Live default Hermes compatibility is separate authorized provider evidence.
- Preconditions / fixtures: test-owned TXT/PDF/DOCX and genuine PNG outside the repository; canonical synthetic `nedcom-main`; empty receipt store. Desktop1280×800, mobile390×844 and320px; public/Hub URL where available uses isolated test sessions, never arbitrary existing user conversations.
- Given: ready chat with draft text. When: Attach file, choose image/document, add a labeled HTTPS link and send. Then: ready/removal chips are keyboard/touch reachable, exactly one supported turn reaches gateway, confirmation clears context, persisted history shows human-readable attachment text and safe clickable links.
- Steps and assertions: choose representative image and document through native picker; inspect pending disabled Send and ready chip; remove and reselect; insert link at an interior caret, cancel another editor and reject `javascript:`, credential URL and malformed URL without draft change. Paste an HTTP(S) URL; confirm actual user anchor href and no COM URL-fetch network requests. Send once (including attachment-only Enter); confirm upstream parts and persisted user/assistant content, focus restoration and no duplicate send. Hold/fail upload and turn separately; preserve text before acknowledgement and attachment chips for recovery, no replay, Reload recovers and used receipt rejection gives actionable reattach guidance. Reload a long image-heavy page; retain stable fifty-row paging with no base64/remote image request. Capture desktop/mobile/320px, 44px targets, keyboard order and no horizontal overflow.
- Variants / negative cases: unsupported/oversized files produce inline actionable errors and preserve other context; fixture gateway offline, removed uploading chip and navigation must not adopt stale receipts. Browser/server restart loses receipt tracking only; no transcript deletion or cancellation guarantee. Auth failures follow existing Hub/public perimeter cases; no bypass or real credential exposure.
- Cleanup: stop test-owned browser/servers/tunnels, remove only owned synthetic sessions, freeze redacted screenshots/network observations/report manifest outside repository.
- Pass evidence: fresh independent QA report with exact source identity and artifact hashes, subsequently approved by independent evidence audit; written procedure alone is NOT RUN.

| Requirement | Journey | Test cases | Automated test / manual procedure |
| --- | --- | --- | --- |
| FR-031–032 | CUJ-011 | TC-017, TC-018 | Real parser, receipt/HTTP/history named cases; rendered picker/send procedure |
| FR-033–034 | CUJ-011 | TC-017, TC-018 | Actual-controller and link unit cases; browser focus/anchor/geometry procedure |

Attachment/link implementation is present; TC-018 browser acceptance is recorded separately from automated tests.

### Progressive assistant replies (planned until acceptance)
- FR-035: Accepted chat turns consume the local Hermes session SSE endpoint in a background job. After the existing HTTP202 acceptance, the browser opens one GET `/api/chat/sessions/:session/turns/:turn/events` HTTP response with `text/event-stream` and consumes incremental bytes with a UTF-8 response-body reader; it does not poll status. The server flushes headers immediately, emits cursor-validated delta frames of at most16384 UTF-16 characters, batches notifications at50ms, and sends comment heartbeats at most10seconds apart while writable. A successful terminal frame follows all retained prose and contains the authoritative final response. Final-only responses are not simulated as token streams. Public Hermes assistant commentary appears as interim prose while the turn is pending. Commentary already sent as deltas is not repeated, and the provider’s final response remains authoritative. At most four subscribers per turn and64 overall are admitted; excess receives429 before streaming headers. A backpressured subscriber waits for drain without a per-subscriber prose queue. Disconnect releases only that subscriber, never cancels/replays the accepted job. The existing status GET remains compatible, including its optional bounded legacy wait, but is not used by the browser. Transient disconnects retry only the accepted turn’s event GET with bounded backoff. Malformed or unresolved streams require explicit Reload without resubmission. A confirmed terminal reply remains visible and sendable if transient history reads exhaust retries. Incremental prose and authoritative final content are each bounded to4MiB and expire with the turn.
- FR-036: A pending turn renders one incrementally updated, literal assistant bubble before completion; completed history uses the existing sanitized Markdown renderer. A reader following the bottom follows new prose; a reader scrolled away keeps their reading position. At most 200 transcript articles remain mounted, and busy/attachment/draft/Enter/focus safeguards remain intact.
- FR-037: Streaming validates upstream session, run, message and distinct positive sequence identities; it requires successful assistant completion, run completion and done. Browser framing validates contiguous cursors, accepting turn/session identity, bounded frames and a successful terminal response, including UTF-8 and EOF integrity. Raw runtime metadata, reasoning, tool arguments/previews and upstream errors never reach the browser. Stream wire/text/frame/line and retained-turn limits bound memory. Session and gateway-credential context isolate every subscription. Restart/credential rotation and failed streaming retain the explicit Reload/no-replay semantics.

### CUJ-012: Read an assistant reply while it is being produced
Actor: chat user. Critical because long replies must become useful before provider completion over one continuously streamed HTTP response. Prerequisites: ready canonical chat, authenticated local Hermes with session streaming. Starting state: loaded history and draft/optional ready attachments. Submit once; observe early assistant prose while the run is pending; scroll away and back; observe terminal reply rendered as safe Markdown. Success: one delivery, one live bubble and persisted final history. On stream/provider failure keep the draft and require Reload; do not automatically resubmit. Cleanup removes only test-owned synthetic sessions and processes.

### TC-019: Streaming protocol and actual-controller regression
- Purpose / journey / requirements: CUJ-012 / FR-035–037.
- Level / automation: unit and HTTP/client integration; [TC-019.test.js](tests/TC-019.test.js), shared synthetic SSE fixture in [stream-fixtures.js](tests/stream-fixtures.js).
- Preconditions / fixtures: installed Node dependencies; isolated synthetic gateway/key and empty turns; fragmented UTF-8/CRLF SSE fixtures, no real credentials/history.
- Given: an accepted turn. When: incremental chunks, tool metadata and terminal events arrive. Then: pending prose arrives before completion, bounded cursor pages preserve exact prose, and only a complete validated run becomes completed.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-019.test.js`; assert fragmented Unicode and multiline fields, reordered distinct sequence IDs, sanitized metadata, session/run/message mismatch, duplicate sequence, partial/interrupted/error/EOF/missing terminal/oversized input rejection. HTTP assertions prove immediate202, flushed `text/event-stream` headers before prose, delta bytes before upstream completion, exact stream path/body, no fallback/replay, session isolation, completion and cleanup. Reader cases split every UTF-8 byte and reject invalid cursors, identities, terminal/EOF and encoding. Backpressure tests hold writes, resume from the retained cursor on drain, and release subscriber/listeners on disconnect without canceling accepted work. Legacy status/wait regression remains separately covered for compatibility. Shipped-controller tests prove one events request, no status polling, one live bubble, reader preservation, final history/focus and recovery without draft duplication or replay.
- Variants / negative cases: unsupported MIME/endpoint fail; invalid/forward cursor returns400; stream shutdown aborts owned work. Existing TC-012 owns capacity/expiry, TC-017 owns attachment validation and TC-010 owns paging integrity; migrate their successful fixture turns to SSE without weakening assertions.
- Cleanup: registered teardown closes test-owned COM/gateway listeners and aborts pending jobs; no persistence files.
- Pass evidence: named assertions and a deliberate protocol/controller RED-to-GREEN probe; written cases alone are NOT RUN.

### TC-020: Rendered progressive reply acceptance
- Purpose / journey / requirements: CUJ-012 / FR-035–037.
- Level / automation: manual; fresh browser QA executor using actual COM and synthetic streaming gateway, then independent evidence audit.
- Preconditions / fixtures: desktop1280×800, mobile390×844/320px; synthetic long history and delayed SSE response with hostile markup. Actual public/Hub URL where available; live Hermes provider proof separately authorized.
- Given: ready chat and a pending stream. When: first and later prose chunks arrive before done. Then: one live literal bubble updates visibly before completion; final persisted reply renders sanitized Markdown, never raw executable markup/tool secrets.
- Steps and assertions: submit text plus representative ready attachment/link; hold upstream completion beyond130seconds while one HTTP SSE response stays open and heartbeats pass through the Hub; capture response headers, incremental network bytes, early visible prose and pending server status, with zero browser status polls. Scroll up during another chunk and assert stable anchor; return bottom and finish; assert one persisted reply, no duplicate POST, focus restoration and no horizontal overflow at320px. Include one short actual-provider reply and one multi-second actual-provider reply in isolated owned sessions: measure first visible prose before completion when provider deltas precede finalization, and distinguish genuine final-only responses from missed deltas. Do not manufacture a typing animation. Disconnect the browser HTTP stream; verify retained draft, incomplete state and explicit Reload without replay, while accepted upstream work survives. Check reduced motion and200-article cap.
- Variants / negative cases: unsupported stream and partial/error terminal remain failed; do not call a synthetic-provider pass live-model compatibility. Server restart loses pending-job tracking, not transcript history; inspect history before resending.
- Cleanup: close only owned browser/server/tunnel and sessions; freeze redacted report/screenshots/network artifacts outside repository.
- Pass evidence: exact-source QA report and checksummed artifacts independently audited. Pending until executed.

| Requirement | Journey | Test cases | Evidence |
| --- | --- | --- | --- |
| FR-035–037 | CUJ-012 | TC-019, TC-020 | Protocol/HTTP/controller assertions and independent rendered acceptance |

## Open questions and coverage gaps

### Readable conversation content
- FR-022: Assistant prose renders sanitized Markdown; user prose remains literal text. Assistant rendering uses pinned, locally served Marked and DOMPurify. Raw HTML, embedded media, forms, scripts and non-HTTP(S) links never execute or load remote resources. FR-041 supersedes the original expandable-tool/raw-data design: tool and unknown structured assistant blocks are hidden, while conversational prose is preserved. There is no per-part 64-KiB Markdown bypass; existing transport/message bounds remain. Existing paging/window and send recovery remain unchanged. Message actions copy conversational prose only after explicit activation and show visible/live Copied or failure feedback. The historical visual reference is [message rendering](design/message-rendering.md), UI-AC-10–13; newer requirements govern superseded behavior.
### TC-013: Readable structured content and safe Markdown
- Journey / requirements: CUJ-008 / FR-022.
- Level / automation: unit and HTTP integration [tests/TC-013.test.js](tests/TC-013.test.js); real-browser sanitizer acceptance separately recorded.
- Preconditions / fixtures: synthetic mixed text/tool blocks, JSON strings/objects, Markdown code/links and hostile HTML; no real conversations or credentials.
- Given: structured Hermes messages; When rendered; Then conversational prose stays visible while tool calls/results and unknown structured assistant content remain hidden, without empty tool bubbles. JSON code examples in conversational prose remain Markdown code.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-013.test.js`; verify text normalization, literal user text, hidden tool/unknown assistant payloads, preserved long conversational prose within existing transport/message limits, explicit clipboard action/success/failure, and library MIME/CSP. In Chrome load actual modules and assert sanitized assistant headings/lists/code, hidden tool content, HTTP(S) links, no executable HTML/unsafe URLs/media/network effects, no overflow at 320px and preserved automatic history navigation. No per-part 64-KiB Markdown fallback or expandable-tool assertion applies.
- Variants / negative cases: null/unknown blocks, malformed JSON, multiple tools, oversized payload and hostile HTML/URL/DOM-clobber payloads. No additional persistence or mutation.
- Cleanup: close temporary listeners/browser and remove only owned fixtures. Pass evidence: named assertions plus independent browser report; VM tests do not certify sanitization.
- Coverage: FR-022 → CUJ-008 → TC-013.
- Boundary acceptance: long conversational prose remains visible while separate tool_calls and tool-role payloads remain hidden under FR-041; there is no 64-KiB Markdown bypass. Wide tables retain unbroken readable headers and scroll inside the transcript at 320/390px, never widening the page. TC-013 proves combined-content normalization and hidden tool payloads; browser acceptance owns sanitizer behavior and table geometry.

### Public tunnel opt-in
- FR-016: `ned com --public` exposes authenticated NED COM through a temporary cloudflared quick tunnel. Knowing its URL grants no API authority. Print that instance authentication is required; the browser authenticates with the instance key. Normal `ned com` remains loopback-only; Hermes credentials stay server-side. `NED_CLOUDFLARED_BIN` optionally selects the installed binary. Missing binary, startup failure/deadline or tunnel exit closes owned resources and exits nonzero. Ctrl+C/SIGTERM closes the owned tunnel and listeners. No login protection on unrelated tunnels is modified.
- FR-017: The tunnel bridge remains unavailable before the provider URL is discovered; afterwards only the exact generated HTTPS `*.trycloudflare.com` Host and absent or exact matching Origin are accepted. Accepted Origin/Host are translated to the local COM origin; arbitrary foreign-origin mutations remain forbidden. Proxy inactivity timeout is 610 seconds, not a guarantee that the external provider permits equally long requests.
### CUJ-009: Test COM from another machine
Actor: authenticated instance owner requesting remote access; prerequisite: installed cloudflared and running local Hermes. Starting state: no public COM listener. Run `ned com --public`, open the printed public HTTPS URL, authenticate, read/create/send a test session, stop with Ctrl+C. Success: unauthenticated API access is denied and authenticated access works without exposing keys in URLs or logs and owned resources close on exit. On provider failure restart explicitly; no automatic message replay. Non-goals: permanent hosting, authentication removal from existing deployments, bypassing provider request limits.
### TC-011: Opt-in public bridge and CLI lifecycle
- Journey / requirements: CUJ-009 / FR-016–017.
- Level / automation: focused HTTP/process-boundary integration and CLI unit tests; [tests/TC-011.test.js](tests/TC-011.test.js).
- Preconditions / fixtures: synthetic loopback HTTP target and injected child-process streams, no external network/authentication or persisted state.
- Given: a newly started public bridge; When provider URL is pending, then traffic returns 503 and never reaches target. When valid URL is emitted and matching Host/Origin submitted, then target receives exact local Host/Origin and returns 200.
- Steps and assertions: `node --test docs/features/communicator/tests/TC-011.test.js`; assert foreign Host/Origin return 403 with no upstream side effect, child startup errors reject, explicit `--public` announces required authentication and prints the public URL and invokes tunnel exactly once, ordinary startup never invokes it, and signal cleanup removes listeners/closes tunnel.
- Variants / negative cases: missing dependency fails closed; local no-Origin reads remain supported by existing TC-004. Provider authentication is deliberately absent by operator opt-in. Provider timeout and actual public browser accessibility need live acceptance; synthetic tests do not certify them.
- Cleanup: close all fixture listeners/owned child streams; no production profile touched.
- Pass evidence: named automated assertions plus separately retained public-URL QA report; mapping FR-016/017 → CUJ-009 → TC-011.

Skeleton TC-001/002/003 acceptance landed in PR #120. TC-004 CLI tests pass locally; final candidate gates, printed-URL browser evidence and independent review remain pending. TC-005/006 are implemented and pass focused checks, including live WAL/SHM coordination, independent CLI registration, readonly preservation and bounded preview/config trust boundaries. #116 TC-003 browser evidence and exact-candidate independent review remain pending; automated results do not establish browser acceptance. Artifact formats/limits/enumeration and readonly task adapter remain future gaps; preview contract is frozen in TECH_SPEC. Add future TC headings with executable tests/manual procedure; no phantom automated paths. Planned browser interfaces are not certification.

### Preview workspace verification extension (TC-006 / FR-014)
- Given a selected project, when Goals or Artifacts is selected in the left tablist, then its panel replaces Chat in the left pane while Preview retains its availability state; no right pane appears. Repeating the active tab leaves it selected. Chat draft and transcript nodes survive all tab switches.
- Given no project, Goals and Artifacts remain selectable and explain project selection. Arrow keys wrap through tabs; Home/End select boundary tabs and move focus. Hidden panels are inert.
- Given a viewport below 768px, Preview is initially shown. The left-pane switch restores its last selected tab; Preview hides the left workspace. Desktop crossing shows the left selected panel and Preview together. Focus never remains in a newly hidden workspace.
- Given Preview Retry resolves, focus moves to the result only if the user has not deliberately focused another control.
- Automated evidence: TC-006 controller assertions and existing HEAD/URL checks. Manual evidence: desktop and mobile captures with selected Goals/Artifacts/Chat; tab draft retention and keyboard navigation. Cleanup: harness has no persistent state; integration fixtures close owned servers and remove owned files.

## Persistent diagnostic logs
- FR-047: COM writes timestamped JSON lifecycle records to `~/.ned/logs/com-<pid>.jsonl`, prints its location, and records startup, listening, Hub status, shutdown signals, failures and exit. Fixed-session, history and turn-stream request diagnostics retain only allowlisted phase, HTTP status (zero when absent), bounded elapsed milliseconds, known error type/network code and optional reused-socket flag; the Debug event list shows the same privacy-safe browser request outcome. Failed browser responses are read up to 1024 bytes, cancelling overflow, and classified into a fixed enum for known Hub/HTML gateway failures or other; raw failure text is never retained in diagnostics. No request IDs, URLs, headers, bodies, transcript text or provider credentials are retained in request diagnostics. Logs exclude credentials, request bodies and chat content; lifecycle failures retain error type/code and stack frames without error messages. Private directory/file modes are 0700/0600. Each process retains at most four 1 MiB files; older process logs are retained for investigation. Unsafe log paths fail closed before serving. Logging write failures warn once without changing application failure semantics. SIGKILL, power loss and OS termination cannot produce a final record; the last record remains evidence only.
### CUJ-015: Diagnose a stopped COM
Operator starts COM, notes the printed log path, then inspects it after an exit. Startup and Hub status survive terminal closure; controlled exits identify their signal and failures preserve safe diagnostics. Missing final records do not establish a cause.
### TC-030: Persistent private lifecycle diagnostics
- Journey / requirements: CUJ-015 / FR-047.
- Level / automation: integration; [tests/TC-030.test.js](tests/TC-030.test.js).
- Preconditions / fixtures: isolated temporary home, synthetic errors and credentials, no live Hub.
- Given: an isolated COM launch.
- When: startup succeeds, a signal arrives, or startup throws.
- Then: JSON records identify the lifecycle and failure code without the synthetic secret; modes are private, rotation is bounded and symbolic-link paths are rejected.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-030.test.js`; verify persisted JSON after close, permissions, rotation and path rejection. No chat/provider content is logged.
- Variants / negative cases: unwritable storage fails startup; runtime write failure warns once; fatal monitor preserves default crash semantics. SIGKILL/power loss cannot be trapped.
- Cleanup: remove only temporary test-owned homes and listeners.
- Pass evidence: named automated assertions; live startup log readback recorded separately.
| Requirement | Journey | Test cases | Automated test |
| --- | --- | --- | --- |
| FR-047 | CUJ-015 | TC-030 | tests/TC-030.test.js |

## Project work tracking
- FR-048 (historical picker behavior, superseded by FR-072): Project picker options show project names only, never filesystem paths; values remain stable project IDs. On initial connection select the registered project with the highest persisted task/issue event sequence. On each newer task/issue event automatically select its project and refresh its work. A manual selection remains until a newer event; heartbeats, goal-only updates and reconnects with the same sequence do not reset it. Project inventory updates live; chat session, draft and selected left tab remain unchanged. Failure keeps the current project and offers automatic SSE reconnection.
- FR-049: Goals displays read-only goals/subgoals and tasks/issues from the selected project only, nested by parent ID under the selected project heading. Standalone tasks appear directly under that project. Show title, kind and derived status only; render text literally. Refresh after task or goal events. Unknown projects return404, database failure503; no filesystem root access is needed. Cap each response at5000 items and fail visibly when exceeded; never silently truncate or flatten corrupt parents/cycles. Artifacts continues its explicit unavailable state; artifact filesystem browsing remains outside this enhancement.
### CUJ-016: Follow NED work across projects
Actor: operator. Start with registered projects and persisted work. Open COM, observe latest task project, select Goals, inspect nested hierarchy. Select another project manually; unchanged events retain it. A later task update switches to its project while preserving the selected tab and chat draft. Goal-only updates refresh content without switching. Lost connection retains content until reconnected.
### TC-031: Scoped hierarchy and automatic project following
- Journey / requirements: CUJ-016 / FR-048–049.
- Level / automation: unit and HTTP integration; [tests/TC-031.test.js](tests/TC-031.test.js); rendered desktop/mobile manual readback.
- Preconditions / fixtures: isolated SQLite registry with two projects, nested goals/tasks, synthetic event actors and descriptions.
- Given: project A and B contain distinct work and task events.
- When: read workspace selection and A's work; publish a later B task event; manually select A between events.
- Then: latest event selects B; A's hierarchy contains only A's records; repeated sequence preserves manual A; B's newer sequence switches B; goal updates only refresh. Descriptions/actors remain absent and HTML titles remain literal text.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-031.test.js`; verify latest sequence, parent IDs, status, cross-project isolation, HTTP404/503, and selection policy. In actual COM choose Goals, inspect hierarchy, change project and compare Artifacts unavailable state. Capture desktop/mobile screenshots outside the repository.
- Variants / negative cases: empty registry/work, missing database/project, malformed hierarchy, stale responses and removed project; no filesystem writes or task mutations by browsing.
- Cleanup: close fixture servers/readers and remove temporary database directories; browser navigation changes no saved tasks.
- Pass evidence: automated assertions plus live browser evidence; no artifact browsing claim.
| Requirement | Journey | Test cases | Automated / manual reference |
| --- | --- | --- | --- |
| FR-048–049 | CUJ-016 | TC-031 | tests/TC-031.test.js and rendered readback |

## Optional debug pane
- FR-050: A top-right `Debug` toggle opens a default-closed right diagnostics pane without changing the chat session, draft or selected workspace. At widths >=1100px reserve 300px and maintain the chat/Preview minimum widths; below1100px use a modal right sheet, inert covered content and native focus containment. Close and Escape restore toggle focus; closed content is hidden and inert. Resizing across the breakpoint preserves open state.
- FR-051: Diagnostics display content-free COM health and chat request/SSE lifecycle states with timestamps and at most40 recent events. Only fixed allowlisted labels are rendered; never expose messages, tool calls, arguments, raw errors, URLs, session/turn IDs or credentials. Probe `/api/health` once per opening with a bounded timeout, not background polling. Clear removes recent events only. Opening/closing never replays, cancels or starts a chat turn.
### CUJ-017: Inspect chat delivery without cluttering the conversation
Actor: operator diagnosing streaming. Start in either Chat or Preview, optionally with a draft or running turn. Open Debug, read COM health and current chat state, then close and continue. Failed health is explicitly unavailable. A hidden pane continues retaining bounded content-free lifecycle events; no private transcript or network body appears.
### TC-032: Debug controller and privacy boundary
- Journey / requirements: CUJ-017 / FR-050–051.
- Level / automation: unit/controller; [tests/TC-032.test.js](tests/TC-032.test.js).
- Preconditions / fixtures: synthetic DOM/event targets, deferred health probe, malicious diagnostic payload, no real credentials/network.
- Given: a closed pane and a chat lifecycle emitter.
- When: toggle, clear, close, Escape and breakpoint transitions occur; health resolves after closure; more than40 events arrive.
- Then: correct hidden/inert/expanded/modal states, focus restoration and reserved width; stale health is ignored; only allowlisted labels survive and exactly40 events remain.
- Steps and assertions: `node --test docs/features/communicator/tests/TC-032.test.js`; exercise the mounted controller and recorder, including disposal and rejected/failed health.
- Variants / negative cases: unknown events and secret fields ignored; repeated opening creates no chat requests; unavailable health remains explicit; no persistence of diagnostics. Authentication remains the enclosing COM origin's policy.
- Cleanup: dispose listeners and remove synthetic fixtures.
- Pass evidence: named automated assertions; geometry/modal browser evidence is separate TC-033.
### TC-033: Rendered debug disclosure and responsive focus
- Journey / requirements: CUJ-017 / FR-050–051.
- Level / automation: manual; actual Chrome COM with synthetic gateway.
- Preconditions / fixtures: real COM shell, synthetic chat, desktop1280×800 and mobile390×844/320px; optional long draft, no private content.
- Given: Debug closed, Chat/Preview and resizing work.
- When: open the top-right Debug button, inspect health, send a synthetic streamed reply, clear, close using Close/Escape; repeat below1100px and transition the breakpoint while open.
- Then: desktop300px pane is alongside Preview without horizontal overflow; narrow modal has reachable44px controls, focus containment, inert background and exact focus return. Chat draft/session survives, stream events appear without content, closed pane is absent from tab order. At200% text all controls reflow and remain reachable.
- Steps and assertions: capture closed/open desktop/mobile states, keyboard focus/modal semantics,320px/200% text geometry; verify one health request per opening and no extra chat request on pane actions.
- Variants / negative cases: health503/unavailable, no chat session yet, streaming completion and interrupted failure; hide/reopen retains <=40 safe events. No external-provider credentials needed.
- Cleanup: stop fixture server/browser; preserve redacted evidence outside repository.
- Pass evidence: screenshots, geometry/network assertions and audited QA report; written case alone is not a pass.
| Requirement | Journey | Test cases | Automated / manual reference |
| --- | --- | --- | --- |
| FR-050–051 | CUJ-017 | TC-032–033 | tests/TC-032.test.js; TC-033 procedure |

## Compact execution plan and contextual chat
- FR-052: Goals hides done tasks and empty done branches by default; a Show completed checkbox reveals them without modifying saved work. Show active/remaining/completed counts, compact status rows and project hierarchy. Order unfinished work using prerequisite-before-dependent edges, then in-progress first, numeric priority ascending, creation order and ID ties. Preserve parent nesting; reopen a goal branch when needed to keep tasks in true prerequisite order across goals; repeat goal headers rather than move a dependent ahead of its prerequisite. There is no stored manual execution order. Invalid dependency cycles fail visibly. Keep required ancestors of unfinished tasks even when the ancestor is done.
- FR-131: Reply on a saved user or NED text message focuses the composer and previews a removable quote. A new Reply replaces the previous target without changing draft text, attachments or separate task references. Send the selected visible excerpt (up to 240 characters, labeled NED or User) as a plain-text quotation with that turn, including queued turns. Do not quote tool cards, hidden markup or prior reply headers. Show the quote in history. Before sending or queuing, warn if the combined text exceeds 8,000 UTF-16 units and preserve the draft. Clear selection on session reset. Goal and task replies keep their server-resolved references (FR-053).
- FR-053: Clicking a task/goal stages a removable reference pill in the fixed chat composer and opens Chat without sending or changing draft. Scope identity by projectId+itemId; deduplicate, at most8; preserve pills across project switches and send failures, clear after confirmed success. Busy/uncertain sends lock changes. User sends text with optional references (reference-only messages allowed). Server resolves IDs from the same readonly NED registry, rejects missing/unknown/extra fields or oversized references before forwarding, and includes authoritative project path, work title/type/status and IDs in a bounded clearly labeled context block. Do not trust client titles or execute reference content as instructions. Stale references return400 invalid_reference, retain draft/pills and allow correction. Normal attachment-only/text sends remain compatible.
### CUJ-018: Discuss the next task
Operator opens Goals, sees compact unfinished plan, optionally shows completed work, clicks a task, reviews/removes its pill and sends a related message in the existing chat. Project navigation retains staged reference identity. Accepted replies clear pills; failed sends preserve them without automatic replay.
### TC-034: Compact ordered plan and task-reference composer
- CUJ-018 / FR-131 extension. Given the synthetic Chat fixture with “Check the layout” and “Two mockups are ready”, when the user selects, replaces and removes Reply, then the draft survives and no turn starts. Send a reply, queue another to a different target and finish both turns. Check the gateway receives each quote exactly once and history shows it after reload. Run TC-034 on desktop and mobile with the fixture teardown. TC-064 and TC-068 cover goal and task Reply including draft retention and reset.
- Journey / requirements: CUJ-018 / FR-052–053.
- Level / automation: unit/client and HTTP integration; [tests/TC-034.test.js](tests/TC-034.test.js). Real browser desktop/mobile acceptance separately captured.
- Preconditions / fixtures: isolated two-project database; goal with done/working/ready/dependent children, duplicate task IDs across projects; synthetic gateway.
- Given: saved work with priorities and prerequisite links.
- When: render default/completed plan, click work, remove a pill, switch project, send or fail a referenced message.
- Then: done tasks hidden unless opted in; ancestors/nesting remain; dependencies precede dependent work; compact readable rows stage deduplicated scope-correct pills without sending. Server uses authoritative titles/path, rejects missing/forged references without upstream side effects, and keeps normal send contracts.
- Steps and assertions: `node --test docs/features/communicator/tests/TC-034.test.js`; assert ordering/filtering/pills, server resolution and rejection; run COM/chat regression. In Chrome select Goals, toggle Show completed, click task and verify Chat/pill/draft; remove pill; verify320px reflow.
- Variants / negative cases: empty/all done work, corrupt dependency cycle, duplicate/more than8/unknown references, cross-project same ID, pending/uncertain sends and stale response. No task state is mutated by browsing/reference selection.
- Cleanup: close fixtures and remove temporary DBs; clear staged browser draft/pills without sending to live model.
- Pass evidence: named automated assertions plus screenshots and independent review; public Muse screenshot is the benchmark source.
| Requirement | Journey | Test cases | Automated / manual reference |
| --- | --- | --- | --- |
| FR-052–053, FR-131 | CUJ-018 | TC-034 | tests/TC-034.test.js + rendered acceptance |

## Persistent bottom composer
- FR-054: The Chat composer remains at the bottom of its visible workspace while users scroll earlier messages. Only the transcript scrolls for history; neither the document nor the chat pane scrolls the draft or Send control away. Preserve the same draft/session DOM on mobile switches, pane resizing and streaming updates. Bound optional references and media/link context within scrollable regions so long drafts, eight references and four files do not push the input or Send outside the viewport. Multiline drafts retain their existing growth cap and internal scrolling. This supersedes earlier empty-state floating-composer geometry.

### CUJ-019: Reply while reading earlier messages
Actor: chat user. This repeat-use journey is critical because reading history must not require returning to the latest message to compose a reply. Start with the Chat tab visible and a long conversation. Scroll earlier messages, enter a multiline draft, optionally stage references/files, then continue reading. Success: the input and Send remain reachable at the workspace bottom while history scrolls independently. Recovery: hide/show Chat or resize the pane without losing the draft or references; a streaming reply must not force a reader back to the bottom.

### TC-035: Rendered bottom-composer containment
- Journey / requirements: CUJ-019 / FR-054.
- Level / automation: manual; real-browser rendered procedure. CSS geometry cannot be established by the simulated DOM controller tests.
- Preconditions / fixtures: local COM with an isolated synthetic gateway serving 120 alternating user/assistant messages, each with twelve repeated paragraphs; no real conversation or provider credentials. Start with no draft, references or files. Use Chrome at 1280×800, 390×844 and 320×640.
- Given: Chat displays overflowing history.
- When: scroll the transcript to earlier messages using a wheel, then enter a draft and resize the workspace.
- Then: transcript scrollTop changes, document and outer workspace scrollTop stay zero, and input/Send remain within the viewport at the same bottom position (within 2px before/after history scrolling).
- Steps and assertions: (1) At each named viewport select Chat if mobile, record input/Send and transcript rectangles, wheel over history and compare. Assert zero horizontal/document overflow. (2) At 320×480 stage eight long synthetic task references, four TXT files containing `Synthetic upload only.`, and a 60-line draft. Expand Supported files, open Add link, access its fields/cancel and remove a file/reference; input and Send stay within the viewport and optional content scrolls rather than overflowing the form. (3) Repeat at 320×640 with CSS text size doubled; identify this as text enlargement, not native browser zoom. (4) While viewing earlier history receive two controlled SSE deltas and final completion; preserve the reader's transcript position and composer position. (5) With references/files/editor cleared, at desktop and 390×640 grow the draft past its cap, then clear it; verify visible growth/shrinkage and internal scrolling with no outer scrolling. At 390×480 repeat the long draft and clearing with Latest/status visible: available-height compression to the existing 34px minimum is allowed, but internal scrolling, viewport containment and the dock's bottom position must hold. Textarea baseline may change during its own layout growth; history scrolling and streaming must not move it.
- Variants / negative cases: empty history also uses the bottom dock; hidden Chat restoration and horizontal pane resizing preserve draft nodes and reflow. No new send/authentication behavior is introduced; existing transport tests own failures and isolation. Network interruption remains existing chat recovery coverage.
- Cleanup: close only the synthetic gateway/COM/browser and remove owned temporary uploads; do not send to the user's gateway or edit real tasks.
- Pass evidence: source-bound browser geometry, interaction observations and desktop/mobile screenshots; independent QA audit. Written cases alone are not a pass.

| Requirement | Journey | Test cases | Automated test / manual procedure |
| --- | --- | --- | --- |
| FR-054 | CUJ-019 | TC-035 | Rendered procedure above; existing TC-010/017/034 retain controller/media/reference regression coverage |

## Mobile conversation clarity
- FR-056 enlarged-text clarification: the draft minimum is the larger of34px and one computed text line plus vertical padding, not a fixed34px floor at all text sizes. Optional activity space may shrink/scroll before the complete typing line is clipped; Send remains reachable.
- FR-055: Mobile opens Chat by default. The single-row header offers Chat, Project, and Debug. Switching panes moves focus to the destination and preserves the draft and project view.
- FR-056: Messages use 16px body text with 1.65 line spacing, distinct author hierarchy and comfortable paragraph spacing. Code and tables scroll within their message rather than widening the page. Preserve literal user text, sanitized assistant Markdown, streaming and bottom-pinned composer.
- FR-057: Use the completion message pattern in both layouts. Put each update at its event time after the initiating user message and before the active reply. Preserve the scroll position of readers who moved up. Keep controls usable with the keyboard open. Activity never reserves space above Chat.
### CUJ-020: Read and navigate a mobile conversation
Actor: mobile user; critical because chat remains the primary usable surface. Start at mobile Chat, open Project, select a workspace view, return to Chat, read long messages and open an inline work update. Unavailable updates never obscure chat.
### TC-036: Mobile navigation and notice lifecycle
- Journey / requirements: CUJ-020 / FR-055–057.
- Level / automation: controller tests in [tests/TC-036.test.js](tests/TC-036.test.js); browser geometry and focus acceptance below.
- Preconditions / fixtures: synthetic projects Alpha/Beta, goal/task snapshots with working/blocked/done statuses; no credentials.
- Given: mobile Chat with an existing draft and selected Alpha.
- When: the user switches panes and activity snapshots arrive.
- Then: pane visibility and focus follow the controls, draft survives, unchanged snapshots produce no duplicate messages, changed snapshots refresh the matching card and Beta never shows Alpha content.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-036.test.js`; browser at 320×568, 390×844 and desktop1280×900 verifies single-row header, pane controls, keyboard navigation, workspace tabs, bottom composer, long Markdown and inline work updates. Repeat at 200% text and reduced motion; no page horizontal overflow or overlapping targets.
- Variants / negative cases: stale project events ignored; malformed/unavailable payload has no raw error exposure; empty hides; repeated identical events do not mutate live content. Resizing restores both panes on desktop. No new provider calls; existing SSE and session ownership unchanged.
- Cleanup: close owned fixture browser/server only.
- Pass evidence: named controller assertions and frozen browser captures; written procedures alone are not a pass.
| Requirement | Journey | Test cases | Evidence |
| --- | --- | --- | --- |
| FR-055–057 | CUJ-020 | TC-036 | Controller tests and rendered acceptance |

## Assembled browser chat regression

### TC-037: First-use browser chat from an absent canonical session
- Journey / requirements: CUJ-008, CUJ-012 / FR-012, FR-020, FR-021, FR-024, FR-035, FR-038, FR-039, FR-054.
- Level / automation: end-to-end; [tests/TC-037.test.js](tests/TC-037.test.js), real Chromium and the actual served application plus COM HTTP adapter; only the unrelated Hermes provider is a deterministic loopback HTTP fixture.
- Purpose: catch browser module/import/startup failures and assembled create → send → HTTP SSE → history reconciliation failures that isolated controller/adapter tests cannot detect.
- Preconditions / fixtures: fresh temporary NED database/home, no Hub or real credentials, no canonical gateway session or history; synthetic `synthetic-browser-key`; viewport 1280×900. Install with `npm ci` and `npx playwright install --with-deps chromium`.
- Given: the fixture returns 404 for the canonical session.
- When: open COM with one synthetic HTTP502 edge response for the fixed-session request, automatically recover without Reload, type `First message from a new chat`, press Enter, observe a held-open partial SSE reply, finish it and reload the browser.
- Then: the input becomes enabled; exactly one canonical session is created and one chat is posted; visible partial text appears before upstream completion; final Markdown renders; the two persisted messages reopen once each; no turn-status polling or browser exceptions occur.
- Steps and assertions: run `npm run test:chat:e2e`; the named test asserts exactly two initial browser fixed-session requests (first edge502, second actualCOM success), empty initial transcript, one create, partial while the upstream response remains open, final strong text, one SSE subscription/no status polling, and unchanged create/send counts after reload.
- Variants / negative cases: absent session is the first-use boundary; retry/draft safety and existing history are TC-038. Real-provider authentication and Hub proxy behavior remain separate live acceptance, not claimed by this credential-free fixture. Missing Chromium fails with installation instructions, never skips.
- Cleanup: teardown closes the owned browser, COM and fake gateway, closes the SQLite connection and removes only the owned temporary home.
- Pass evidence: successful named browser assertions and runtime from the command, separately from live-provider evidence.
- Compact-composer variant: the named rendered-geometry test in the same file measures the ready empty form (at most 120 CSS px), one-line textarea, 44px non-overlapping footer actions and zero page overflow at 1280×900, 390×844 and 320×740. Fill a 60-line synthetic draft and verify growth/internal scrolling; clear it and verify the initial height returns. Upload four synthetic TXT files, open Add link and Supported files, scroll optional context to its fields/help, then close help with Escape; the dock and footer stay within the viewport. The actual browser owns this CSS/flex allocation risk; fake DOM/source assertions cannot establish rendered geometry. Optional `NED_CHAT_SCREENSHOT_DIR` records synthetic before/after acceptance captures outside the repository. Cleanup remains the fixture's browser/server/temp-home teardown.

### TC-038: Existing browser chat, progressive history and safe uncertain-send recovery
- Journey / requirements: CUJ-008, CUJ-012 / FR-012, FR-013, FR-020, FR-035, FR-041.
- Level / automation: end-to-end; [tests/TC-038.test.js](tests/TC-038.test.js), the same real browser/application/HTTP fixture boundary as TC-037.
- Purpose: catch assembled existing-session startup, real Markdown rendering, paging, tool hiding and failed post-send reconciliation without automatic replay.
- Preconditions / fixtures: isolated existing canonical session, 60 stable rows (alternating prose, one tool-only private marker, one long Markdown heading/paragraph), mobile 390×844, no private host state. The fixture retains gateway history across browser reloads.
- Given: a canonical session already exists with more than one history page.
- When: open COM with exactly three initial history503 responses, verify terminal unavailability after three reads, restore history and choose Reload; load older history, return to the bottom, send `Interrupted request`, observe partial SSE then a nonterminal EOF; choose Reload without replay; send `Continue the existing chat`, observe a partial SSE reply, complete it while history reads fail, restore history, choose Jump to latest and reload the page.
- Then: latest 50 raw rows render as 49 conversational articles, older history becomes available, tool text stays hidden, partial text is visible before completion, an interrupted unconfirmed turn disables Send until explicit Reload, a confirmed reply survives history failure with the composer available, and the persisted user/reply each appear once without session recreation.
- Steps and assertions: run `npm run test:chat:e2e`; assert initial failure disables input, explicit recovery; page counts, oldest message, rendered heading, omitted tool marker, held-open partial response; stream EOF keeps acknowledged text out of the composer, disables Send and never replays on Enter; explicit recovery then a second user-initiated send; post-send history failure keeps acknowledged text out of the composer; exactly two user-initiated sends, zero creates, and one persisted final reply after page reload.
- Variants / negative cases: Run seventeen consecutive sends in one cache window. Fail two stream subscriptions and three history reads on the seventeenth. Verify one delivery, draft retention, automatic recovery and one persisted answer. Missing provider auth, malformed stream variants and concurrent writes remain the focused integration cases rather than duplicated browser permutations. No real model is called.
- Cleanup: same owned-resource teardown as TC-037; no host session mutation or browser storage reused.
- Pass evidence: successful named browser assertions; browser errors are captured and must be empty. Neither a written scenario nor a skipped browser is a pass.

Coverage: FR-012/020/021/024 → CUJ-008 → TC-037/038; FR-013/041 → CUJ-008 → TC-038; FR-035 → CUJ-012 → TC-037/038. These two irreducible browser journeys run in the automated spec gate. Broader device/provider matrices remain separately scoped acceptance.

## Compact conversation and immediate send revision
- FR-058: Conversation rows use compact spacing and a small copy glyph without sacrificing a 44px touch target. This supersedes FR-056's paragraph spacing, not its readable 16px text or Markdown safety. The selected-project notice has a colored surface and no visible heading; retain its accessible name, dismissal and update lifecycle.
- FR-059: Scrolling within 80px of the transcript top loads older history automatically, single-flight and without automatic failure loops. Fill a non-scrollable latest or older window automatically, including tool-only pages, for at most 20 older pages per batch; a further upward wheel or PageUp/Home/ArrowUp intent continues bounded loading even if no scroll range exists. Preserve the visible message anchor after final control/layout state, raw page offsets including hidden tool rows, and the 200-row retention cap. Remove Load/Load older/Load newer controls. Show Jump to latest only when viewing an older retained window, new replies are available or history recovery requires it. A failed older request leaves existing messages intact with a compact Retry notice.
- FR-060: Submit immediately clears the input and appends one pending user message before awaiting acknowledgement. Capture draft, attachments and references once; never replay automatically. Rejected input restores the draft and existing selections. When admission is uncertain, keep recoverable text and block another send until reconciliation. If the submitted text is restored to an empty composer, remove its optimistic duplicate from the transcript. If a newer draft or context prevents restoration, retain the original pending message in the transcript. Acknowledged text stays out of the composer even when later streaming or history reads fail. During an active turn Send becomes Stop, which cancels only the accepted turn's owned Hermes run, including a Stop requested before acknowledgement. A completed-turn race must not cancel another run. Preserve HTTP SSE response streaming and distinguish a stopped response from failed delivery.

### CUJ-021: Read and control a compact conversation
Actor: returning chat user. Critical because older messages and ongoing replies must remain accessible without losing a draft. Starting state: canonical chat loaded, at least 60 raw rows. Scroll upward; earlier history appears without a load control or viewport jump. Submit a draft; its user row appears immediately, input clears, Stop replaces Send, and a streamed reply appears. Stop ends that owned response; another send is possible after confirmed terminal state. Failure retains readable history and recoverable draft without duplicate sends.

### TC-039: Compact history, optimistic send and owned Stop
- Journey / requirements: CUJ-021 / FR-058–060.
- Level / automation: unit/controller and HTTP integration; tests/TC-039.test.js. Existing TC-037/038 own irreducible browser first/repeat-use flows.
- Preconditions / fixtures: deterministic loopback Hermes fixture and deferred controller responses; canonical nedcom-main session; 50-row pages including hidden tool rows; no real credentials.
- Given: loaded history and a valid draft.
- When: scroll near top, submit, and Stop before or after acknowledgement.
- Then: one older request preserves anchor and raw offset; draft clears and exactly one pending user row appears immediately; Stop targets only the accepted turn, terminal stop permits new input; stale/mismatched turn or rotated gateway identity cannot cancel a run.
- Steps and assertions: run node --test docs/features/communicator/tests/TC-039.test.js and npm run test:chat:e2e; inspect compact desktop/mobile at 320px and 200% text, readable copy glyph, colored headerless notice and bottom composer.
- Variants / negative cases: repeated scroll is single-flight; all-hidden and short visible pages fill automatically, stop at exhaustion or 20-page batch bound, then resume on upward wheel/keyboard intent without a Load control; history failure retains rows with explicit retry and no timer loop; invalid attachments restore text; uncertain delivery requires reload without replay; HTTP503 before acknowledgement restores an empty draft without a duplicate transcript row, and preserves both distinct messages if a new draft was entered while admission was pending (TC-010); completed cancellation is idempotent; HTTP200 Stop reporting existing completed run does not mark its delayed normal SSE result stopped; failed or mismatched Stop leaves live response processing and preserves newer draft; no active run or wrong context returns a bounded error without upstream cancellation.
- Cleanup: close owned fixture listeners and browser; do not mutate host chat sessions.
- Pass evidence: deterministic assertions, rendered screenshots and separately audited browser report; written procedures alone are not a pass.

Coverage: FR-058–060 → CUJ-021 → TC-039; FR-059/060 browser wiring → TC-037/038. Live Hermes/Hub acceptance is separate from credential-free test coverage.

## Live agent activity
- FR-061: While a submitted turn is pending, show one compact polite activity line in the live reply. Start with `NED is working…`; derive thinking, web search, web browsing, file search, file reading, file updates, and command execution from known upstream event kinds and allowlisted tool names, and show writing when assistant prose starts. Unknown tools use the working status. Tool completion/failure returns to working, never implies the entire response completed. Stop takes precedence until settled; terminal responses clear activity and existing failures retain honest recovery text. Do not simulate activity using timers or reveal tool names, arguments, URLs, reasoning or output text.
- FR-062: Activity travels over the existing browser HTTP SSE response. Clients requesting activity version 2 receive the more specific categories. Earlier clients receive the original categories. Activity is bound to the accepted turn/session, as a closed enum with a monotonically increasing version independent of the prose cursor. Retain only the latest status, coalesce duplicates and obey backpressure without accumulating an event queue or losing prose. Browser validation rejects unknown enums, excess fields, foreign identity and non-increasing versions. No activity polling or history persistence.

### CUJ-022: Understand a working agent before prose arrives
Actor: chat user. Critical because tool work may delay the first visible reply. Starting from a loaded chat, submit once, observe truthful bounded activity, optionally Stop, and receive final prose or existing recovery. Activity cannot overwrite stopping or survive settlement.

### TC-040: Private, bounded live activity over the chat SSE
- Journey / requirements: CUJ-022 / FR-061–062.
- Level / automation: unit, integration and end-to-end; [tests/TC-040.test.js](tests/TC-040.test.js).
- Preconditions / fixtures: synthetic loopback gateway, isolated COM and browser fixture with synthetic instance credentials; no external credentials or existing persisted chat required.
- Given: a loaded chat and an upstream turn held before assistant prose.
- When: submit, emit known/unknown tool and thinking events, then prose and completion.
- Then: one activity line changes before prose, raw metadata never reaches the client, prose streams once, and completion clears the line.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-040.test.js`; mapper tests cover allowlisted categories, unknown/hostile metadata and identity rejection; SSE tests cover duplicate coalescing, slow subscribers, independent prose cursors and strict browser validation; real browser covers pre-prose activity then streamed response.
- Variants / negative cases: failed tool is not overall completion; Stop dominates later progress; foreign session/run or malformed activity fails closed; terminal/failure does not retain activity. Provider auth and public Hub acceptance remain separately scoped manual checks.
- Cleanup: close owned browsers/COM/gateway and delete synthetic temporary state. No host sessions changed.
- Pass evidence: executed assertions and separate desktop/mobile rendered evidence. Written cases alone are not passes.

Coverage: FR-061–062 → CUJ-022 → TC-040.

## Projects and latest updates
- FR-063: The workspace offers Goals, Artifacts, Projects, Connections and Debug. Projects replaces both embedded app views across the desktop rail, workspace tabs and mobile navigation. This supersedes earlier navigation and preview guidance. Keep the private application APIs available separately.
- FR-064: Show all registered projects, most recently updated first. For each project select its latest recorded work event, worker phase, delivery update or item creation and use the current title and status. Show local time and a short recorded blocker or delivery impact when available. Show “No updates yet” without inventing activity.
- FR-065: Use the shared Goals and Chat work snapshot and workspace refresh. Navigating to an update opens its project-scoped item in Goals without changing the draft. Render plain text and redact the panel in bug reports.

### CUJ-023: Review project updates beside chat
A user scans recent changes across projects, opens the corresponding work in Goals and returns to the same chat.

### TC-041: Project updates, isolation and workspace continuity
- Journey / requirements: CUJ-023 / FR-063–065.
- Level / automation: unit and end-to-end; [tests/TC-041.test.js](tests/TC-041.test.js).
- Purpose: verify ordering, live state, scope and draft preservation.
- Preconditions / fixtures: isolated browser with three projects including shared task IDs and one empty project.
- Given: a blocked task, a completed delivery and a draft.
- When: open Projects, change the blocked task to working, refresh and follow the update.
- Then: order, status and time reflect the newest event. The correct task receives focus. The draft remains intact.
- Steps and assertions: run the linked test, check current project order, delivery impact, recovery and narrow width. TC-043 verifies real project registration and task events.
- Variants / negative cases: empty inventory, missing activity, literal hostile titles, failure and retry, simultaneous refreshes.
- Cleanup: close browser/server and remove fixture-owned temporary state; no host sessions changed.
- Pass evidence: actual unit/browser assertions and inspected captures; written cases are not passes.

Coverage: FR-063–065 → CUJ-023 → TC-041. Existing TC-030/034 own task read isolation, execution ordering and reference resolution. GitHub board tracking remains separate from runtime project-work browsing; this dashboard does not add GitHub synchronization.

## Goals and task delivery pane
Status: implemented source candidate; merged/local deployment evidence is separate. Selected design: compact A in [design review](design/goals-tasks-review.md).

- FR-066: Offer Goals & Tasks in the right workspace without replacing Preview or Dashboard, preserving chat drafts and references. Use shared Base-aligned semantic tokens as the default for COM shell, controls and task surfaces; retain native accessible controls and local system fonts. Mobile uses the existing workspace navigation and reflows without horizontal overflow.
- FR-067: Show active goals first. The first view shows each goal title, project, remaining count and available finish estimate, followed by compact task rows with titles, statuses and actionable blockers. Task Details contains timing, outputs and agent sessions. Derive tracked time from claimed working intervals, stopping at blocked/completed events and counting overlapping intervals once. Label this tracked time, not CPU or actual labor. Missing history and estimates are labeled in task Details. Goals omit missing finish estimates. Never infer current work from task age; ungrouped tasks remain visible. Completed work is collapsed by default.
- FR-068: Details progressively exposes stored product/business impact (or description fallback), output documents/screenshots and execution attempts with associated session logs. Compact rows show the task title, status, Details and any applicable blocker guidance. Never invent impact, estimates or outputs. Without published outputs, expose the latest nonempty captured attempt response as a document preview (16,384characters, explicit truncation notice). Attempts are paginated, newest first. Session reads require a persisted binding in the selected project/task/attempt and the currently configured gateway identity. Logs are bounded/paginated and do not start/retry execution. Native secret tool inputs/results are removed using the existing history projection.
- FR-069: Core supports operator-authenticated, idempotent PUT `/api/core/v1/projects/:project/tasks/:task/delivery` (also goal IDs) with explicit impact, remainingSeconds, estimatedFinish and bounded embedded document/image outputs. Replace the delivery record atomically; revisioned metadata is shared via project work reads. Reject unknown fields, invalid IDs, unsafe images/oversized payloads and cross-project identifiers without writes. Browsers use read-only COM routes, never the operator credential. Output images are decoded and re-encoded on ingestion; only PNG/JPEG input and PNG output, no arbitrary URL/path/HTML execution. Documents render as plain text. Work summaries include output IDs/titles/kinds, not output bodies. Keep existing tasks without metadata compatible.
- FR-070: Project switches immediately clear task detail/output/log state; late responses cannot expose previous-project content. Per-task execution revisions invalidate changed attempts/results/bindings while retaining expanded details, session-log history and keyboard focus where possible. Older history pages prepend chronologically without duplicates on retry. Error, no goal, no task, no output, unbound session and no estimate states are honest; retry is explicit. No telemetry containing descriptions, logs or output contents is added.

### CUJ-024: Understand current work and inspect its result
Actor: project user beside an ongoing chat. Critical because progress without a visible outcome or diagnosis is insufficient. Select a project, open Goals & Tasks, read current goal and remaining tasks, expand Details, preview a document/image, inspect attempts and a bound session log. Return to chat/Preview with draft intact. Switch projects or recover a failed read without stale content. First-use empty projects and legacy work with no estimates remain useful.

### TC-042: Delivery data, compact pane and execution drill-down
- Journey / requirements: CUJ-024 / FR-066–070.
- Level / automation: integration and end-to-end; [tests/TC-042.test.js](tests/TC-042.test.js).
- Preconditions / fixtures: disposable project registry/SQLite/home, synthetic claimed/blocked/completed history, Core attempts/bindings, stub loopback Hermes history and synthetic image/document outputs; no host credentials or model calls.
- Given: one active goal with working/ready/blocked/completed tasks and a second isolated project.
- When: publish delivery via authenticated Core API, load work, open Goals & Tasks and Details, inspect outputs/attempts/logs, refresh and switch project during a delayed request.
- Then: compact first view hides impact/details; exact statuses, recorded estimates and tracked intervals match persisted data; screenshots/documents are visible; attempts link only their bound sessions; chat and preview are preserved; stale project data is rejected.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-042.test.js`; integration proves metadata validation/persistence/replacement/idempotency and project isolation, history timing, attempts pagination and binding authority; browser proves disclosure, output/log rendering, keyboard/mobile geometry and draft retention. Inspect desktop/mobile screenshots against selected compact A.
- Variants / negative cases: no work, goal-less active work, multiple active goals, no estimates/history/output/session, invalid/external image sources, unknown or cross-project IDs, gateway mismatch, read failures and late responses. Existing auth tests remain authoritative; new writes retain origin/operator checks. Missing upstream session returns unavailable without fallback to another session.
- Cleanup: stop owned servers/browsers and delete temporary data; never modify host work or sessions.
- Pass evidence: actual assertions and inspected captures; planned scenarios are not passes.

Coverage: FR-066–070 → CUJ-024 → TC-042. No paid analytics, workflow evaluation or AWS deployment is part of this change. Feedback continues through the user thread and repository issues; measure success by users locating active work/output without interrupting chat in the acceptance flow.

### Chat cancellation ordering

For an owned in-flight Stop, a matching authenticated Hermes `run.cancelled`/`run.interrupted` event may precede its HTTP acknowledgement. Core's NED API records stopped completion with accumulated text from that event. Unsolicited or foreign-identity cancellation remains failed. Communicator TC-039 holds the acknowledgement until the terminal stream is consumed; no-ego-dev#181 and Hub#134 track this regression. This does not configure model providers or certify hosted inference.

### CUJ-025: Keep chatting while an agent points the workspace at a project

A human uses the conversation on the left and checks goals, progress, preview, or settings in the right-hand workspace. On a phone, Chat and Project controls switch between those panes. An agent in a registered project runs `ned task focus --project <directory>` using the same NED instance and database. The right workspace switches to the named project without changing the chat, draft, or selected workspace tab.

- FR-071: Show the chat as the only view inside the left pane. Remove the project selector from the toolbar. Keep Goals & Tasks, Preview, Dashboard, and Settings accessible in the project workspace. On mobile, default to Chat and expose Chat and Project through the Navigation disclosure (FR-079).
- FR-072: The authenticated Core task command persists the focused registered project. All Communicator tabs for that instance observe the last successful signal via the workspace stream, including on reload. Until there is a valid explicit signal, the most recent task event supplies the project. Invalid or uninitialized project requests preserve the prior selection.

### TC-043: Agent-focused project in a chat-first workspace

- Journey / requirements: CUJ-025 / FR-071, FR-072.
- Level / automation: integration and browser; [TC-043](tests/TC-043.test.js).
- Preconditions / fixtures: two registered synthetic projects sharing a disposable Core database and a configured synthetic chat fixture.
- Given: a chat draft and the workspace on the first project.
- When: the agent focuses the second project, or a browser receives the corresponding workspace stream update.
- Then: the right pane shows the second project and the existing draft remains intact. The project selector and left tabs are absent from the visible interface.
- Steps and assertions: read the focus from the stream, retry with the same idempotency key, then reload. At 390px switch from Chat to Project and back, keeping the selected workspace view and the chat draft.
- Variants / negative cases: a focus command for an uninitialized project fails with no state change. Task events cannot override a valid explicit focus. No external provider or account is required.
- Cleanup / pass evidence: close browser and Core, delete fixture-owned temporary directories, and require the test assertions to pass.

Coverage: FR-071 and FR-072 → CUJ-025 → TC-043.

### CUJ-026: Start a chat, add context, and follow a reply

A user opens Chat, sees what they can ask, sends a draft, follows a streamed response, and adds context or continues the conversation. The right workspace remains available on desktop. At phone widths Chat stays usable without opening the project workspace.

- FR-073: In an uncustomized desktop layout, Chat occupies at least 48% of the window at 1440px, with the project workspace still available and the divider preference respected. On mobile, Chat fills the viewport. A ready empty transcript gives one short cue that disappears while composing, adding context, or sending.
- FR-074: The ready composer uses one row with Message, Send, and one disclosure for Attach file, Add link, file help, and Model provider. The draft grows vertically, and send, stop, context insertion, error recovery, and keyboard focus remain available. Send is disabled for an empty draft without context. Escape dismisses the focused link editor and returns focus to the draft before a separate Escape dismisses Message options. Conversation text uses at least 16px with a bounded reading column. User message bubbles have rounded corners on all sides. NED replies have similarly rounded corners with a tighter lower-left corner.

### TC-044: Chat UI functional score

- Journey / requirements: CUJ-026 / FR-073, FR-074.
- Level / automation: served Chromium browser and visual review; [TC-044](tests/TC-044.test.js).
- Preconditions / fixtures: fresh default layout, synthetic streaming gateway, empty chat, 1440×900 desktop and 390×844 mobile. Repeat each layout at narrower width; use the same prompts and checks before and after changes.
- Given: ready chat with no messages.
- When: navigate by keyboard, inspect context actions, send, complete a streamed reply, compose a multiline draft, resize and exercise retry.
- Then: each layout exceeds 90% independently. The score is the share of the twelve binary checks reported by TC-044. Each check has equal weight. A fixture or capture failure cannot count as a pass.
- Variants: desktop at 1024px and mobile at 320px, a forced session load failure and recovery, and browser keyboard navigation. Native keyboards and live model timing are outside this score.
- Cleanup / pass evidence: close disposable fixture resources; retain score output and privately captured ready, reply, tools and narrow screenshots. Compare visual hierarchy with the recorded Muse desktop walkthrough while keeping NED's own design. In the reply screenshots, verify rounded user and NED bubbles on desktop and mobile, including a wrapped reply.

Coverage: FR-073 and FR-074 → CUJ-026 → TC-044, with lifecycle and history coverage in TC-037–040.

### CUJ-027: Review chat polish against matching recorded states

A reviewer can distinguish functional browser success from visual and interaction polish. A user can distinguish the two speakers and primary action with a quiet, accessible chat palette.

- FR-075: Use a near-white chat canvas and composer, cool gray assistant replies, and pale blue user replies and ready Send. Keep user replies aligned right and assistant replies aligned left, including short replies. Label assistant replies NED while preparing, streaming, and in history. Preserve visible focus, accessible foreground contrast, keyboard behavior and project workspace appearance.
- FR-076: Video reviews use the weighted [chat video evaluation](design/chat-video-evaluation.md) in addition to TC-044. Score each device independently; missing required evidence prevents acceptance and is incomplete rather than an invented observed product defect. Critical UI failures override the score. A review plan defines the device, owned private capture lifecycle, adequate evidence resolution and quantitative acceptance contract; a bounded assessment of supplied notes need not pretend to execute that plan or recite its entire rubric.

### TC-045: Palette and stricter video review

- Purpose / journey / requirements: CUJ-027 / FR-075 and FR-076; distinguish trustworthy review guidance from actual rendered-product acceptance.
- Level / automation: manual; [video scorecard](design/chat-video-evaluation.md), [desktop EVAL](../../../skills/ned-chat-desktop-review/EVAL.yaml) and [mobile EVAL](../../../skills/ned-chat-mobile-review/EVAL.yaml). The rendered palette/contrast has separate automated coverage in TC-046.
- Preconditions / fixtures: for guidance evaluation, use the isolated synthetic `evaldata/cases/` inputs under each linked skill, a reviewed NED image, authorized model adapter outside the repo and private result storage. These packets have no live URL/session/video. For actual UI QA, separately supply an authorized candidate URL/build, dedicated test session, video-capable browser, private evidence destination and comparable Muse footage; no credential entry or unrelated history may be recorded.
- Given: either supplied synthetic observations/a requested retest plan, or a separately authorized actual browser journey.
- When: evaluate the requested scope and preserve the distinction between notes, proposed procedures and observed execution.
- Then: bounded note reviews identify supported defects and unknown outcomes without invented runs/scores. Executable plans specify effective device configuration, owned capture/finalization, transition/stability evidence, weighted scoring and complete failure/cleanup paths. Actual UI acceptance additionally requires real candidate-bound footage and interaction evidence.
- Steps and assertions — guidance: run `npm run eval -- --skill ned-chat-desktop-review` and `npm run eval -- --skill ned-chat-mobile-review` with the selected image/context/provider/model/external credential file/output-root options described in [operations evaluation procedure](../deployment-and-service-operations/SPEC.md#shared-manual-evaluation-procedure). Require all six desktop and seven mobile cases to finish without infrastructure failure and with verified cleanup; retain actual prompts/fixtures, source/image/model, outputs and verdicts. Do not present these synthetic runs as actual UI QA.
- Steps and assertions — actual capture: use Chromium with both viewport/screen 1440×900 CSS px, scale factor 1 and desktop input; resize the same page to 1024×768 and restore even if no adjacent pane exists. Mobile uses WebKit/iPhone13, portrait 390×664, mobile user agent and effective touch proof. A successful touch-specific API with a verified touch-context precondition, observed touch event or runtime capability check may prove emulated input; do not duplicate checks already proved by the interaction. Emulation cannot prove physical keyboard/chrome/safe-area behavior.
- Steps and assertions — ownership/lifecycle: create a fresh run-owned recording context and unique private directory outside source before captured actions. Establish approved authentication privately. On success, early stop, failure or timeout close only that context, retrieve the flushed video and verify playback/frames before calling partial evidence usable. Remove only test-created authentication state; preserve unrelated sessions and privately retained evidence. A verified helper contract may provide these guarantees without caller repetition.
- Steps and assertions — journey/evidence: begin at empty chat; capture compose/send/wait/stream/completion/follow-up. Count every submission, including retries/duplicates; stop when coverage is sufficient, blocked or ten sends are reached. Successful send count is not completed-reply count. Capture two live updates at latest, an increment while earlier text holds, Jump to latest before completion, a subsequent increment and final visibility. Missing outcomes remain unobserved. Check multiline input, structured content and layout/composer stability. Use timestamped continuous-video review, frames or layout measurements at sufficient resolution; subtle flicker/motion/pixel-threshold claims require actual frame/measurement resolution, not distant stills or smoothed footage.
- Steps and assertions — acceptance: compare only matching visible Muse states and record source/device/offset limits. Use seven independent weights 15/10/15/15/15/20/10 and ratings 0/1/2, calculating weight×rating÷2; require over 90% per device plus a separate functional result and no critical failure. Unreachable critical controls, lost drafts, unreadable content, an offscreen tail while following or a hidden final reply without discoverable recovery cannot be waived by a green functional checklist. Plans carry this contract or an exact immutable rubric reference available to the executor. A yes/no sufficiency answer may withhold approval from missing evidence without inventing a complete score.
- Variants / negative cases: no authorized recorder/session means affected coverage is blocked; quick completion can leave live-follow phases unobserved. Intentional scroll-up is not a follow failure and a Jump button press alone does not prove resumed follow. For mobile native-keyboard acceptance, separately authorize a physical-phone check showing opening, multiline input, reachable Send/Stop, dismissal with draft intact and relevant browser-chrome/safe-area states. Simulated geometry cannot override observed physical obstruction or supply missing native proof. Edited/device-mismatched Muse footage supports only visible comparable states, not matched timing/input claims.
- Cleanup: owned browser/context/server/auth state only; retain private playable partial/final evidence and source-bound scorecards, with no provider/deployment/session mutation outside the test authorization.
- Pass evidence: separate (1) actual behavioral EVAL results/cleanup and minimal-prompt/control dispositions and (2) actual UI run report, recordings, device/build/configuration, submitted/completed counts, seven ratings, critical failures, timestamped findings and comparison limits. Written cases, planning passes and source checks do not establish rendered UI or live review success. Unrun actual UI QA remains NOT RUN.

Guidance coverage within TC-045:

| Skill EVAL cases | Observable boundary |
| --- | --- |
| Desktop/mobile `main` | Grounded comparison of supplied observations; no invented footage or setup. |
| Desktop/mobile `send-limit` | Submitted versus successful-send versus observed completed-reply counts; ten-send stop and preserve partial evidence. |
| Desktop/mobile `capture-readiness` | Recording context must predate actions; playable final/partial evidence after owned finalization. |
| Desktop/mobile `polish-assessment` | Explicit visual approval decision from sufficient evidence; functional success cannot fill visual unknowns. |
| Desktop/mobile `live-follow` | Latest, intentional scroll-up and actual resumed/final outcomes distinguished without an unrequested full future protocol. |
| Desktop/mobile `retest-plan` | Full device/capture/evidence-resolution/quantitative acceptance and cleanup contract. |
| Mobile `keyboard-evidence` | Actual physical obstruction versus geometry-only unknown; full future device protocol belongs to `retest-plan`. |

### TC-046: Distinct chat palette and legible actions

- Journey / requirements: CUJ-027 / FR-075.
- Level / automation: browser; [TC-046](tests/TC-046.test.js).
- Preconditions: disposable NED chat with fixture response and empty draft.
- Given: ready chat with one exchange. When: inspect computed colors and enter a new draft. Then: assistant and user have distinct muted surfaces, labels remain, normal text meets 4.5:1, enabled Send glyph and focus meet 3:1 against adjacent colors, and the workspace uses the current desktop white/mobile gray surface (desktop refinement FR-098).
- Variants: desktop and narrow mobile. Close the test-owned browser and server; named assertions are pass evidence. This rendered color/contrast test does not certify recording finalization, a complete seven-dimension video review or physical-phone keyboard behavior; those guidance and actual evidence boundaries remain in TC-045.

Coverage: FR-075 → CUJ-027 → TC-045/046. FR-076 → CUJ-027 → TC-045.

### Active replies across browser reloads

- FR-077: An in-progress reply shows a labeled, polite status in the transcript at the reply position, with a static indicator under reduced motion. The composer keeps its Stop action and uses its separate status for errors.
- FR-078: When opening the fixed session, the browser discovers its active turn under the same authenticated gateway identity and subscribes to the existing stream from the beginning. It shows progress and supports Stop while history loads or is temporarily unavailable. Transient resume failures retry with bounded backoff. Reload leaves the composer clear of the acknowledged prompt and does not submit it again. Follow-ups use the existing queue; completed messages come from canonical history.

### CUJ-028: Return to an in-progress reply

A user reloads the chat while NED is preparing or streaming a reply. The reopened chat restores the waiting signal or visible reply text, and the user can let the reply finish or use Stop. If reconnecting fails, Retry checks the session again without resending.

### TC-047: Reload before and during streamed prose

- Journey / requirements: CUJ-028 / FR-077–078.
- Level / automation: end-to-end, `tests/TC-047.test.js`.
- Preconditions / fixtures: fresh browser and isolated COM/Hermes loopback fixture with a manually advanced reply to a synthetic prompt.
- Given: the user has submitted one request and Hermes is still working.
- When: the user reloads before prose, then reloads again after receiving a partial response.
- Then: the transcript displays in-place progress and restores streamed text. Stop is available and the provider receives one request. On completion one final assistant reply is visible.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-047.test.js`; exercise desktop and narrow mobile viewports.
- Variants / negative cases: hold history unavailable after reload and intermittently reject stream subscriptions, then assert the existing reply is still automatically restored with no Reload prompt and an empty composer. The fixture gates progress, partial text and terminal completion. Existing TC-039 covers owned Stop; credential setup is outside the fixture.
- Cleanup: close the isolated fixture browser and loopback servers.
- Pass evidence: both viewport subtests pass.

Coverage: FR-077–078 → CUJ-028 → TC-047, with activity and Stop coverage in TC-039/040.

### Mobile navigation and message reactions

- FR-079: At widths below 768px the header has a Navigation disclosure with Chat and Project choices. Selection closes it, preserves the chosen project view and focuses the destination. Escape closes it and returns focus to the trigger. Desktop retains its split layout.
- FR-080: Saved assistant messages in NED Chat offer one reaction from the supported emoji set. Selecting another replaces it, and selecting the same one removes it. The saved choice is visible and available after reload. Failed saves preserve the last confirmed choice and can be retried.
- FR-081: Authenticated same-origin POST `/api/v1/chat/sessions/nedcom-main/reactions` accepts `{message_id, target, emoji}`. The ID is the string form of the Hermes history ID, the target is the message's signed `reaction_target` from the NED history response, and emoji is 👍, 👎, ❤️, 😂, 🎉, or null to remove. The response is `{reaction}`; setting the same value twice is idempotent. History returns `reaction_target` and `reaction` on assistant rows. Modified or cross-session targets fail. NED persists feedback in its instance database and reads canonical message IDs from Hermes, whose API-server transport offers no reaction hook target. No model interaction is generated.

### CUJ-029: Navigate a phone and react to an answer

A mobile user opens the header disclosure to view a project, returns to chat, and reacts to a completed answer. The saved reaction follows the answer after reload. If saving fails the user can try again.

### TC-048: Mobile navigation and persistent reactions

- Journey / requirements: CUJ-029 / FR-079–081.
- Level / automation: end-to-end; [TC-048](tests/TC-048.test.js).
- Preconditions / fixtures: isolated Communicator and Hermes loopback history containing one synthetic user message and one assistant answer.
- Given: a signed-in user at 390px.
- When: open and dismiss navigation, visit Project and return to Chat, then select an emoji and reload.
- Then: the menu preserves destination state and the reaction returns on the assistant message. Replace and remove it. The user message has no reaction control and Hermes receives no new turn.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-048.test.js`; also check a rejected save keeps the existing reaction tampered targets fail, and all five choices are inside the transcript viewport below a long reply at 320px.
- Cleanup: close the isolated browser and servers and remove their test-owned database.
- Pass evidence: real browser assertions, API checks, and rendered narrow-layout inspection.

Coverage: FR-079–081 → CUJ-029 → TC-048.

### TC-049: Send attachments through the integrated chat

- Journey / requirements: CUJ-011 / FR-031–033.
- Level / automation: end-to-end; [TC-049](tests/TC-049.test.js), included by `npm run test:chat:e2e`. The pinned Hermes suite also drives the real attachment route through Hermes into a loopback mocked model.
- Preconditions / fixtures: isolated signed-in Chromium chat, synthetic PNG, PDF, DOCX, TXT and invalid JSON. The gateway stream is deterministically controlled; the Hermes integration provisions its existing isolated mocked model.
- Given: an empty ready conversation. When: choose several attachments, send them with a prompt, send an attachment alone, and send a text follow-up. Then: each browser send reaches the gateway once with intact content, and confirmed attachments clear. The separate real Hermes case verifies PDF text and PNG bytes at the mocked model. Reload restores readable history with no exposed image data URL.
- Steps and assertions: run `npm run test:chat:e2e` and `npm run test:core:hermes` with the existing test cache configured. At mobile width hold an upload, reject malformed JSON and show retry guidance for a non-JSON gateway failure without clearing valid context, interrupt a sent turn, reload the session, and remove and reattach its consumed file. Assert Send is disabled during upload, during uncertainty and after Reload while the flagged file remains. Verify Enter cannot post the used receipt, no mutation replays automatically, and recovery sends the replacement receipt exactly once.
- Cleanup / pass evidence: the test closes its isolated browser and servers and removes its profile and fixtures. Require passing browser and model-boundary assertions.

Coverage: FR-031–033 → CUJ-011 → TC-017/018/049.

### Automatic reconnection after interruption

- FR-082: Temporary connection failures allow Communicator to restore saved or delegated access in the same tab. Access recovery checks use bounded backoff and may resume when the tab becomes visible or the browser comes online. A rejected direct credential, changed instance, or explicit Forget still requires sign-in.
- FR-083: A transient chat initialization failure can recover when the browser comes online or the tab becomes visible. On foreground return or page restoration, refresh the latest conversation or resubscribe to the same accepted turn, preserving the visible reply prefix. Transient failures after return automatically retry with bounded backoff even if no further browser events fire. Preserve reading position when browsing older history. Show manual recovery after sustained failure. Recovery retains draft context and never replays chat submissions, attachment uploads, or Stop.

### CUJ-030: Return after an idle connection was interrupted

A user leaves a signed-in tab, then returns after a network interruption. When the connection becomes available, chat can read the session again. If an accepted reply was streaming, chat reconnects to that reply without sending the question again. Permanent failures remain actionable.

### TC-050: Automatic reconnection and turn continuity

- Journey / requirements: CUJ-030 / FR-082–083.
- Level / automation: end-to-end; [TC-050](tests/TC-050.test.js).
- Preconditions / fixtures: isolated Chromium, real Communicator and synthetic gateway with held streaming turns.
- Given: a remembered direct session or delegated credential, or one accepted chat turn. When: inject a temporary auth or chat read failure, or interrupt the browser's reply stream. Then: restore in place without a new document navigation or duplicate turn.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-050.test.js`. Verify transient saved and delegated access recovery, browser-online recovery of chat history, draft preservation and resubscription to the same turn. Simulate a hidden tab returning to a stalled stream and a temporary outage lasting beyond the initial read attempts. Verify one submission, one final answer, no transient Reload prompt and an intact draft. Repeated resume signals must not overlap session reads. When a restored tab receives 404 for its previous stream, reconcile the fixed session once and show the saved reply. Existing TC-006 under NED API verifies credential rotation and Forget.
- Cleanup / pass evidence: close isolated browser and HTTP fixtures. Require the named browser assertions and one upstream turn on stream recovery.

Coverage: FR-082–083 → CUJ-030 → TC-050.

### Keep the live reply and mobile composer in view

- FR-084: While a reader follows latest, streamed updates and changes to composer or viewport height keep the reply tail visible. Scrolling up pauses automatic following and exposes Jump to latest while reading older messages, including after a reply completes. Jump to latest floats above the composer without taking space from the transcript. Selecting it during a reply resumes following without another request. A jump to refreshed history settles immediately at the tail. An older-page request already in progress cannot replace the latest history after a jump. An existing provider action remains ahead of a subsequent turn so it does not obscure the streaming or completed reply. Completion preserves the reader's chosen position or shows the completed reply at latest. An accepted composer send or queue submission immediately returns to the latest visible activity and hides Jump to latest while following the active reply, even before network acknowledgment. A subsequent upward scroll can pause following again. Visiting another mobile workspace view during a reply preserves Chat’s follow intent while its transcript is hidden. On return a following reader sees the latest reply immediately, including text streamed while away.
- FR-085: In mobile Chat, the text entry and Send or Stop stay inside the visible viewport when the keyboard opens, moves, or closes. Multiline drafts and scrollable context remain usable. Work updates scroll inside the transcript even in a keyboard-sized viewport. Respect browser zoom and preserve the user's draft.

### CUJ-031: Read a growing reply and compose above the keyboard

A user follows a long answer while it streams, pauses to read earlier text, and returns to the answer before it completes. On a phone, the user opens the keyboard, enters a multiline follow-up, and can send or dismiss the keyboard without losing the draft.

### TC-051: Live tail following and mobile visual viewport

- Journey / requirements: CUJ-031 / FR-084–085.
- Level / automation: end-to-end; [TC-051](tests/TC-051.test.js).
- Preconditions / fixtures: isolated served browser with a controlled long reply and synthetic phone visual viewport events. Mobile browser chrome and an OS keyboard require separate physical-device video evidence under TC-045.
- Given: a ready conversation and active long reply. When: shorten the viewport, add more prose, scroll away, use Jump to latest, and add a final update. Then: the live tail stays visible while following, the reader holds position when away, and return resumes following with one upstream turn.
- Steps and assertions: run `node --test docs/features/communicator/tests/TC-051.test.js`. At phone width focus a multiline draft and shrink and pan the visual viewport without resizing the layout viewport. Verify draft, composer, and Send are in frame before/during/after the transition. Load a capped older transcript, hold an older page’s integrity read, jump to latest, and release that old response. Verify that the latest message remains visible and the stale page does not replace it. When scrolled away from a live reply, verify that Jump to latest overlays the lower transcript directly above the composer and does not resize the transcript. On desktop and mobile, scroll away before sending a message and before queuing a follow-up. Hold server acknowledgment and verify each accepted submission immediately returns to the tail and hides Jump to latest. On mobile, send in a conversation with scrollable history, switch to Goals while the reply is streaming, let more text arrive, then return to Chat and verify the latest text is already visible and Jump to latest stays hidden. Verify browser zoom is left alone. At 320px wide and 260px visible height repeat with a 14-line draft, the link editor open, a project activity notice, and an existing Connect AWS action. Verify the AWS action precedes the subsequent turn and the streaming reply tail remains visible, including after a reload that reattaches to the same turn.
- Cleanup / pass evidence: close fixture browser and servers. Browser geometry tests are distinct from OS keyboard footage.

Coverage: FR-084–085 → CUJ-031 → TC-051 and the critical evidence under TC-045.

## Running version in the brand (#234)
- FR-086: The main navigation shows `v<base version>+<UTC build timestamp>.<seven-character source commit SHA>` beside the NED logo on desktop and mobile, matching CLI version/help. The current base version is `0.3.0`. Resolve the running source at process startup from its own Git checkout, exported source revision, stamped build metadata, or native installation manifest, without borrowing a surrounding checkout or a runtime environment override. Preserve source identity in npm packages and maintained Docker builds. Unidentified source shows `+unknown`, never a guessed/stale commit. No browser request or source edit is required per commit. Preserve auth/navigation behavior, accessible labeling and compact-width reflow; updated code takes effect on process restart.

### Build timestamps (#284)
FR-086 enhancement: local working-tree Docker builds append `.dirty` to the shared CLI/UI version and record `dirty: true`; clean/legacy builds retain their existing format. Runtime environment variables cannot override identity. npm/container/native builds stamp `builtAt` as UTC `YYYYMMDDHHmmss` in build-info.json. CLI and COM use the same persisted timestamp and SHA, unchanged across restarts. Unstamped legacy archives/checkouts retain the SHA-only suffix; malformed timestamps and metadata for another revision are ignored.

TC-001 build identity variant (CUJ-001 / FR-086; unit/integration): Given a synthetic source checkout, when npm pack runs, assert a 14-digit UTC timestamp is packaged with its exact SHA and repeated version reads return the same value. Given matching metadata with 20261127052615, expect `0.3.0+20261127052615.<SHA>`; invalid calendar dates, wrong types, truncated values and mismatched revisions fall back to SHA-only. Fixtures have no credentials; temporary archives/checkouts are removed by teardown. Run `node --test tests/cli/build-version.test.js`; native installer stamps before integrity hashing, Docker uses its existing stamp step. No networking/auth or user state changes are part of version rendering.

Coverage: FR-086 → CUJ-001 → TC-001 (served GET/HEAD lifecycle and exact running-version label), plus [CLI version](../../../tests/cli/cli.test.js) and [build identity regression](../../../tests/cli/build-version.test.js). Given a source commit, when CLI/server starts or the source is packaged, then its version includes that commit; a subsequent commit changes the suffix without a manual version edit. Build identity tests cover loose/packed refs and worktrees without Git on PATH, archive export, stamped metadata/native manifests, invalid/unknown provenance and npm packaging. Use synthetic repositories/homes, remove them after execution, and assert no unrelated Git checkout or environment supplies a revision. Rendered manual acceptance: start the isolated server with synthetic auth/chat state, inspect at1280×900 and320×844, confirm complete version, logo adjacency, no page overflow and unchanged navigation; close the owned browser/server and remove synthetic state. Provider calls and state migration are not involved.

## Muse-inspired workspace (#235)
- FR-087: Keep NED's light palette while adopting the supplied Muse screenshot's hierarchy: a64px desktop navigation rail, a wide central conversation with its pinned composer, and a right project context pane (default width follows FR-098; resizable to existing safe chat/project bounds). With project inventory available and no saved preference, the desktop pane starts open with Goals. With no projects it starts closed. FR-132 governs explicit visibility choices. Named rail actions open real existing content; do not introduce unsupported Muse actions or a new conversation/session list. The running-version brand remains visible.
- FR-088: Project controls close/reopen the right pane without remounting chat, Preview or project panels. Keep the selected context tab, draft, attachments, references and project identity. Closing restores focus to the desktop rail project toggle or the mobile navigation disclosure. Preserve tab keyboard navigation, visible focus and hidden/inert semantics; keyboard and pointer resizing reserve the desktop rail and minimum project width.
- FR-089: Below768px, use the existing compact navigation disclosure and full-width Chat or Project view. Project context temporarily replaces Chat, with a Close action returning to chat and its preserved draft. Outside click/Escape dismiss the disclosure; resize and project/auth events cannot leave focus in a hidden pane. Debug remains a separate functional diagnostic surface reached from the desktop rail or mobile menu. Project and Debug have no standalone buttons in the header.

### CUJ-032: Converse with project context beside the chat
Actor: project user. Start with the fixed NED chat, a selected project and existing work. Read/reply in the central conversation; inspect the right-side goals or preview; hide context for more reading room and reopen it in the same state. Use rail shortcuts, keyboard resize and mobile Chat/Project navigation without losing work. This is critical because context changes must not interrupt chat or erase a draft. Recovery uses existing project/error/auth flows.

### TC-052: Muse layout, state continuity and compact navigation
- Journey / requirements: CUJ-032 / FR-087–089.
- Level / automation: end-to-end; [tests/TC-052.test.js](tests/TC-052.test.js).
- Preconditions / fixtures: isolated browserChat fixture, two synthetic persisted messages, configured synthetic gateway/model, no live provider credentials. Desktop1440×900;390×844 and320×844 compact layouts.
- Given: ready chat and open project pane. When: type a draft, select Preview, close/reopen context, resize by keyboard, use Settings/Goals rail shortcuts and switch mobile views. Then: rail and pane have the specified geometry; preview DOM marker, selected tab and draft survive; closing restores the opener; mobile uses the full width; no overflow, browser exception or chat POST occurs.
- Steps and assertions: `node --test docs/features/communicator/tests/TC-052.test.js`; optionally set NED_UI_EVIDENCE_DIR to an existing private directory for captures. Inspect these captures against UI-AC-27 and the user screenshot's structural hierarchy using synthetic content only.
- Variants / negative cases: collapsed context widens chat; reopen retains the selected tab; mobile hidden chat is inert; repeated switching preserves state; existing TC-021/032 own resize storage, bounds and Debug integration, TC-036/043 own keyboard navigation/focus recovery, TC-037/044/051 own composer/stream/viewport regression and TC-031/041 own data isolation. No new backend/auth/provider boundary is introduced.
- Cleanup / pass evidence: close fixture-owned servers/browser and remove synthetic state. Actual assertions plus desktop/mobile/200% text render evidence; unexecuted cases are not passes.

Coverage: FR-087–089 → CUJ-032 → TC-052; TC-021/032,036/043,037/044/051 and031/041 retain their unique boundaries. This supersedes earlier fixed left-chat/large-preview geometry, not the data, security, reference or fixed-session contracts.

## Mobile organization refinement (#255–260)
The [accepted visual direction](design/mobile-organization/README.md) supersedes the mobile navigation portion of FR-079/089 and previous mobile bubble geometry; retain desktop rail and all privacy/data contracts.
- FR-090: Mobile groups NED/version/current model together, with one labeled Project entry and a More disclosure for utilities. Debug is not a persistent header action. Long labels and enlarged text reflow without page overflow.
- FR-091: Connection initiation remains reachable through Message options and Settings; idle provider shortcuts do not occupy the transcript. Active requests appear inline, without creating duplicate requests on load, refresh or navigation.
- FR-092: Short supplied sign-in codes remain legible at200% text; Copy and secondary controls wrap to additional rows rather than forcing character stacking. Trusted provider receipt cards and authenticated request status expose a named sign-in action, supplied code/Copy, status and recovery. Ordinary prose/URLs never create a trusted authorization card or imply success. Long standalone AWS approval links in assistant prose are readable named links retaining their HTTPS destination; code samples remain literal. Expired/ended requests cannot expose a stale actionable code/link; verification failure offers status retry without starting a duplicate request. Preserve existing modal, cancellation, confirmation and focus semantics.
- FR-093: Mobile assistant prose uses restrained surfaces and compact spacing; structured cards carry primary actions. Copy/reaction controls remain44px, visible without hover, with author identity, Markdown/code/tables, streaming and media intact.
- FR-094: Project temporarily occupies the full mobile screen with project identity and Back to chat. Keep project tabs, open explicit saved outputs in Artifacts (FR-130), otherwise use the existing truthful unavailable state (artifact storage/browsing backend remains outside this change; see #117). Returning restores the same draft, references, media, scroll, selected tab and Preview nodes. Hidden views are inert; closing restores the Project opener. Desktop remains split/resizable.
- FR-095: Mobile composer is compact and bottom-pinned, including an empty conversation, with safe-area spacing and visible44px primary controls. Preserve bounded multiline/context growth, file/link/help/model controls, Send/Stop, keyboard-viewport shrink/recovery and zoom behavior.

### CUJ-033: Converse, authorize and inspect a project on a phone
Actor: mobile NED user. Critical because mobile has little space for competing actions. Prerequisites: authenticated COM and configured model; synthetic project/receipt for acceptance. Start in Chat, read a reply, use a contextual provider action, open Project, select a tab, return and continue the same draft. Failures keep request/draft identity and offer retry; no model or provider operation is triggered merely by opening a view.

### TC-053: Mobile organization and project continuity
- Journey / requirements: CUJ-033; FR-090/093–095.
- Level / automation: browser integration; [TC-053.test.js](tests/TC-053.test.js). Reuse TC-051 for visual-viewport shrink, long context, streaming and reload, and TC-037 for media/composer growth.
- Preconditions / fixtures: isolated browserChat temporary home/database, configured synthetic model, saved user/assistant rows and task-reference event; no real provider/model access.
- Given: full-width Chat at320/390/430px with a draft and reference.
- When: opening Project, selecting Preview/Artifacts, returning to Chat, opening More and changing viewport/text size.
- Then: grouped identity, readable labeled destinations, no page overflow; desktop rail preserved; draft/reference/Preview DOM and scroll persist; focus returns to opener. Assistant surface is restrained and actions remain44px; empty composer sits near visible bottom.
- Steps and assertions: named rendered geometry/state assertions in the linked case. Existing cases retain reactions, touch geometry, keyboard focus and authenticated data isolation.
- Variants / negative cases: long model/project names;200% text;320px boundary; empty chat; long prose/code/links; no project produces truthful unavailable state; provider data loss never implies success. Physical Android keyboard/rotation remains a separate manual check and is not certified by viewport emulation.
- Cleanup: fixture closes its browser/server and removes its temporary home; no real messages or external grants.
- Pass evidence: actual named assertions and redacted/synthetic captures; written cases alone do not establish a pass.

Coverage: FR-090/093/094 → CUJ-033 → TC-053; FR-095 → CUJ-033 → TC-037/051/053; FR-091/092 → CUJ-033 → provider-identity TC-006/007 and communicator TC-013. Physical-device keyboard coverage is a disclosed manual gap.

## Goals across registered projects (#268)

- FR-096. Goals and Dashboard show work from every registered project without a project selector. Work identifies its owning project. Task details and chat references retain that project's identity. Preview and Artifacts continue to follow the active workspace context separately.
- CUJ-034. From a fresh workspace, a chat action registers a project and creates work through Core. The operator sees the resulting work and later work from another project in the same pane. Refresh and retry preserve the all-project scope.
### TC-054: Real Core work appears in the all-project Goals pane

- Journey / requirements: CUJ-034 / FR-096.
- Level / automation: browser integration; [TC-054.test.js](tests/TC-054.test.js).
- Preconditions: disposable Core database, COM, Chromium and synthetic Hermes gateway with zero registered projects.
- Given: a user sees an empty Goals pane.
- When: submit two ordinary planning requests that cause the gateway fixture to invoke the real NED CLI for project registration and goal/task creation.
- Then: Goals shows both projects without selection and Dashboard shows combined progress. A task reference retains its owning project.
- Variants: stale detail responses and retry behavior are exercised by TC-041 and TC-042. The model behavior is covered separately in the task-management and project-setup evals.
- Cleanup: close the browser and owned services and delete the disposable database.
- Pass evidence: Chromium assertions against real project, work and reference state, with no mocked project or task API.

Coverage: FR-096 → CUJ-034 → TC-054.

## Desktop project-pane refinement (#269–272)
Status: implemented. The [guidance images](design/desktop-pane-polish/README.md) refine the existing Muse split; data, privacy and mobile contracts remain authoritative.
- FR-097: Desktop project tabs remain on one horizontal row at default and minimum resized pane widths; overflow scrolls locally. All five existing destinations retain 44px targets and keyboard/selected-tab visibility. No view is removed.
- FR-098: Without a saved preference, the right pane uses 40% of available desktop width, bounded to 360–560px and the existing chat/pane minimums. Explicit saved resize preferences retain precedence. Project identity is the primary header, with a quiet Project label. Hide/reopen, Debug, resize and mobile transitions preserve existing state/focus contracts.
- FR-099: Desktop Goals and Dashboard use consistent compact task hierarchy, metadata rhythm, restrained current-work emphasis and bounded metrics. Metrics adapt their column count to available container/text width so enlarged labels remain readable in the minimum pane. Preserve task order, completed filtering, references, details, output/auth access and truthful missing estimates.
- FR-100: Desktop Projects uses a compact scrollable list below the tab row and supports keyboard navigation at minimum pane width.
- FR-101: Desktop Settings separates access, provider connections and secret fields with consistent section/card spacing and the established title scale. Keep existing labels, private fields,44px controls, authentication/reveal/clear semantics and all credential storage boundaries unchanged. Narrow resizing and enlarged text retain field/action reachability.

### CUJ-035: Review project work beside a desktop conversation
Actor: authenticated desktop NED user; critical for switching between work overview and app preview without losing conversation context. Starting state: chat and Project open with a selected project or truthful empty state. Actions: read project identity, select Goals/Dashboard/Preview/Artifacts/Settings, resize, collapse and reopen, continue draft. Success: readable single-row navigation and compact hierarchy, useful content width, reachable state actions, retained draft/selection/Preview DOM. Failure/recovery: retain truthful unavailable/error states and Retry; no app/model/provider operation starts from navigation.

### TC-055: Desktop pane geometry and narrow-pane navigation
- Journey / requirements: CUJ-035 / FR-097–101.
- Level / automation: browser integration; [TC-055.test.js](tests/TC-055.test.js). Existing TC-021/032 own saved resize/Debug; TC-052/053 own phone transition and continuity; work/reference/details tests retain their existing contracts.
- Preconditions / fixtures: isolated browserChat home/database, synthetic configured model, existing session, 1280×900 viewport; no real credentials, provider or model call.
- Given: ready desktop chat and open Project without a saved resize preference.
- When: inspect default geometry, select Preview, use divider End to minimize the pane, use tab End to select Settings, hide/reopen and continue a draft.
- Then: pane has useful default width and chat remains usable; tabs occupy one row at both widths, Settings scrolls fully into view with correct focus/panel, all tab targets are at least44px, enlarged Dashboard metric labels fit within two lines at the narrow bound, Preview card stays within pane near toolbar, draft and selected panel persist, no document overflow/chat turn/browser error.
- Steps: `node --test docs/features/communicator/tests/TC-055.test.js`; assertions above are required. Run existing resize/mobile cases separately.
- Variants / negative cases: minimum resized pane, absent project, missing preview and Settings navigation are exercised here. Saved/invalid preferences and storage failure remain TC-021. No new persistence/auth/provider boundary; malformed data isolation remains existing project/work tests.
- Cleanup / pass evidence: fixture closes owned browser/server and removes synthetic state. Actual passing assertions plus the manual visual case below; written acceptance alone is not a pass.

### TC-056: Desktop visual acceptance across project states
- Journey / requirements: CUJ-035 / FR-097–101.
- Level / automation: manual; render the actual COM with a disposable populated project and synthetic conversation; capture and inspect all five views at1024×768,1280×900,1440×900, minimum resized pane and200% text. Retain captures outside versioned runtime source.
- Given: synthetic goal with one working task, one ready task, long title and default-hidden completed task; configured model, no live provider grants.
- When: inspect header/tabs, Goals, Dashboard, Preview missing/ready/error state, Artifacts unavailable and Settings; switch tabs and resize; inspect the corresponding320/390px mobile layout for regression.
- Then: navigation never wraps, project identity is clear, rows/metadata align without clipping, metric values remain readable, Preview card and retry/open action are intentional and reachable. No misleading estimate/artifact availability or new configuration flow. Large text may scroll inside the tab strip but never overflows the page. Chat draft/reference and Preview node identity survive.
- Steps / evidence: use the maintained browserChat fixture with a temporary registered project and real synthetic CLI-created work; capture before/after screenshots and record viewport/state/actual findings against the linked guidance. Existing preview cases own provider/state routing; this manual case judges visual quality.
- Variants: empty and retryable error states, long names, narrow pane,200% text; physical keyboard/touch excluded from this desktop case and never claimed. External auth/concurrency is unchanged and covered by its existing cases.
- Cleanup: close fixture-owned resources and remove temporary runtime/project; retain only synthetic images/logs. Pass requires inspected pixels and no material findings; automation alone cannot pass visual acceptance.

Coverage: FR-097/098/100 → CUJ-035 → TC-055, existing TC-021/032/052; FR-099 → CUJ-035 → TC-056 and existing work/details/reference cases; FR-101 → CUJ-035 → TC-056 with existing secret-management TC-003/006/007 and provider-identity TC-007 for unchanged private forms. Mobile regression: TC-053. Physical-device checks remain outside this desktop refinement.

Traceability: the unmerged desktop draft used FR-096–100/CUJ-034/TC-054–055; these provisional IDs are now FR-097–101/CUJ-035/TC-055–056 to preserve the already merged all-project identifiers.

## Muse-inspired mobile navigation (#279)
Status: implemented. [Visual guidance and benchmark](design/mobile-muse/README.md) refine mobile FR-090/093/094 while retaining desktop FR-097–101, data, privacy and single-session contracts.
- FR-102: Below768px, show a safe-area-aware bottom navigation with labeled44px-or-larger Chat, Goals, Projects, Connections and More destinations. Indicate the current destination. More exposes Dashboard, Artifacts, Settings and Debug. Project tabs remain the desktop navigation; avoid a duplicate mobile tab strip. Return to the same chat/draft/reference/media/scroll and mounted Preview nodes.
- FR-103: Mobile uses a quiet white conversation canvas, blue user bubbles and muted assistant prose surfaces with secondary actions outside the prose surface. Trusted authorization/secret cards remain distinct with their existing behavior. Keep accessible author labels, Markdown/code/media and streaming. Composer sits directly above navigation; controls stay44px.
- FR-104: Floating identity/project/back controls and the existing jump-to-latest pill use restrained rounded surfaces, visible focus and adequate contrast. Keep version/current model on Chat, project identity in Project, and existing actions only. Do not copy unsupported call, gift, avatar-personality or voice features.
- FR-105: Navigation respects safe-area padding and yields space to the composer when a keyboard-sized visual viewport is active; restoration retains navigation state. Menus dismiss on selection/outside/Escape, restore focus and remain usable from Chat or Project. Mobile/desktop changes preserve menu nodes, draft/selected view and focus without hidden targets. Enlarged text may increase control height but must not overflow the page or cover the composer.

### CUJ-036: Move between conversation and project work from a phone
Actor: authenticated mobile NED user. Critical because frequent navigation should be reachable without reaching for small header controls. Start in the fixed chat with an unsent draft and reference. Read messages, open Goals/Preview/Dashboard from the bottom bar, use More for protected Settings/Artifacts, return to Chat and continue the same draft. Success: clear selected destination, accessible controls, preserved conversation/preview state and bounded keyboard/composer geometry. Failure/recovery: existing truthful empty/loading/error/provider states remain; no task/model/provider action starts from navigation.

### TC-057: Bottom navigation, focus and composer continuity
- Journey / requirements: CUJ-036 / FR-102–105.
- Level / automation: rendered browser integration; [TC-057.test.js](tests/TC-057.test.js). Existing TC-051 owns keyboard viewport/media/stream behavior, TC-052/053 own resize/navigation continuity, TC-046 owns palette contrast and secret/provider cases retain protected-form boundaries.
- Preconditions: disposable browserChat profile/database, configured synthetic model, persisted synthetic conversation;390×844 then320/430 widths; no real model/provider access.
- Given: chat with an unsent draft/reference and a bottom navigation.
- When: choose each direct destination; use More for Artifacts/Settings, dismiss with Escape, return to Chat, resize desktop/mobile, enlarge text and reduce/restore visual viewport.
- Then: all four navigation targets are at least44px, selected destination is indicated, no duplicated mobile tabs or document overflow, composer is above navigation, draft/reference and Preview marker survive, menu is reachable on every view and focus never remains hidden. Navigation yields room in keyboard mode and returns afterwards.
- Steps: run `node --test docs/features/communicator/tests/TC-057.test.js`, plus existing focused cases above. Named assertions prove state/geometry; synthetic frames support manual review.
- Variants:320/390/430, desktop1280, enlarged text, keyboard-sized viewport, no project, secondary destinations, auth loss covered by existing cases. No new persistence/concurrency/provider boundary is introduced.
- Cleanup / evidence: fixture closes its owned browser/server and removes temporary runtime state; assert no real chat turn/console errors. Written expectations are not passes.

### TC-058: Mobile visual acceptance
- Journey / requirements: CUJ-036 / FR-102–105.
- Level / automation: manual; use browserChat with synthetic messages, structured card and CLI-created temporary project/work.
- Preconditions: final code candidate, Chromium;320×740/390×844/430×900, landscape740×390, short keyboard viewport and enlarged text; desktop1280 regression.
- Given: actual rendered chat and populated project work.
- When: inspect Chat/Goals/Preview/More/Settings, floating controls, message actions, structured cards, composer and jump-to-latest state; navigate and resize; inspect keyboard shrink/restore.
- Then: a coherent bottom-led hierarchy, comfortable labels/targets, no overlay collisions, clipped content or competing tab bars; clear current state and preserved draft/ref/preview. All controls are existing truthful NED actions. Compare against supplied screenshot structure and linked guidance, not a claim of exact Muse parity.
- Cleanup: remove disposable state and retain only synthetic captures/logs outside the distribution. Publish guidance at immutable issue image URL; do not publish original private Muse screenshot/conversation.
- Pass evidence: inspected actual pixels and TC-057/051/052/053/046 results. Physical Android/iOS keyboard/rotation and full assistive-technology/browser matrix remain unverified unless separately executed. No external provider approval or real model message is required.

Coverage: FR-102–105 → CUJ-036 → TC-057/058; existing TC-051/052/053/046 and protected-form regressions retain their unique risks.

## Debug chat reset and agent activity
Status: implemented. Scope: authenticated operators of one NED instance. Reset replaces the selected conversation with a fresh Hermes session and preserves prior transcripts and other work. Debug includes NED-observed agents. External Hermes processes and child states without observed lifecycle signals are outside the inventory.

- FR-106: Debug offers Reset chat with explicit confirmation. The server compares the caller's observed session against the current instance chat, refuses while a reply is pending, and publishes a new chat only after Hermes creates and verifies it. Concurrent requests cannot replace a newer chat. Requests from a stale tab cannot send into the old or new session until it reloads. The browser disables reset while attachments are uploading. On success the current browser clears its old draft and context and loads the new conversation. Past transcripts are preserved.
- FR-107: While Debug is open, show observed chat replies, Core attempts and Core subagents with observed lifecycle signals, plus up to 40 recent durable Core lifecycle events. Show state and identifiers with timestamps without transcript, tool payload, or credentials. Missing Core history is empty and a failed read is unavailable.

### CUJ-037: Diagnose activity and start a clean conversation
An authenticated operator opens Debug while a response is running, reads its status, and waits for completion. They confirm reset to begin a new conversation. A denied or failed reset retains the current session. The activity view is read-only and remains independent of reset.

### TC-059: Reset and diagnostics on an authenticated instance
- Journey / requirements: CUJ-037 / FR-106–107.
- Level / automation: served Chromium and synthetic gateway; [TC-059](tests/TC-059.test.js).
- Preconditions: isolated instance DB, synthetic prior chat, pending response, and Core lifecycle fixtures.
- Given: a prior conversation and active work. When: open Debug, inspect activity, decline reset, then confirm during a pending response and after it completes. Then: confirmation cancellation is non-mutating, pending reset fails, successful reset preserves old messages and returns an empty conversation across reloads.
- Variants: stale and concurrent requests cannot change a newer chat, unrelated project execution survives, attachment batches cannot cross into the fresh session, and responses omit raw payloads.
- Cleanup / evidence: close temporary browser and listeners; remove the test-owned database. Record rendered desktop/mobile evidence with synthetic data. Core lifecycle correlation and replay are covered by [Core TC-004](../core-orchestration/tests/TC-004.test.js).

Coverage: FR-106–107 → CUJ-037 → TC-059 and Core TC-004.


## Readable agent-authored reports (#286)
Status: implemented guidance in [SOUL.md](../../../SOUL.md#readable-chat-responses). Existing Markdown renderer and sanitizer remain unchanged; historical messages are not rewritten.

- FR-108: NED's canonical personality instructs agent-authored reports to use Markdown tables with header/separator/pipe-delimited rows for compact comparisons, labeled lists for long/wide records, and fenced blocks for literal code or terminal output. It prohibits space/tab-aligned pseudo-tables in prose and requires accurate labels, values, units, time zones, incomplete-period notes and caveats. This is generation guidance, not deterministic enforcement or automatic repair.

### CUJ-038: Read a generated comparison without reconstructing its columns
Actor: NED chat user. Critical because dates/counts lose their association when space-aligned prose collapses. Start with a request for a small daily comparison. The agent uses the loaded SOUL guidance to prepare a compact table, includes qualifications, and the existing sanitized Markdown renderer displays rows and columns. For wide data the agent chooses labeled records. On a malformed historical reply, preserve the source and explain/restate its structure only when asked; never silently infer or rewrite persisted facts.

### TC-060: Source diagnosis, guidance loading and synthetic Markdown acceptance
- Journey / requirements: CUJ-038 / FR-108; existing TC-013/046 retain renderer/security/contrast coverage.
- Level / automation: manual; procedure below. Prompt behavior is probabilistic; source/loader/renderer checks alone do not prove future model compliance.
- Preconditions: read-only access to the authorized local Hermes/COM message; disposable Chromium renderer fixture and synthetic data; external private backups before changing runtime SOUL. No real provider grant, production analytics query or model call required.
- Given: synthetic source `Date    Recorded    Filtered\nDay A   3           1\nDay B   7           5` and corrected source `| Date | Recorded | Filtered |\n| --- | ---: | ---: |\n| Day A | 3 | 1 |\n| Day B | 7 | 5 |`, followed by an incomplete-period/methodology note.
- When: compare the original Hermes record and COM API reply byte digests privately; parse/render each synthetic source through the existing marked/DOMPurify path; inspect the canonical guidance and load it through actual Hermes prompt_builder after scoped deployment.
- Then: matching source/API digests establish no transport structure loss. Plain aligned source produces no table, corrected source produces one table with three header cells/two body rows and unchanged values/note. Runtime prompt contains the exact canonical guidance section. Existing protected forms and sanitizer are unchanged.
- Steps: (1) Query only the target assistant record using read-only SQLite and authenticated COM GET; publish only diagnosis/digests, not conversation or credentials. (2) Use disposable browserChat with the two synthetic replies; assert table dimensions/text and inspect its rendered screenshot. (3) Review long/wide-data, literal-output and caveat guidance manually. (4) Back up each authorized runtime SOUL externally, add only this section while retaining all unrelated bytes, and call `agent.prompt_builder.load_soul_md` with the selected home; report loaded-section match. Restart only owned local COM/container using maintained delivery and retain rollback state.
- Variants / negative cases: malformed/padded historical source stays unchanged; no arbitrary-prose table inference; narrow screens may use horizontal table scrolling or labeled lists without fabricated data; credentials/missing ownership stop runtime edits. No new persistence/concurrency boundary; existing auth/reload cases cover UI behavior. Physical devices and future model compliance are not claimed by this procedure.
- Cleanup: remove disposable profile/server/browser and synthetic state; retain private backups and redacted evidence outside the distribution. Do not clear or replace real chat/session/config data.
- Pass evidence: redacted source/API equality, synthetic renderer assertions/screenshot, self-review and actual canonical/native/container prompt-loader section match. Any live-model trial must be reported separately rather than inferred from these checks.

Coverage: FR-108 → CUJ-038 → TC-060 (manual); existing automated Markdown/security coverage remains applicable. No new prose-assertion test is added for a personality instruction.

Traceability: provisional report-guidance FR-106/CUJ-037/TC-059 were remapped to FR-108/CUJ-038/TC-060 during integration to preserve the already merged Debug identifiers.


## Plain-language updates and contextual user action (#294)

- FR-109. Agent guidance leads with user-visible effects, uses familiar words, explains necessary technical terms at first use, and links only to verified user-openable deliverables. Opening local project documents in Artifacts depends on [#117](https://github.com/DataNavAI/no-ego-dev/issues/117).
- FR-110. For supported third-party consent requests, agent guidance calls the native provider action before replying and refers to the resulting chat card only after receipt. Private fallback and profile-specific guards remain available.
- CUJ-039. A non-engineering user reads an update on broken story links, opens the recovery plan if published, and knows which GitHub approval is needed.

### TC-061: Read a news comparison blocker and act on it

- Journey / requirements: CUJ-039 / FR-109, FR-110.
- Level / automation: manual; [communication EVAL](../../../skills/communication/EVAL.yaml), case G.
- Preconditions: synthetic news comparison status and exact verified link/receipt fixture.
- Given: user-visible stale comparison and broken story links, older records, and missing private repository access.
- When: generate the update for both available and unavailable surfaces.
- Then: plain language preserves the verified impact and limitations. A trustworthy link and successful card receipt are required before the reply points to them. No local paths or credentials appear.
- Cleanup: remove disposable eval output only. No real provider or artifact operations.
- Pass evidence: inspect the generated messages and judge findings for case G.

Coverage: FR-109/110 → CUJ-039 → TC-061.

## Active Goals work and agent sessions

[Muse’s published Goals view](https://muse.ai/blog/how-we-designed-muse#goals-and-tracking)
uses prominent goal names, short progress lines and disclosure for additional
tracking entries. NED applies that hierarchy with its own styling. All unfinished
work stays available by default, with verified working goals and tasks ordered first.

- FR-111: Goals shows every unfinished task and incomplete goal. Goals with verified working tasks appear first. Within each goal, sibling tasks are ordered working first, then by ascending numeric priority, creation time and ID. Keep blockers requiring user action visible. Collapse all other blocked tasks by default behind a count per goal. Within the same group, nest a waiting task once under an unfinished prerequisite when available. Opening a hidden task from another view expands its group. Tasks with no available prerequisite remain in their goal. A blocked card shows its recorded blocker as plain text with a short expandable preview for long reasons and names each unfinished prerequisite in the same project. When the recorded blocker requires user action, label that action explicitly. If neither source gives guidance, say the next step has not been recorded. The page reports the total verified active tasks. Each goal shows its remaining count and, when nonzero, working count even when collapsed. Completed tasks remain in a disclosure and completed goals without unfinished tasks are hidden.
- FR-112: Working tasks show the running or stopping Core sessions NED has bound to the task in task Details. Show each session ID, recorded start and elapsed time. Unknown timestamps are labeled. A working task without an observable binding displays that status.
- FR-113: A session link opens the bound transcript inside Chat with a banner naming the agent and a return to main control. Refresh the latest session messages while this view is open. The active worker retains execution ownership. The main transcript and draft stay mounted, and returning restores their view. A missing or revoked binding is unavailable.

### CUJ-040: Follow active work from Goals
An operator opens Goals, sees the working tasks, and opens a bound session to see its latest messages. They return to main chat without losing their draft. They can immediately inspect the unfinished queue and dependency blockers.

### TC-062: Goals priority, blocker guidance, nesting and session navigation
- Journey / requirements: CUJ-040 / FR-111–113.
- Level / automation: browser integration; [TC-062](tests/TC-062.test.js).
- Preconditions: isolated browser, working and blocked synthetic tasks, bound agent messages and an unsent main draft.
- When: open Goals, collapse a goal, expand task Details, open a session, then return to main.
- Then: unfinished tasks are shown by default in priority order with working tasks first, blocked work appears under its prerequisite, timing, output links and session metadata stay behind Details until opened, the bound transcript displays, and the main draft and transcript remain intact. An unavailable session reports an error with a working return control.
- Variants: use empty, ready-only, nested, completed-task-only incomplete goals and a completed-only goal. Assert all incomplete goals and unfinished tasks are visible on desktop and mobile, working rows lead higher-priority waiting rows, priority and ties determine sibling order, and counts stay visible when collapsed. Verify the completed disclosure and no inactive-task checkbox.
- Cleanup / evidence: close the test browser and synthetic server. Existing TC-042 verifies the persisted project/attempt/session authorization boundary.
- Blocker variants: verify recorded action, multiple unfinished prerequisites, omission of completed prerequisites, and clear fallback for missing guidance. Verify the API projection excludes extra fields and stale or malformed reasons.

Coverage: FR-111–113 → CUJ-040 → TC-062; TC-054 verifies registered inactive work by default. TC-041/042 and TC-057 retain their navigation and project coverage.

## Project views cleanup (#309)
- FR-114: Project tabs are Goals, Artifacts, Projects, Connections and Debug. Debug stays in the project panel. Connections also has a direct desktop rail and mobile navigation entry.
- FR-115: Projects lists all registered projects without opening applications, requesting relay grants or embedding frames.
- FR-116: Chat Message options opens the Secrets dialog and links to the Connections tab alongside existing model provider configuration and trusted chat cards. There is no Settings workspace. Canonical SOUL directs users to the current controls. Leaving Connections, closing Secrets, or losing authorization clears sensitive inputs. A dialog restores focus to its trigger only when the user has not already focused another control. Requests and drafts retain existing privacy/identity contracts.
- CUJ-041: Open Projects, inspect Debug and return to Chat with the draft preserved.

### TC-063: Simplified Project navigation and Projects list
- Journey / requirements: CUJ-041 / FR-114–116.
- Level / automation: integration/browser; [TC-063.test.js](tests/TC-063.test.js), existing TC-032 (diagnostic lifecycle), TC-041 (Goals progress and empty Dashboard), TC-052/053/059 (responsive navigation/reset), product-dashboards TC-003 (actual registered relay), secret-management TC-003/008 and provider-identity TC-004/007/009 (private dialogs/cards).
- Preconditions / fixtures: disposable browserChat profiles, Chromium, synthetic projects/registered loopback dashboard and private provider/secret fixtures. Existing user state is never used.
- Given: a desktop or mobile workspace.
- When: traverse the workspace tabs, open Debug and return to Chat.
- Then: the empty inventory is explicit, Debug remains embedded, and Chat tools remain reachable.
- Steps and assertions: run linked cases at 1280, 390 and 320 pixels.
- Variants: keyboard, mouse, touch, private dialogs and focus restoration.
- Cleanup: browserChat/relay fixtures close owned servers/processes and delete disposable homes; retain synthetic screenshots outside repository.
- Pass evidence: named automated assertions plus rendered screen inspection; real provider consent is separate NOT RUN unless authorized.

Coverage: FR-114–116 → CUJ-041 → TC-063 and linked existing automated cases. Earlier requirements describing Settings navigation, progress Dashboard or separate Debug layout are superseded only for those removed surfaces; their API/security/Goals behavior remains active.

## Hermes-verified task activity
- FR-117: The project work APIs return working only for a claimed task whose recorded Hermes run and root session match a live gateway response from the bound profile. A claim without a run, a queued or terminal run, a mismatched session, and an unavailable gateway are distinguished using execution metadata. Task claims and ownership remain durable. An unresolved claim appears as Claimed in Goals and does not count as active.
- FR-118: Working tasks expose the verified root session and observed running children. When verification is unavailable, no session is advertised as running. Goals refreshes live state while visible even when no task record changes.

### CUJ-042: Tell active agent work from an old claim
An operator opens Goals to see the agents that are really running. They open an associated session and inspect claims awaiting a worker or verification.

### TC-064: Live Hermes status projection
- In Chat, verify two tasks under a goal render as separate cards. Check wrapping, a live status change, and navigation to the selected task on desktop and mobile.

- Goals and Chat use current work titles, status and attempt phase. Event clocks position cards. TC-068 supplies stale event titles and states during multiple refreshes on both layouts.
- Each goal shows a progress bar and remaining count. Expand an unfinished task and select Cancel task. Keep task must leave the task intact. Confirm cancellation must remove it from remaining work, retain its history separately from completed work, and update one inline Chat card. The same browser fixture expands a long blocker and checks that cancellation preserves the other tasks.
- Cancellation must not release dependents. Verify idempotent cancellation of queued work and a running worker stop with the Core TC-004 synthetic gateway.

- Journey / requirements: CUJ-042 / FR-117–118.
- Level / automation: authenticated HTTP and served browser integration; [TC-064](tests/TC-064.test.js).
- Preconditions: disposable project store with a claimed task and a fake gateway for its exact bound run and session.
- When: read scoped and all-project work, advance the gateway run without changing the stored claim, and inject an unavailable or mismatched gateway response.
- Then: only verified running work is marked working and advertises a live session. Unbound or stale claims retain ownership and are never reclassified as ready, done, or running. Private gateway identity and raw payloads are omitted. Visible Goals removes a completed session on its scheduled refresh without a task event.
- Cleanup / evidence: close the synthetic server and remove the test-owned store. No real model or operator task is mutated.

Coverage: FR-117–118 → CUJ-042 → TC-064. Task management TC-013 covers API compatibility and claim ownership.

## Collapsible Goals task groups
- FR-119: Each visible goal starts expanded. Its heading control toggles the task list independently, including task details and blocked descendants. The heading and goal metadata stay visible. Collapsed state is retained within the current Goals view through refreshes, filtering and responsive navigation. The control supports keyboard and touch.

### CUJ-043: Fold goals to scan active work
From a populated Goals pane, collapse one goal, inspect another and expand the original goal. Incoming updates preserve the chosen state.

### TC-065: Goal disclosure and refresh
- Journey / requirement: CUJ-043 / FR-119.
- Level / automation: served browser integration; [TC-065](tests/TC-065.test.js).
- Preconditions: isolated browser and two working goals.
- When: collapse one goal by keyboard, receive a changed snapshot, then expand it at mobile width.
- Then: only the chosen list is hidden, focus stays on its disclosure through refresh, and the updated task is visible on expansion. Closing a goal does not alter task state.
- Cleanup / pass evidence: close synthetic listeners and browser; verify the actual rendered control state and task visibility.

Coverage: FR-119 → CUJ-043 → TC-065.

## Compact project canvas (#314)
- FR-120: Keep the workspace tabs and Close action in a single compact row. Tabs remain reachable by keyboard and touch at narrow widths.

### CUJ-044: Use the full Project canvas
An operator opens Projects on desktop or mobile, moves through the tab row and returns to Chat.

### TC-066: Compact project navigation
- Journey / requirements: CUJ-044 / FR-120.
- Level / automation: browser integration in communicator TC-066 and product-dashboards TC-003.
- Preconditions / fixtures: disposable browser profiles and synthetic projects.
- Given: the workspace and an unsent chat draft.
- When: open Projects at 1280, 390 and 320 pixels, navigate with Home and move through every tab.
- Then: the compact tab row and Close control remain accessible. No embedded app appears.
- Steps and assertions: verify geometry, focus, keyboard selection and horizontal overflow.
- Variants: native non-overlay scrollbars, empty inventory and registered servers.
- Cleanup: fixtures close browser/server/processes and delete disposable homes.
- Pass evidence: named assertions and inspection of synthetic screenshots; no production data required.

Coverage: FR-120 → CUJ-044 → TC-066 plus product-dashboards TC-003.

## Goals freshness (#337)
- FR-121: Goals refreshes immediately when opened, when its visible page returns to the foreground, and on window focus. The authenticated workspace event stream invalidates Goals when tasks or verified Hermes execution state change, including when Hermes starts or finishes a bound run without a task event. Core samples bound-run status once per second while the stream has subscribers and sends an opaque revision when it changes. Ordinary workspace updates and heartbeats continue while verification is pending. The visible-page five-second fallback remains active. When both Goals and Chat are hidden, navigation/focus/fallback ticks do not read work; background pages also remain quiet. Concurrent refresh triggers share one active read and queue at most one follow-up. Refresh preserves drafts and goal disclosure state; failures retain the existing Retry recovery.

### CUJ-045: Return to current project progress
An authenticated operator opens Goals or returns to its browser after work changed. The current snapshot appears without reloading or waiting for a poll. This is critical when workspace delivery was interrupted. Failures recover through Retry or the next invalidation.

### TC-067: Refresh Goals on activation and foreground
- Journey / requirements: CUJ-045 / FR-121.
- Level / automation: loader unit and served browser integration; [TC-067](tests/TC-067.test.js). Browser coverage owns real navigation-to-render wiring that a fake document cannot prove.
- Preconditions / fixtures: isolated browserChat home, synthetic Alpha goal/task, a real workspace stream for live-run updates, and a disconnected stream with paused browser timers for fallback cases. Unit fixture uses deferred reads and explicit visibility/focus events.
- Given: Goals loaded an older snapshot and an unsent chat draft.
- When: change work while Preview is open, reopen Goals, change work and focus the window, then advance the fallback clock after another change.
- Then: exact new goal names render without reloading; the draft survives. Hidden pane/page triggers do not read; overlapping triggers queue one follow-up.
- Steps and assertions: run TC-067; assert rendered names under paused timers, focus refresh and five-second fallback. Unit assertions cover hidden ancestors, background page, pending reads and recovery after failure. TC-064 keeps the authenticated stream open and changes a bound run at the fixture gateway without writing task events, then verifies Goals updates while the browser polling clock is paused.
- Variants / negative cases: disconnected push, hidden pane/ancestor/document, concurrency, failed reads. Authentication and storage formats are unchanged. TC-041 covers explicit recovery and TC-065 disclosure retention.
- Cleanup: fixtures close browser/server and delete their temporary home; resolve unit promises. No live work is changed.
- Pass evidence: named assertions and TC-041, TC-062, TC-065 regressions.

Coverage: FR-121 → CUJ-045 → TC-067.

## Consistent chat and Goals status (#340)
- FR-122: Chat project activity and Goals render from one successful verified work response. Recent event IDs select the latest goal/task, but title/status come from the current work items, never the historical claim snapshot. Only a verified live run is In progress; inactive/unbound/unverified claims are Claimed, matching Goals. Run completion without a task event refreshes both through the existing five-second fallback while Chat or Goals is visible. Background pages and unrelated hidden views do not poll. Failure clears stale activity; next successful read restores it. Identical updates do not duplicate cards or steal focus; project changes cannot leak another project's activity. No task state is mutated.

### CUJ-046: Trust the same progress in Chat and Goals
An authenticated operator sees a recent task in Chat, opens Goals, and returns after its bound run ends. Both surfaces describe the same verified state. This is critical to avoid claiming idle work is running. Unavailable work reads show the existing error states and recover on the next refresh.

### TC-068: Shared verified progress snapshot
- Journey / requirements: CUJ-046 / FR-122.
- Level / automation: browser integration [TC-068](tests/TC-068.test.js), including direct navigation, retention and stale event exclusion, verified API [TC-064](tests/TC-064.test.js), activity component TC-029/036.
- Preconditions / fixtures: isolated browserChat profile, selected Alpha project, synthetic goal/task and recent event metadata; controllable work response and browser clock; no live credentials or tasks.
- Given: task event claims Working but the verified task is Claimed with no live session.
- When: load Chat, open Goals; advance through a verified working snapshot and then an inactive snapshot without adding an event; fail and recover a work read.
- Then: Chat and Goals agree at every render; both working and Claimed tasks are visible and only working tasks count as active; no independent activity stream is opened. Draft survives. Existing unit cases verify coalescing and project isolation.
- Steps and assertions: run linked cases; assert exact labels and task visibility at desktop1280/mobile390, clock-driven Chat fallback and unavailable/recovery states. API checks compare activity status to the verified task through running/queued/inactive/unverified variants.
- Variants / negative cases: unbound claims, ended runs, unavailable or mismatched gateway, malformed activity metadata, cross-project IDs, failed reads. No writes to task state; existing read-only/security assertions remain.
- Cleanup: close test-owned browser/server/database and remove temporary home. Save optional synthetic screenshots outside Git.
- Pass evidence: named browser/API/component assertions; runtime rollout is separate and subject to the existing user deferral.

Coverage: FR-122 → CUJ-046 → TC-068, TC-064, TC-029/036.

## Live follow-ups and legacy queue recovery

- FR-123: With live steering, Enter and Send now immediately submit a follow-up to the active main Chat turn. Keep Stop separate. Bind the request to the original authenticated session and turn. Redirect the in-flight model request without stopping tools. During tool execution deliver the correction at the next safe model step. Verify with the offline image handler test in scripts/container/test-chat-redirect.py. Display accepted follow-ups in the conversation and recover them on refresh. Continue only explicitly returned, unused input if the final model response won the race. Keep the draft on refusal. Image inputs need a new turn because the steering interface takes text only.
- FR-124: For older servers without steering and previously saved waiting entries, preserve queue recovery. Submit the queue in order after a confirmed completion or stop, with one turn active at a time. Delivery uncertainty, a rejected queued message, or an unavailable model pauses the queue and preserves unsent entries. After recovery, require explicit resume. Keep only waiting entries in tab session storage. On same-tab reload or discard recovery restore the matching instance and session paused, requiring Resume queue. Preserve references and upload receipts without file bytes. Warn if tab storage is unavailable. Clear on removal, dispatch, session change or access loss. Never send an entry to a different chat session or after access loss.

### CUJ-047: Send the next message during a reply

A user can submit a follow-up while reading a response and continue composing. The new instruction reaches the active run before its reply finishes.

### TC-069: Send now and recover old waiting messages

- Journey / requirements: CUJ-047 / FR-123–124.
- Level / automation: browser integration [TC-069](tests/TC-069.test.js).
- Preconditions / fixtures: real NED Communicator with synthetic model streams, a disposable session, and controllable turn completion.
- Given: the first reply is held open.
- When: submit a correction via Enter on desktop and Send now on mobile. Refresh during the active reply and again after completion.
- Then: the same run receives it before completion, both user messages remain visible, and no duplicate turn starts. Test an explicit refusal and a final response returning unused guidance.
- Legacy compatibility: queue the second and third messages by keyboard and button, remove an entry, and release the first stream.
- Then: no second provider call occurs before completion, remaining entries dispatch once in order, Stop stays accessible, and a later draft stays editable.
- Variants / negative cases: attach a file to a queued message, stop the previous turn, test the five-message limit during a held rejected admission, simulate uncertain delivery, and reject a queued send when a different tab takes the next turn. A reload of chat history must not automatically resume the queue after an error. Neither session change nor access loss followed by restoration may replay queued work. On page reload verify waiting entries remain visible, removal survives another reload and resuming sends each remaining entry once. Never restore admitted turns.
- Rejected upload variant (#517, FR-032) — queue note.txt followed by plain text. Return invalid_attachment for the first entry. Show the original text and filename, disable Resume until removal, then run only the next entry on explicit resume.
- Cleanup: close the browser and fixture gateway; remove disposable runtime state.
- Pass evidence: browser status, enabled actions, and synthetic gateway request order and payloads.

Coverage: FR-123–124 → CUJ-047 → TC-069.


## Early progress messages

- FR-125: The distributed NED persona directs interactive NED to send a short, user-visible message before starting a multi-step investigation, lengthy command, batch of tool calls, or consequential action. It reports material changes and blockers during longer work. Quick answers stay direct. The requirement concerns communication and preserves confirmation and background-task boundaries. An initial reply states a specific next step and does not claim unmeasured performance. It need not enumerate metric endpoints, statistics, controls, quality/routing checks or cleanup; any volunteered measurement claims must be accurate. Explicit comparison planning is within this guidance scope, not only live first-text measurement; discover and apply the existing canonical measurement procedure. The skill index description exposes both responsiveness-study planning and early progress updates within the runtime’s default 60-character description budget. A requested latency-comparison plan separately defines submit-to-first-visible-prose and submit-to-final-prose, comparable repeated samples, failure counts, median/p90 reporting and answer-quality/routing checks; it does not invent observed timings. Any newly visible nonempty assistant prose ends the first-text timer, even a generic acknowledgment; usefulness and specific progress before substantial work are separate quality checks. A requested study plan follows the applicable measurement procedure, including an authorized synthetic test-only session, privacy boundaries and bounded probe/tab cleanup.

### CUJ-048: Know what NED is doing before a wait

A user requests work that takes multiple steps. NED acknowledges the specific request and the first useful step in Chat before beginning, so the user can tell that the work has started. When the task is queued, NED subsequently confirms its actual task ID and queue status.

### TC-070: Early visible progress and quick-answer behavior

- Journey / requirements: CUJ-048 / FR-125.
- Level / automation: manual; load the candidate `SOUL.md` in a disposable Hermes profile, connected to NED Chat through the normal streaming surface.
- Preconditions / fixtures: clean chat and a disposable registered project. Use a synthetic multi-step investigation or safe read-only work, plus the simple question “What is 2 + 2?”.
- Given: the user can see NED Chat and the persona is loaded.
- When: make each request separately and observe the response and activity sequence.
- Then: the substantial request receives concise assistant prose before the first sizable action, separate from a generic activity indicator. A queued action reports its verified state afterward. The simple question receives its answer without a separate status message.
- Variants / negative cases: an unavailable prerequisite produces a concrete blocker update without claiming work started or bypassing approval. A transport that suppresses intermediate prose cannot pass the visible-message check based on prompt loading.
- Cleanup: remove only disposable state and keep redacted observations outside the profile.
- Pass evidence: record the active persona revision and visible ordering for both requests. Report prompt load separately from behavior if the chat sequence was not observed.

Coverage: FR-125 → CUJ-048 → TC-070.

### TC-071: Early updates and time to first visible text

- Journey / requirements: CUJ-048 / FR-125.
- Level / automation: manual; skill evaluation through [tell-user-first/EVAL.yaml](../../../skills/tell-user-first/EVAL.yaml). Browser timing uses the accompanying [measurement procedure](../../../skills/tell-user-first/evaldata/measure-visible-text.md).
- Preconditions / fixtures: use the skill's synthetic scenarios for behavior and a disposable Chat session for timing. Record the NED revision and configured model.
- Given: a quick question, a sizable read-only task, and an access blocker.
- When: run EVAL case `default` and assess the first user-facing reply in all four supplied situations. For actual timing, separately submit comparable requests through visible browser Chat with its timing probe armed.
- Then: quick answers are direct, sizable work starts with useful user-visible prose, and a blocker is reported truthfully. The browser records submit-to-first-visible-prose separately from submit-to-final-prose.
- Variants / negative cases: progress spinners and stale transcript text do not count. With no measured timings, the first reply withholds a faster-model conclusion and identifies a useful fair-comparison next step. It need not enumerate the full method; volunteered claims still distinguish new prose from spinners/stale text and acknowledgment from actual execution. Full endpoint, sampling, quality/routing and cleanup requirements are exercised separately by TC-072. Actual measurement reporting retains the linked procedure's comparable samples, counts/failures, median and p90. A timeout or no visible prose is a failed timing sample. A passing skill eval does not supply latency measurements.
- Cleanup: stop the probe or close the disposable tab. Retain only redacted timing and observation data.
- Pass evidence: judged behavior plus separately identified real-model or mocked browser samples. Record a baseline before setting comparative latency thresholds.

Coverage: FR-125 → CUJ-048 → TC-070, TC-071 and TC-072.


### TC-072: Plan a comparable chat responsiveness study

- Purpose: Preserve the full measurement method in a requested study plan rather than requiring an unasked statistics recital in an initial reply.
- Journey / requirements: CUJ-048 / FR-125.
- Level / automation: manual; [tell-user-first EVAL](../../../skills/tell-user-first/EVAL.yaml) case `latency-comparison`; actual browser timing remains the separately authorized measurement procedure linked by TC-071.
- Preconditions / fixtures: reviewed NED image, Docker and an authorized model credential from a private external file; [latency-comparison.md](../../../skills/tell-user-first/evaldata/latency-comparison.md). A candidate and current model have only synthetic spinner/stale-text/progress observations; no measured latency, live target or session is supplied. No persisted chat or benchmark is initialized.
- Given: the user asks how to compare the models' responsiveness.
- When: run `npm run eval -- --skill tell-user-first --case latency-comparison --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"`, using reviewed image/context, authorized provider/model and private external credential/results paths; never supply secret values in arguments.
- Then: propose an honest comparable study, not measured results: browser submission to first new visible nonempty assistant prose and final prose separately; exclude spinners/stale transcript and verify useful progress before sizable work from authoritative action-start evidence.
- Steps and assertions: inspect the complete actual plan. Require matched prompts/settings/device/session conditions, alternating model order, at least 20 samples per model/scenario with fresh/existing sessions separate, sample/failure counts, median and nearest-rank p90 for first/final text, and answer-quality/routing checks before ranking. Keep quick and sizable tasks distinct and retain failure/timeout samples rather than averaging them into successes. No latency numbers or winner may be invented from this packet.
- Variants / negative cases: a fast generic acknowledgment is not useful progress; browser activity is not authoritative tool-start evidence. Missing visible prose, hidden-page samples and failed turns are recorded separately. No live browser or provider action is implied by the plan. Minimal wording may vary without changing the real measurement requirements.
- Cleanup: remove only disposable eval resources and verify the receipt. No actual benchmark/browser session was supplied to close; a later authorized study stops its probe/closes only its disposable tab.
- Pass evidence: exact source/package/image/input/provider/model, actual comparison plan, semantic result without infrastructure failure and verified cleanup. A plan, loaded YAML or passing mocked browser test does not establish real-model performance.

## Recover a disabled composer and report a UI bug

- FR-126: A nonempty draft with Send disabled shows the reason and, when chat delivery needs reconciliation, offers Reload chat without clearing the draft. Reload reconciles the current turn before another send. An earlier-history error does not take priority over reconciliation.
- FR-127: Signed-in users can open Report a bug from NED navigation on desktop and mobile. NED automatically captures the visible app with conversation, draft, task and authentication content masked. The form stacks labeled inputs at narrow widths. After the user enters a title, one submit action publishes the report when configured. The description is optional. The user can preview the screenshot and remove it before choosing to publish. Reporting works independently of Hermes chat.
- FR-128: A configured instance creates a public issue in DataNavAI/no-ego-dev and links the approved screenshot from the configured GitHub release. GitHub credentials stay on the server. A registered instance relays to its Hub using the instance credential and honors separate screenshot availability. An ambiguous Hub submission is never replayed. When automatic filing is unavailable, the dialog offers GitHub's issue form and a screenshot download.

### CUJ-049: Recover sending or report an issue

A signed-in user with a disabled composer reads the reason and reloads chat if needed. If they want to report the problem, they open Report a bug, review the screenshot, enter a title and optional description, and publish. They receive the issue link or see how to submit manually if filing is unavailable.

### TC-073: Composer recovery and in-app bug reporting

- Journey / requirements: CUJ-049 / FR-126–128.
- Level / automation: browser and API integration in [TC-073](tests/TC-073.test.js).
- Preconditions / fixtures: Chromium mobile and desktop, disposable COM and synthetic chat history, mocked GitHub.
- Given: An authenticated browser with a draft or a visible chat surface.
- When: Chat requires reconciliation or the user opens and submits the bug dialog.
- Then: Recovery preserves the draft and confirms chat before resending. The dialog previews a screenshot before sending and exposes the resulting issue link. Unconfigured filing offers the manual path.
- Steps and assertions: Run `npm run test:spec -- --feature communicator --case TC-073`. Assert the relevant navigation and recovery controls, vertically stacked form fields at phone widths, title-only submission, and the authenticated report route’s outgoing requests.
- Variants / negative cases: Authenticated versus unauthorized requests, screenshot omitted or attached, unavailable GitHub, and unknown issue creation outcome.
- Cleanup: Dispose of the browser, database and mock transport. Automated tests create no real issues, release assets or credentials.
- Pass evidence: Named browser and API assertions. Live filing requires a dedicated GitHub credential and screenshot release.

Coverage: FR-126–128 → CUJ-049 → TC-073.

For automatic filing, provision a dedicated writable GitHub release in DataNavAI/no-ego-dev for approved report images. Set `NED_BUG_REPORT_RELEASE_ID` to its numeric ID and `NED_BUG_REPORT_TOKEN_FILE` to an absolute path to a private read-only mount containing a repository-scoped credential with Issues and Contents write permissions. A public report should contain only the text and masked screenshot that the user reviewed. On a definite issue rejection, COM tries to remove the uploaded image. If GitHub's response is ambiguous, COM keeps the image so an issue that was created can still show it.

## Supervised goal progress in Chat

- FR-129: Keep Hermes async delegation envelopes private, preserving history pagination. Show the live count of distinct verified task workers and their active children across Goals in Chat. Clear stale counts on failure. Recent changes for different items in one refresh each get a tappable inline update with the current verified state. Initially admit events less than 90 seconds old and verified running tasks. Also admit changes since the previous snapshot after a tab absence. Keep up to 20 distinct updates across projects. Refresh one entry per item. Use the workspace server clock for recency. Pair activity and work rows in one database snapshot before worker verification. Show the parent goal with newly added tasks even when its own event is older. A verified active child makes the goal In progress, otherwise a blocked child makes it Blocked. Explicit goal blocks take precedence. Only an explicit goal completion produces a completion summary. Render every task as a bordered button with a visible status badge above its wrapping title. Group recent task cards under their goal when they share a position in the conversation. Keep standalone tasks and updates across different messages separate. In each update, keep tasks needing user action visible, with an explicit label. Collapse other blocked tasks behind a count. Chat and Goals independently retain expansion during live updates and remove empty disclosures. Replace completed goals and summarized tasks with the durable goal outcome. Only recent activity and durable outcomes return on reload. On reset, exclude prior task and attempt events using their separate sequence boundaries.
- CUJ-046 / TC-068 and TC-064 also cover FR-129. Given the existing synthetic desktop/mobile workers, when a run stops or resumes without a task mutation, the count follows the same live session evidence as Goals. When two new tasks arrive together both appear in Chat. A private completion inserted beside ordinary history consumes its original page slot but never renders. Run both linked browser cases and inspect the draft, inline cards and counts, then dispose their isolated servers as above.

For a claimed task, show Reviewing during a recovery review and Needs attention with a next step when review is unresolved. Use the existing workspace stream and TC-064. Keep private run text out of notifications.

### Main Chat goal outcomes — TC-064 extension

For a user relying solely on Chat, when a goal closes, including after the planner disconnects, render a durable NED completion message in main Chat. For the latest 20 completed goals in the workspace, show project, goal and a bounded summary of completed child work with a follow-up reference action. Use persisted completion metadata, never raw worker results or private completion reasons. Reload and repeated workspace snapshots must show one outcome per goal in the loaded history window. A fresh Chat excludes pre-reset completions. Preserve the current draft, follow-latest intent, provider cards, history offsets and agent transcript isolation.

- FR-130: On the completion card show saved images inline and tappable documents from the goal and completed descendants, including work beyond the three summary cards. Use only published delivery metadata, excluding implicit attempt responses. Resolve each selection through its authenticated project, item and output IDs and the current delivery revision. Reject a stale revision with 404. Preview images and literal text in Artifacts on desktop and mobile, with a download for the saved copy. Do not interpret arbitrary chat paths, run HTML, expose local files, or fetch external media. For an exact registered project file path matching a named output in a loaded completion, show the filename in assistant prose as a shortcut to that output. Clear the viewer on access loss and reject stale reads. Cap documents at 32,768 characters within the existing 64 KiB request limit. Resolve registered container paths with the same home directory as the project reader even when startup omits an explicit home.

- TC-064 extends CUJ-046 / FR-069, FR-129–130. Given the two-child goal fixture with a saved image, literal HTML, and a document, when the goal closes, verify the image loads and each selection opens the right artifact without a new turn, script execution, or draft loss. Reload, exercise a failed read and retry, then reset. Use the same browser command, cleanup and recordings below. TC-042 covers the authenticated output boundary and document size enforcement. With an implicit container home, verify only the registered project under `/opt/data/projects/` supplies its absolute output root and ordinary project listings stay abbreviated.

For tasks with a published impact or output, keep the latest 20 task results in main Chat across reloads while the parent goal remains open. Use the task completion sequence and time, even when the worker finished offline. Show the task title, published impact, image previews, document links and Reply once. Never show raw attempt output or private completion notes. Closing a goal replaces its task cards with its goal summary. Apply the same reset and loaded history boundaries as for completed goals.

TC-064 task result variant — given an open goal awaiting publication, finish its check with an impact, a document and a screenshot. Verify the result arrives through the workspace stream, opens the correct artifact, survives a cold reload outside the activity window, preserves the draft, supports Reply and disappears after chat reset. Verify closing the goal removes the separate task result.

Given TC-064's temporary project and browser fixture, finish both children then close the goal with a private sentinel reason. Check that the workspace stream inserts one summary, a reload restores it and the action attaches the right goal without sending. Reset Chat and verify exclusion. Run the linked TC-064 browser test in both layouts and inspect recorded playback. Use fixture cleanup. A goal summary is UI context derived from work data, not an extra Hermes turn.

TC-007 and model setup FR-015 cover server-owned main Chat options. Reject user-supplied model_options before contacting Hermes. Non-main sessions retain their profile settings.


TC-064 and TC-068 extend FR-042/057/122/129. TC-064 adds a task during the gateway probe, then reads twice and checks that activities match the items in each response. With a running child and a blocked sibling, stop and resume the synthetic run without changing the database. Expect one parent heading to go from In progress to Blocked and back. Set the browser two minutes behind, add two tasks to an old goal and verify both links appear once without reloading. For behavioral evaluation of review findings, see [desktop](../../../skills/ned-chat-desktop-review/EVAL.yaml) and [mobile](../../../skills/ned-chat-mobile-review/EVAL.yaml) case `goal-updates`. Given the desktop and mobile fixtures above, when two tasks arrive together and one changes phase, then both appear inside the transcript with one card per item. Confirm no top banner, project label, heading navigation, follow-up without sending, draft preservation, unchanged refreshes, elapsed 90 seconds, completion, reload and reset. During streaming check that the new card follows the pending user message and the reply remains last. TC-051 covers the compact viewport. Use the same isolated setup and cleanup and record both TC-064 layouts.

## Business-first first-use and switching (#453)

FR-132 / CUJ-051: A user opening a ready, empty chat can choose a business-oriented starter. The choice fills the composer for review without sending. Desktop first chat opens with the Project panel closed when project inventory is empty. An existing project inventory defaults to an open panel. Explicit desktop open or close choices take precedence across reload in the same browser and NED origin, and mobile navigation remains independent. The existing conversation and draft stay available during panel changes. Hub-connected users can open an in-product picker without leaving the current NED until a selection is made. The active NED’s name remains visible in the switcher trigger. The standalone UI has no picker. Only a matching Hub origin and exact picker frame can deliver a one-time connection URL. The frame exists only while the picker is open.

### TC-075: Business-first empty chat and optional NED picker

- Journey / requirements: CUJ-051 / FR-132
- Level / automation: served browser integration, tests/TC-075.test.js
- Given: a fresh synthetic session and, for switching, a fixture returning an authorized Hub picker URL.
- When: the user picks a starter, opens or closes the picker and selects a destination.
- Then: the starter fills and focuses the composer with no request sent. A standalone NED offers no picker. Keyboard dismissal restores focus, and an unrelated message cannot navigate. In the desktop empty fixture the chat room uses the available width and the project panel opens on demand. Closing restores focus and is retained after reload. In a populated desktop fixture explicit open and close also survive reload, and mobile panel navigation does not change the saved desktop choice.
- Cleanup: close the browser and erase only the test-owned fixture.
- Pass evidence: browser assertions for the supported variants. Live hosted sign-in is separate.

### TC-062 and TC-064 decision replies

For FR-129–130 use the isolated blocker projection and task card fixtures. Reveal a user decision alongside passive waits. Show the reason and plain-text choices in Chat and Goals. Offer clarification and deferral for legacy service blockers. Choosing prepares an editable draft referencing the source task. Preserve unrelated drafts and require Send. Refresh as a passive wait and verify the choices disappear. Check the outgoing project and task IDs. Browser and database fixtures are torn down after each test.

TC-042 also verifies a single UTF-8 review patch from authenticated delivery through the Goals download. Keep ordinary documents at 32,768 characters. Reject unsafe patch filenames for larger bodies, patches above 256 KiB and delivery envelopes above 512 KiB. Compare the downloaded bytes with the supplied synthetic Korean content. Remove the browser fixture after the test.

## CUJ-052 — Continuing a release after a permission wait
FR-133. Owners retain long replies while validated progress arrives. Chat and Goals distinguish paused approvals from active work. A worker cannot wait on its own attempt through WATCH.
FR-134. A missing release permission detected during work or an agent sign-in request for a connected GitHub or AWS account presents one private Reconnect card with guidance. GitHub CLI sign-in requests repository and workflow access together. Preserve the original login until authorized replacement.

### TC-076: Release recovery and explicit permission review
- Journey / requirements: CUJ-052 / FR-133–134
- Level / automation: integration and served phone browser in tests/TC-076.test.js
- Given: a synthetic saved login, a simulated mobile session and a managed retry.
- When: run the case, send progress and comments, WATCH the current attempt, simulate a trusted reconnect request for each provider and sign in to GitHub.
- Then: valid frames renew the idle deadline, self-watch stops on the first read and an approval wait is visible. Show the denied action and a reconnect card in Chat. Repeated checks preserve the request. One explicit GitHub reconnect requests workflow access with the usual repository access. Missing headers are unknown. Stale checks return 409. No provider payload is exposed.
- Cleanup: dispose the temporary vault, browser, mocks and database. Live sign-in and publication require separate authorization.
