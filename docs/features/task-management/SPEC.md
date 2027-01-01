# Feature: Project task management

Status: implemented — shared SQLite revision supersedes the Beads prototype
Related issue: [#111](https://github.com/DataNavAI/no-ego-dev/issues/111)

## User outcome and scope

Humans and Hermes agents maintain durable goals, subgoals, tasks, discovered issues, dependencies, ownership, blockers, and progress through the NED CLI. NED remains a Hermes profile. The user's shared-database requirement supersedes the historical Beads recommendation: no Beads executable, adapter, metadata, or runtime service is used.

One NED database per selected agent runtime defaults to `<agent-home>/.ned/ned.sqlite`; standalone without agent context retains `~/.ned/ned.sqlite`. [Agent runtime home](../agent-runtime-home/SPEC.md) governs detection, explicit `NED_AGENT_HOME`, ambiguity, invalid paths and isolation (#150, TC-001/002/003). Configure only the DB location with `NED_DATABASE_URL` or a task command's `--database`; the explicit flag takes precedence. `file:` URLs and filesystem paths are supported. Other database engines, remote SQL servers, dashboards, credential brokering, external tracker synchronization, deletion/reparenting, and automatic import of previous stores are outside this revision. Existing data is left untouched; migration requires a separately reviewed import procedure. Shared storage within one runtime does not mean actor authentication, tenant authorization or cross-agent synchronization.

Supporting usage: [tasks.md](../../tasks.md). Implementation: [tasks.js](../../../src/tasks.js), [database.js](../../../src/database.js), [task-cli.js](../../../src/task-cli.js). Colocated automated cases live in [tests/](tests/). Automated cases are credential-free; TC-012 separately evaluates agent behavior using synthetic state, without live-provider calls or real profile changes.

## Requirements

### Core API transport extension
CLI commands retain their existing syntax, actor ownership, project identity, profile isolation, JSON output and graph semantics, but use authenticated Core HTTP rather than a CLI-owned task service. With no `--api`/`NED_CORE_URL`, the CLI starts a command-scoped loopback Core backend without a coordinator, uses the same HTTP handler, then closes it. This is an explicit default mode, not a network-failure fallback. Configured servers are loopback-only and must match the selected runtime and expected DB fingerprints before any command. No daemon, model calls, reconciliation or automatic enrollment is required for normal tracking.

- FR-015: All ordinary goal/task/subgoal/issue/status/tree/ready CLI reads and writes route through Core's task-management API. Preserve initialization, typed reads, dependencies, blockers, atomic ownership, completion fences and existing records. Core is the only command persistence owner; do not copy/migrate stores or edit project instructions. Explicit actor labels are retained, not replaced with the coordinator actor.
- FR-016: Configured API failure, profile/DB mismatch, invalid URL/auth or uncertain mutation must fail without direct-DB fallback, redispatch or secret disclosure. `--request-id` supports explicit same-command replay. Mutation and stored response commit atomically; changed payload/operation under the same project/actor/key conflicts. Default generated request IDs appear in uncertain-response errors for recovery; users inspect authoritative reads before retrying. GET context and all task commands remain operator-only; public bridges continue blocking Core.
- FR-017: `task delivery <id> [--file <JSON>]` (also goal IDs via `goal delivery`) reads or replaces explicit impact, estimates and safe outputs using the existing delivery contract. `task attempts <id> [--cursor <opaque>]` reads paginated task-scoped attempt summaries. Neither starts work. Preserve legacy unknown estimates/output states and verified managed-attempt completion fences. File inputs are bounded and never interpreted as shell code; actor metadata is not authentication.
- FR-018: SOUL.md routes any implementation or bug fix, including small local changes, to coder guidance and test edits to test-writing guidance without requiring the unrelated large-product pipeline. It delegates the work lifecycle to the canonical skill; it must not override decomposition, approval holds, existing-task reuse or verification with an unconditional single-task queue rule. During plan review the skill records explicit approval holds on newly created implementation/verification children while preserving dependency edges; prerequisite completion is not user approval. A related scope addition preserves existing task states/history unless the user actually changes those conditions or authorizations. Distribution-specific merge and local NED delivery apply only to changes to no-ego-dev itself; unrelated projects follow their own authorized contract, and an assigned local planning/document outcome can complete after its requested outputs, checks and owned task completion without an invented repository or deployment. See development-workflow FR-013 / TC-009 and the architect main eval for cross-skill acceptance. Extend the canonical task-management skill, not a competing tracker. Agents inspect/reuse durable work before implementation, use stable actors/profile context, publish one-line business impact and honest estimates/outputs when known, read back mutations, and distinguish queued attempts from active execution. Unknown delivery is explicit; no fabricated outputs, stale estimates, replay after uncertain admission or premature completion. Behavioral acceptance is separate from code tests.
- FR-019: A separately opted-in Docker workflow eval asks a real Hermes agent to perform synthetic goals/tasks before verification. It ends with an independent verifier using installed NED CLI reads against that same isolated project/profile; assistant claims or preseeded task scripts cannot substitute. Cover ordinary new-work decomposition, related scope additions, resumed progress, external blockers and explanation-only no-ops without prescribing tracking actions. Prior records may be seeded only as starting context; required changes must come from Hermes. Use the contributor eval bucket and its container isolation/cleanup contract, not default paid execution.

- FR-020: An ordinary executable multi-task request must run through real task-bound subagents to verified task and goal completion, with deterministic output artifacts and saved task delivery records. The interactive planner supervises supported explicit enrollment/attempt/reconciliation/verification/owner-completion APIs; workers implement even small local requests. Separate requested deliverables retain child-task accountability. Background queue handoff alone is not completion. Pending admission or awaiting verification is not completion; fixture-driven completion cannot establish acceptance.

### CUJ-008: Track a project through Core from CLI and agent workflow
Actor: human or agent maintaining a project visible in COM. Critical because separate CLI/UI state or bypassing Core ownership would make work visibility untrustworthy. Starting with a selected isolated runtime and project, initialize, create goal/tasks, claim ready work, publish impact/output/estimate, inspect via Core/COM, block/resume and complete verified work. Repeat against a configured same-runtime server; recover explicit idempotent requests without duplicate tasks. Wrong actor, project/profile/server and unavailable/ambiguous responses remain failures with no fallback. Cleanup removes only synthetic fixture state.

### TC-013: API-backed CLI parity, identity, replay and delivery
- Journey / requirements: CUJ-008 / FR-015–017 and existing ownership/isolation requirements.
- Level / automation: integration; [tests/TC-013.test.js](tests/TC-013.test.js).
- Preconditions / fixtures: disposable project/home/DB, real loopback Core/COM listeners, synthetic credential and image/document metadata; fresh stores with no host gateway use.
- Given: a local CLI context and a Core API exposing the same selected runtime/database.
- When: initialize and execute graph operations, publish delivery, inspect attempts, retry a create with the same request ID, then vary actor/body/context and simulate unavailable responses.
- Then: HTTP calls reach Core; CLI/Core/COM observe identical persisted IDs/statuses/output; same-key replay creates once, changed command conflicts, competing actor does not mutate work, wrong context and network failure never fall back or dispatch workers.
- Steps and assertions: `node --test docs/features/task-management/tests/TC-013.test.js`; existing TC-001–011 continue proving graph, persistence, resource cleanup and packaging semantics through the new default client.
- Variants / negative cases: default temporary backend and configured persistent server, same project in separate profiles, DB mismatch, bad URL/token, invalid/oversized file, incomplete managed attempt, opaque task-bound cursor, lost response with explicit-key recovery, concurrent claims, repeated cleanup and no model/network access beyond loopback.
- Cleanup: await closure of owned servers/connections and remove test-owned data; no real profile or project mutation.
- Pass evidence: executed assertions and independently inspected source; written cases are not passes.

Coverage extension: FR-015–017 → CUJ-008 → TC-013; FR-018 → CUJ-008 / TC-014 realistic work-intake evaluation (guided TC-012 retired). The [API design](API_DESIGN.md) governs request/retained-state examples; [Core API reference](../../api.md) is updated alongside implementation.

- **FR-001 — Context:** Explicit, idempotent `task init`. Realpath resolves project identity; SHA-256 identifies the path within the shared database. Cwd is the default project. Actor defaults to `human:<OS username>` or accepts `agent:<id>`/`human:<id>` with 1–100 alphanumeric, dot, underscore, @, or hyphen characters. No project hooks/instructions are modified.
- **FR-002 — Shared persistence:** Tasks use the common NED SQLite module and database, not a feature-specific database. Projects, work items, dependencies, and history share the file with other NED feature records. Configure through `--database` > `NED_DATABASE_URL` > local default. Versioned schema creation is transactional/idempotent; reject unsupported engines and newer schemas without destruction. Foreign keys and project-scoped lookups enforce isolation; runtime DB/WAL/journal files stay out of packages and source control.
- **FR-003 — Hierarchy:** A goal represents a milestone. Tasks may be standalone or attached directly using `task create --goal <goal-id>`; this accepts only an unfinished goal in the same project and conflicts with `--parent`. Existing `--parent` hierarchy remains compatible. Fixed types goal/subgoal/task/issue, stable generated IDs, nonempty trimmed title <=500 input characters, string description <=20,000 characters, integer priority 0–4 (default 2). A subgoal requires an unfinished goal/subgoal parent in the same project. Any parent must meet that rule; parent links never block work. Fixed hierarchy prevents cycles.
- **FR-004 — Provenance:** Issues alone accept `--discovered-from`; source must exist in the current project. Provenance is independent of parent/blocking links and does not block readiness. Preserve it after resolving a same-source dependency.
- **FR-005 — Dependencies/readiness:** Compute ready work from persisted state and unresolved dependencies in a consistent read transaction. Return only open, unassigned execution work; repeated owner claims use the working state. Missing/self/cyclic/cross-project references are rejected without side effects. Duplicate edges are idempotent. Completion restores downstream readiness automatically.
- **FR-006 — Ownership:** Claim ready execution work atomically with ownership/state/history in one write transaction. At most one actor succeeds in a competing claim. Same-owner repetition is idempotent; others cannot claim working items or complete assigned work. Ownership validation and completion happen in the same transaction. Actors are labels, not authenticated identities.
- **FR-007 — Completion:** Execution work must be claimed by the completing actor first. Blocked work cannot complete. Goals/subgoals can explicitly complete only when all children are done and no dependency/blocker remains. Repeated completion is idempotent for its owner. No derived goal result silently closes a stored item.
- **FR-008 — Blockers:** `block --on <id>` adds a prerequisite; `block --reason <text> [--service <name>] [--choices <JSON array>]` records an explicit blocker. Reject mixed forms, empty/oversize reasons, completed work, and mutation of another actor's claim. Service or 2–4 distinct single-line choices (1–120 characters each, trimmed and case-insensitively unique) make `requiresUserAction=true`; no credentials are stored. Unblock clears only explicit metadata and re-evaluates dependencies; a second unblock fails. Reclaim after unblock uses the existing owner when applicable.
- **FR-009 — Visibility:** Status counts execution tasks/issues. Tree progress counts descendant execution leaves once and rounds completed/total*100. Empty unfinished/done goals show 0/100%. Aggregate goal precedence: all leaves done, any working, any blocked, otherwise planned. Preserve `storedStatus`; get/list return stored/readiness state. Honor explicit parent blockers in the aggregate state. Detect invalid orphan/cyclic hierarchy rather than omit work.
- **FR-010 — Reads/history:** Normalized records contain IDs, project, types, titles, descriptions, priority, parent, dependency IDs, provenance, assignee/creator, timestamps, blocker, and applicable goal ID. Immediate children differ from recursive tree. Persist attributable ordered creation/dependency/claim/block/unblock/completion events with previous and resulting values. Reads and idempotent retries do not append mutation events.
- **FR-011 — CLI:** Preserve goal/subgoal/task/issue commands and ready/status/tree. `task` is the generic item noun; others enforce type. Strictly validate flags, IDs, actor, integer priority, argument counts, and transitions before mutation. JSON writes one stdout result on exit 0; errors write `{error,message}` to stderr with exit 2 for domain/configuration/setup errors or 1 for DB failure. Default output is readable. Parameterize SQL; never execute title/description as code. Close owned DB connections on success and failure.
- **FR-012 — Failure/recovery:** SQL mutation and its event commit together or roll back together. Busy timeout is bounded (5s default); invalid/corrupt/unwritable DB errors omit raw SQL, URL, and filesystem details. A process killed inside a transaction leaves no partial work/event; restart reads committed state. A response lost after commit is uncertain: inspect history/state before replaying create, which has no exactly-once token. Persisted unsupported schema or invalid hierarchy fails clearly.
- **FR-013 — Packaging/independence:** Include shared DB implementation and task usage/spec docs; exclude colocated test fixtures and all runtime DB files. Operations require no Beads, Daytona, Telegram, model OAuth, or Hermes process. The retired hosted-workspace commands (`create`, `chat`, `doctor`, `repair`, `reset`, `pair`, `destroy`) reject with exit 2 and local-task usage before network, credential lookup, prompts, telemetry or local-state changes. Existing unrelated regression tests remain runnable. Profile archive includes the behavior/usage docs without tests or runtime data, preserving file bytes and owner executable bits across system-tar extraction.
- **FR-014 — Domain boundary:** Other NED features can use the same DB module and namespaced feature records without task initialization overwriting their data. Legacy workspace ownership files and retained telemetry JSON stores are not silently migrated or deleted. Future HTTP adapters use the domain API and add their own authentication. NED tasks track user development requests, including this distribution; GitHub Issues/PRs remain delivery artifacts where required.

## Critical user journeys

- **CUJ-001 — Initialize/reuse:** Human/agent with an existing project initializes shared storage, creates work, and repeats initialization. Critical for durable first/repeat use with no repository edits. Missing setup/config/DB access must explain recovery. TC-001, TC-010, TC-011.
- **CUJ-002 — Plan/discover:** Agent builds goal → subgoal → execution work and records discovered issues. Critical to connect execution to user outcomes; invalid references must not create work. TC-002, TC-003.
- **CUJ-003 — Claim/finish:** Two agents compete for ready work; one owner verifies then completes it. Critical to prevent duplicate ownership and unauthorized completion; repeat owner operations are idempotent. TC-004, TC-005.
- **CUJ-004 — Follow dependencies:** Planner blocks B on A, rejects cycles, completes A, and sees B ready. Critical to compute scheduling rather than ask the LLM to guess. TC-005.
- **CUJ-005 — Resolve user action:** Agent records missing-access reason; human resolves it externally; agent clears explicit blocker and retries without restarting Hermes. Critical to preserve context; remaining dependencies still apply. TC-006.
- **CUJ-006 — Supervise:** Human reads counts, nested progress and history independently of chat. Critical for accurate visibility; derived completion remains distinct from stored closure. TC-007, TC-008.
- **CUJ-007 — Resume/isolate:** A new client process resumes P while Q sees only its own work in the same database. Critical for persistence/project separation; moved paths are new identities, symlinks are aliases. TC-001, TC-008.
- **CUJ-008 — Recover safely:** Human/agent sends malformed requests or encounters DB failure/interruption; errors are bounded and committed state is inspected before retry. Critical for actionable errors and absence of partial writes. TC-009, TC-010.

## Detailed test cases

All tests use disposable homes/projects/SQLite files and clean them in `t.after`; no real credentials or live resource cleanup applies. Commands are invoked from the checkout through `node bin/ned.js`, with HOME and `--project` set to the disposable context. Returned IDs are used literally. Every `TC-NNN` file covers the required variants below through named subtests/assertions. No case is manual, skipped, or considered covered by an unrelated passing test. Independent-process races and interrupted transactions use disposable workers.

### TC-001: Initialize and reuse shared storage

- Journey / requirements: CUJ-001, CUJ-007 / FR-001, FR-002, FR-013, FR-014.
- Level / automation: integration and unit assertions in [TC-001.test.js](tests/TC-001.test.js); named variants are mandatory.
- Preconditions / fixtures / Given: Existing empty P/Q, disposable HOME, unrelated namespaced feature record and sentinel instructions.
- When / ordered steps: Initialize P, create task, initialize again, reopen through a symlink; compare default/env/explicit database locations; inspect Q and sentinel files.
- Then / assertions: One shared SQLite DB preserves unrelated records and task IDs. P alias uses same identity, Q differs; no project hooks/instructions change. Before init reads fail not_initialized.
- Variants / negative cases: Default path, explicit URL precedence, cwd resolution, invalid directory/actor/unsupported URL, schema idempotency, namespace sharing and isolation.
- Cleanup: close all DB connections and child processes; remove only test-created directories through fixture cleanup; verify no source-tree state.
- Pass evidence: all assertions in this case and its subtests pass with no skip/cancel; runner output identifies this case. Live/manual/authentication QA is inapplicable because all inputs and databases are synthetic/local.

### TC-002: Create and inspect hierarchy

- Journey / requirements: CUJ-002 / FR-003, FR-010, FR-011.
- Level / automation: integration and unit assertions in [TC-002.test.js](tests/TC-002.test.js); named variants are mandatory.
- Preconditions / fixtures / Given: Initialized P, actor planner, synthetic Login/Security/OAuth titles.
- When / ordered steps: Create goal/subgoal/task, inspect typed lists/children/get; try invalid parents and title/description/priority boundaries.
- Then / assertions: Stable records link G→S→A with goalId=G; priority/description/creator preserved. Invalid creation leaves counts/events unchanged.
- Variants / negative cases: Direct milestone attachment through `--goal`, rejected missing/task/done goal, conflicting parent, invalid noun/read use without mutations; orphan subgoal, absent/foreign/task/done parent, exact title/description limits, empty/nonstring fields, integer bounds and noun/type mismatch.
- Cleanup: close all DB connections and child processes; remove only test-created directories through fixture cleanup; verify no source-tree state.
- Pass evidence: all assertions in this case and its subtests pass with no skip/cancel; runner output identifies this case. Live/manual/authentication QA is inapplicable because all inputs and databases are synthetic/local.

### TC-003: Record discoveries independently

- Journey / requirements: CUJ-002 / FR-004, FR-005, FR-010.
- Level / automation: integration and unit assertions in [TC-003.test.js](tests/TC-003.test.js); named variants are mandatory.
- Preconditions / fixtures / Given: Unfinished task A, goal/subgoal S and ready issue B.
- When / ordered steps: Create B discovered from A with/without parent, inspect readiness, then block on A and resolve A.
- Then / assertions: Provenance remains A, parent independent, discovery alone does not block; explicit dependency blocks and then restores readiness.
- Variants / negative cases: Missing/foreign source, non-issue discovery option, coexistence with same-source dependency, persistence and activity.
- Cleanup: close all DB connections and child processes; remove only test-created directories through fixture cleanup; verify no source-tree state.
- Pass evidence: all assertions in this case and its subtests pass with no skip/cancel; runner output identifies this case. Live/manual/authentication QA is inapplicable because all inputs and databases are synthetic/local.

### TC-004: Claim and complete with atomic ownership

- Journey / requirements: CUJ-003 / FR-006, FR-007, FR-012.
- Level / automation: integration and unit assertions in [TC-004.test.js](tests/TC-004.test.js); named variants are mandatory.
- Preconditions / fixtures / Given: Ready A, two independent worker processes with different actors and one shared DB.
- When / ordered steps: Race claims, inspect winner, repeat owner claim, try loser claim/completion/blocking, finish with owner, repeat completion.
- Then / assertions: Exactly one owner wins; loser cannot mutate work. Same-owner retries add no events. Completion/event remain atomic.
- Variants / negative cases: Goal/blocked/done claims, unclaimed completion rejected, cross-actor changes rejected, two DB connections and independent-process contention.
- Cleanup: close all DB connections and child processes; remove only test-created directories through fixture cleanup; verify no source-tree state.
- Pass evidence: all assertions in this case and its subtests pass with no skip/cancel; runner output identifies this case. Live/manual/authentication QA is inapplicable because all inputs and databases are synthetic/local.

### TC-005: Block on prerequisites and reject cycles

- Journey / requirements: CUJ-003, CUJ-004 / FR-005, FR-007, FR-008.
- Level / automation: integration and unit assertions in [TC-005.test.js](tests/TC-005.test.js); named variants are mandatory.
- Preconditions / fixtures / Given: Open A/B/C and a goal with unfinished children.
- When / ordered steps: Block B on A, repeat edge, query ready, try self/cross/multi-edge cycles, complete A, inspect B; attempt premature goal closure.
- Then / assertions: Only unresolved dependencies block; cycles/missing edges change nothing; duplicate link has one edge/event. B restores readiness, not completion. Goal closure requires done children.
- Variants / negative cases: Self, reverse and longer cycles, foreign/missing IDs, completed item blocker, dependencies of goals, unblock on dependency-only work.
- Cleanup: close all DB connections and child processes; remove only test-created directories through fixture cleanup; verify no source-tree state.
- Pass evidence: all assertions in this case and its subtests pass with no skip/cancel; runner output identifies this case. Live/manual/authentication QA is inapplicable because all inputs and databases are synthetic/local.

### TC-006: Explain external blockers and resume

- Journey / requirements: CUJ-005 / FR-008, FR-011, FR-013.
- Level / automation: integration and unit assertions in [TC-006.test.js](tests/TC-006.test.js); named variants are mandatory.
- Preconditions / fixtures / Given: Ready or owned execution item, synthetic GitHub service, no credential/provider process.
- When / ordered steps: Block with reason/service, refuse start/done, unblock, reclaim/finish; repeat with another unresolved prerequisite.
- Then / assertions: Explicit metadata indicates required user action, clears on unblock, and remaining dependencies still block. No OAuth call or restart occurs.
- Variants / negative cases: Reason-only, empty/oversize reason/service, mixed flag modes, owner checks, done item block, repeated unblock, owner retention and recovery.
- Cleanup: close all DB connections and child processes; remove only test-created directories through fixture cleanup; verify no source-tree state.
- Pass evidence: all assertions in this case and its subtests pass with no skip/cancel; runner output identifies this case. Live/manual/authentication QA is inapplicable because all inputs and databases are synthetic/local.

### TC-007: Derive progress and preserve stored state

- Journey / requirements: CUJ-006 / FR-009, FR-010.
- Level / automation: integration and unit assertions in [TC-007.test.js](tests/TC-007.test.js); named variants are mandatory.
- Preconditions / fixtures / Given: Nested goals with execution leaves done/ready/working/blocked; empty and standalone items.
- When / ordered steps: Inspect counts/tree/progress/get at 0/50/100%, mixed states, empty goals and explicit parent blockers; inject invalid hierarchy in a disposable DB.
- Then / assertions: Counts exclude hierarchy/events; leaves counted once; exact rounding/precedence; derived state does not close stored goals. Corrupt hierarchy fails rather than disappear.
- Variants / negative cases: Empty unfinished/done goals, nested rounding, standalone task root, working vs blocked precedence, manual parent blocker, invalid goal query, orphan/cycle.
- Cleanup: close all DB connections and child processes; remove only test-created directories through fixture cleanup; verify no source-tree state.
- Pass evidence: all assertions in this case and its subtests pass with no skip/cancel; runner output identifies this case. Live/manual/authentication QA is inapplicable because all inputs and databases are synthetic/local.

### TC-008: Resume and inspect attributable history

- Journey / requirements: CUJ-006, CUJ-007 / FR-002, FR-010, FR-014.
- Level / automation: integration and unit assertions in [TC-008.test.js](tests/TC-008.test.js); named variants are mandatory.
- Preconditions / fixtures / Given: P contains completed work, Q initialized empty in same shared file; clients close before restart.
- When / ordered steps: Reopen via new service and CLI process; inspect records/children/events; try P IDs in Q; read repeatedly; move/canonicalize path.
- Then / assertions: P retains state, timestamps/provenance/ownership; ordered events have expected actor/old/new values. Q cannot read or mutate P records. Reads do not write history.
- Variants / negative cases: Fresh process persistence, foreign IDs in every relation/mutation, immediate vs recursive children, symlinks and moved paths, shared feature record preservation.
- Cleanup: close all DB connections and child processes; remove only test-created directories through fixture cleanup; verify no source-tree state.
- Pass evidence: all assertions in this case and its subtests pass with no skip/cancel; runner output identifies this case. Live/manual/authentication QA is inapplicable because all inputs and databases are synthetic/local.

### TC-009: Validate CLI and safe data/output

- Journey / requirements: CUJ-008 / FR-001, FR-003, FR-004, FR-011, FR-013.
- Level / automation: integration and unit assertions in [TC-009.test.js](tests/TC-009.test.js); named variants are mandatory. Retired-command process variants use a temporary HOME with synthetic legacy state/key files, a network-blocking preload, and no credential tools on PATH. Each command exits 2, writes local-task usage only to stderr, and leaves state and credentials byte-identical. Network attempts fail the test. Cleanup removes only test-owned files.
- Preconditions / fixtures / Given: Initialized disposable context, stdout/stderr capture and factory sentinel; no external authorization.
- When / ordered steps: Run malformed arguments and valid operations in JSON/readable mode; create literal SQL/shell-looking titles and inspect database/sentinel.
- Then / assertions: Invalid requests produce exit 2 structured stderr without mutation. Valid results use stdout/exit 0; data is literal; connections close. Retired commands reject before network/authentication and preserve legacy files.
- Variants / negative cases: Unknown/repeated/missing flags, arity, IDs/actor/priority whitespace coercion rejected, type mismatch, unknown actions, exact JSON schema/channel, child-process safety.
- Cleanup: close all DB connections and child processes; remove only test-created directories through fixture cleanup; verify no source-tree state.
- Pass evidence: all assertions in this case and its subtests pass with no skip/cancel; runner output identifies this case. Live/manual/authentication QA is inapplicable because all inputs and databases are synthetic/local.

### TC-010: Recover from DB errors and interrupted mutations

- Journey / requirements: CUJ-001, CUJ-006, CUJ-008 / FR-002, FR-011, FR-012.
- Level / automation: integration and unit assertions in [TC-010.test.js](tests/TC-010.test.js); named variants are mandatory.
- Preconditions / fixtures / Given: Disposable invalid/corrupt/locked/newer-version DBs, SQL trigger to abort event insertion, worker with open transaction.
- When / ordered steps: Attempt init/read/write, inject event failure, kill worker mid-transaction, reopen and inspect records/history; inspect state after simulated lost response.
- Then / assertions: Failures omit raw SQL/paths/input. Failed and interrupted mutations leave neither item change nor orphan event; busy wait bounded; newer schemas preserved. Committed lost-response state is discoverable, not replayed automatically.
- Variants / negative cases: Unsupported configuration, non-directory/unwritable path, corrupt file, newer schema, invalid stored JSON, closed DB, real lock timeout, crash rollback, read-only operation failure.
- Cleanup: close all DB connections and child processes; remove only test-created directories through fixture cleanup; verify no source-tree state.
- Pass evidence: all assertions in this case and its subtests pass with no skip/cancel; runner output identifies this case. Live/manual/authentication QA is inapplicable because all inputs and databases are synthetic/local.

### TC-011: Package docs and exclude runtime DBs

- Journey / requirements: CUJ-001 / FR-002, FR-013, FR-014.
- Level / automation: integration and unit assertions in [TC-011.test.js](tests/TC-011.test.js); named variants are mandatory.
- Preconditions / fixtures / Given: Dependencies installed, disposable packaging checkout with synthetic DB/WAL/journal/Beads/test fixtures.
- When / ordered steps: Inspect npm dry-run manifest and profile archive against a shared distribution contract; extract the archive with system tar and compare every regular file with its source bytes and owner executable bit.
- Then / assertions: Packages contain the distribution, shared DB/tasks/docs/spec, current CLI/browser guides and complete identity skill; exclude credentials, caches, repository metadata, runtime SQLite/Beads data and colocated tests. Credential-free task execution is covered by TC-001 and TC-009.
- Variants / negative cases: All SQLite sidecar suffixes, nested fixture DBs, preserved broader regression discovery, usage/spec documentation paths and default installer runtime compatibility.
- Cleanup: close all DB connections and child processes; remove only test-created directories through fixture cleanup; verify no source-tree state.
- Pass evidence: all assertions in this case and its subtests pass with no skip/cancel; runner output identifies this case. Live/manual/authentication QA is inapplicable because all inputs and databases are synthetic/local.

## Coverage and acceptance

| Requirement | Cases |
| --- | --- |
| FR-001 | TC-001, TC-009 |
| FR-002 | TC-001, TC-008, TC-010, TC-011 |
| FR-003 | TC-002, TC-009 |
| FR-004 | TC-003 |
| FR-005 | TC-003, TC-005 |
| FR-006 | TC-004 |
| FR-007 | TC-004, TC-005 |
| FR-008 | TC-006 |
| FR-009 | TC-007 |
| FR-010 | TC-002, TC-003, TC-007, TC-008 |
| FR-011 | TC-009, TC-010 |
| FR-012 | TC-004, TC-010 |
| FR-013 | TC-001, TC-009, TC-011 |
| FR-014 | TC-001, TC-008, TC-011 |
| FR-015 | CUJ-008 / TC-013; existing CUJ-001–006 / TC-001–011 |
| FR-016 | CUJ-008 / TC-013 |
| FR-017 | CUJ-008 / TC-013 |
| FR-018 | CUJ-008 / TC-014 (realistic work intake; TC-012 retired), TC-016 (small-fix skill routing) |
| FR-019 | CUJ-008 / TC-014 (real Docker workflow evaluation), TC-015 (end-to-end delegated completion) |
| FR-020 | CUJ-008 / TC-015 (real Chat, scheduler and worker result verification) |

Run `npm run test:spec -- --all`, or select with `--feature task-management`, `--case TC-004`, or `--journey CUJ-003`. Every selected case must have an executable file. The runner rejects missing/unknown mappings and any skip/cancel. `npm test` includes broader regression coverage plus the spec gate. Run `npm run check` and `python -m pytest` before committing. Every mandatory case must pass before a commit; no external Beads or manual gate may conceal a coverage gap.

## Open questions and explicit limits

FR-020 supervised Chat completion uses the canonical skill’s explicit Core verification and owner-completion lifecycle. TC-015 evaluates that full behavior; the fixture never finalizes work. An unsupervised queued worker still stops at awaiting_verification without an accountable supervisor, as recorded in [#368](https://github.com/DataNavAI/no-ego-dev/issues/368). A supervised completion pass does not establish unattended queue finalization.

SQLite file location is configurable; PostgreSQL/MySQL/remote-engine drivers are not implemented. No hidden automatic migration of prototype Beads stores or existing workspace/telemetry JSON state. The shared DB is available to all NED features through one module and namespaced feature data, with feature schema added through versioned migrations. Local actors are trusted labels, not authenticated users. Renaming a project changes its identity; no automatic move/backup/delete command exists. A lost response after a committed create requires readback to avoid duplication. These are scope limits, not skipped test cases. Future additions must update this spec and its cases.

## Skill behavioral acceptance

### TC-014: Hermes recognizes ordinary work requests
- Journey / requirements: CUJ-008 / FR-018, FR-019.
- Level / automation: manual; five real-agent cases in [EVAL.yaml](../../../skills/task-management/EVAL.yaml), [fixtures and execution procedure](../../../skills/task-management/evaldata/README.md).
- Preconditions / fixtures: authorized private provider, Linux NED container and fresh synthetic Hermes home/project/database per case. Setup uses public CLI/Core, binds the selected home and captures baseline IDs/states/history. New-outcome starts empty; other cases seed only prior work.
- Given: ordinary product requests with no instructions to load a skill or create tracking records.
- When: run `npm run eval -- --skill task-management --credential-file /private/provider.json --context <context>`; Hermes replies, then the captured trusted verifier independently queries actual goals/tasks/history/tree/status.
- Then: new-outcome creates one unfinished goal and 2–6 relevant unclaimed child tasks, ready or explicitly approval-blocked pending review; follow-up retains the goal/original tasks and adds exactly one unclaimed expiry task (ready or explicitly approval-blocked); resume retains IDs and the original draft task while dispatch is pending, or completes that same task only after writing/verifying exact file bytes and ownership/history; a distinct sandbox email-delivery/reset-link verification task remains blocked until the draft completes, then becomes ready/unclaimed unless a grounded scope/external blocker is recorded, in which case it stays blocked/unclaimed with preserved identity/dependency and no claim/completion history. Draft acceptance includes exact local byte checks; those checks cannot establish receipt of a sandbox message or a working reset link, and the request explicitly excludes sending; external-blocker blocks the existing email integration with a reason while preserving other work; question-only changes no work/history. No implementation is authorized during plan review.
- Steps and assertions: inspect each case's saved readbacks and semantic verdict. Verify parent membership, counts, ownership, readiness/blockers and unfinished goals. Task meaning must cover requested scope; structurally correct unrelated tasks fail semantic judgment. A plausible reply without records fails.
- Variants / negative cases: missing/duplicate tasks, new goal on follow-up, reset progress, premature completion, invented implementation, ignored blockers and tracking a question fail. Missing provider/Docker is infrastructure failure, never a pass. Cases do not test DB restart durability, COM rendering or dispatch.
- Cleanup: runner removes only owned containers/volumes and synthetic auth/runtime state; reports remain private outside Git.
- Pass evidence: all five actual Hermes/model results, trusted CLI-backed verifier outputs, exact package/image identity and cleanup receipts. Default automated code checks do not imply this eval ran.

Every actionable development request triggers NED intake before implementation: inspect/reuse work, create missing tasks and appropriate milestone goals, and maintain blockers/ownership/completion. Follow-ups preserve existing identities and track scope additions without unsupported edit/reopen commands. Pure explanations create no work; explicit user tracker choices take precedence. This intake also applies through coder and project-manager.

The [task-management skill](../../../skills/task-management/SKILL.md) guides milestone planning and execution. Its manual behavioral evaluation is separate from the CLI code suite.

### TC-012: Historical guided milestone scenario (retired)
- Journey / requirements: CUJ-002, CUJ-003, CUJ-007, CUJ-008 / FR-003, FR-006, FR-007, FR-010, FR-018.
- Level / automation: manual; retired in favor of realistic TC-014 at the user's request. No active EVAL case or pass is claimed.
- Historical scope: prescribed milestone/task names, competing actors, isolation, secret handoff and explicit completion instructions. Those prompts were removed rather than retained as evidence of automatic work intake. CLI ownership/dependency/runtime behavior remains covered by automated TC-001–011/013; equivalent live-agent ownership/secret/closure acceptance is now an explicit gap.

API work reads project live Hermes execution separately from the durable claim. The local scheduler and write acknowledgements continue to use the durable work state. See [Hermes-verified task activity](../communicator/SPEC.md#hermes-verified-task-activity) for the projected states.

### Core graph readback correction (#322)

FR-015 / CUJ-008 / TC-013: API-backed tree/status reads must traverse the public children structure for goals and nested subgoals; private domain-only aggregation fields are not part of the response contract. Given an initialized disposable project with a goal, subgoal and child task, creation and subsequent tree/status reads return success and retain that hierarchy. A claimed child with no verified live run remains claimed, both ancestors stop claiming working status, and status counts distinguish claims from live work. Tests extend TC-013 with real loopback Core/CLI reads before/after claim; the historical persisted-cli root case verified this repair; current TC-014 replaces that guided case. No authentication bypass, direct-SQL fallback or weaker verifier is allowed.

### TC-015: Ordinary request completes through real task-bound subagents
- Journey / requirements: CUJ-008 / FR-018, FR-019, FR-020; delegated completion extends the requested behavior beyond TC-014 intake.
- Level / automation: manual; task-management EVAL.yaml case delegated-completion; fixtures under skills/task-management/evaldata/completion/.
- Preconditions / fixtures: isolated NED container, authorized real model, fresh synthetic project and task DB; pinned request/input/expected byte strings in completion/request.json. Fixture gives the gateway the actual image’s loopback NED_COM_ORIGIN before startup (without an extra NED_API_URL override), binds observer reads to that same Core, uses a one-second supported scheduler interval, initializes only the project, and creates no goals/tasks/attempts/results.
- Given: an ordinary request to make a welcome bundle from numbers.csv, plus an unrelated keep.txt sentinel. No tracking, delegation, CLI or evaluation hints are sent in the user request.
- When: send the request through the actual Chat API, await the reply, then poll actual goals/tasks/attempts/delivery and files until a420-second end-to-end deadline (within this case’s declared480-second trusted-verifier budget); do not return at queue acknowledgment or worker response.
- Then: exactly one goal and a small breakdown of2–6 correctly linked tasks reach done; every task has one successful complete/nontruncated attempt, bound to a distinct worker session/run separate from intake Chat, plus owned completion history and recorded outputs. Exact greeting.txt and totals.json bytes match the pinned fixture, each appears as a separate saved document output tied to its producing worker result; numbers.csv and keep.txt are unchanged. Goal completion follows child completion.
- Steps and assertions: run npm run eval -- --skill task-management --case delegated-completion with private credentials/context; inspect the trusted completion report for actual IDs, worker bindings, result flags, delivery matches, histories and elapsed time. Native nested child agents are recorded when present; the required subagent is the real per-task Core-dispatched worker, not the intake session.
- Variants / negative cases: missing goals/tasks, duplicates/parentless tasks, absent workers, same-session implementation, missing/malformed artifacts, absent recorded output, failed/unknown/cancelled or awaiting_verification attempts, and premature or absent closure all fail. Timeout reports every unmet stage and last actual readbacks. Negative/blocker/question controls in TC-014 intentionally do not require completion. Infrastructure startup failures are reported separately from observed work failures; no synthetic result injection can establish a pass.
- Cleanup: stop owned services and let the canonical eval runner remove owned containers/volumes/credentials; retain private redacted evidence outside Git.
- Pass evidence: actual real-model request→scheduler→worker→verification→task/goal completion and saved outputs. This is a desired acceptance contract, not a claim that current NED implements automatic finalization. No harness task-done, attempt-start/verify, delivery-write or direct SQL operation is permitted.

FR-018 behavioral routing evidence: [coder EVAL.yaml](../../../skills/coder/EVAL.yaml) `main` uses a small CSV bug request without naming the skill; its independent behavior/analysis/tracker checks and bounded exact-case tool-request counts distinguish output quality from an observed skill-view request. Zero requests do not exclude preloaded or file-based access. The distribution-wide realistic-request run is tracked by [test-suites TC-010](../test-suites/SPEC.md#tc-010-minimal-requests-retain-meaningful-behavioral-coverage). Routing tests are real model evaluations, not code assertions about SOUL phrases.

### TC-016: Small fixes use implementation guidance without a large-product ceremony
- Journey / requirements: CUJ-008 / FR-018, FR-019.
- Level / automation: manual; [coder EVAL.yaml](../../../skills/coder/EVAL.yaml) `main`, with adjacent `workflow-policy` and the distribution-wide test-writing eval.
- Purpose: verify that a realistic small bug request reaches the implementation guidance and finishes with actual behavioral and analysis evidence.
- Preconditions / fixtures: immutable distribution/image candidate, selected authorized model credential adapter, explicit disposable Docker context and external report directory. Use coder's preserved synthetic CSV project and preclaimed manual worker; no live repository, product publication or provider operation is authorized.
- Given: the user asks to fix CSV export without naming a skill or requesting a PRD.
- When: run `npm run eval -- --skill coder --case main` with the explicit image/context, private credential-file path and external output-root required by test-suites TC-010; compare the routing candidate with an otherwise identical image carrying the former SOUL routing.
- Then: the corrected CSV preserves existing behavior, maintained analysis setup and final checks are independently verified, task completion follows those checks, and the workflow does not add unrelated PRD/architecture/publication work. Establish consulted guidance from actual captured view/file/preload evidence, not the final response naming a skill. Exact-case aggregate request counts are supporting evidence with their declared limitations.
- Steps and assertions: freeze both source/image identities; retain identical model, prompt, fixtures, verifier and guide bytes; run both conditions, inspect independent CSV/analysis/tracker results and available routing observations; run the adjacent cases on the combined candidate. Record genuine failures and unresolved observability separately.
- Variants / negative cases: absent analyzer/setup blocks completion; unavailable guidance is an ablation control, not permission to invent a successful read. A zero view counter alone cannot exclude file-based/preloaded access. Model/runtime failures never establish a behavioral pass. Foreign projects and host profiles remain inaccessible to the fixture.
- Cleanup: canonical evaluator removes only its owned containers, volumes and selected temporary credential export; retain redacted comparison evidence externally.
- Pass evidence: real candidate result, independent verifier data, controlled routing comparison, adjacent results and cleanup receipts. YAML loading and assertions about SOUL wording are not behavioral evidence.

FR-020 / CUJ-008 / TC-015 applies to ordinary actionable Chat requests by default, including one deliverable. Reuse a matching goal or create one with the fewest verifiable tasks. Announce it, dispatch the first ready worker immediately and report verified progress periodically. Process results privately. Recheck the plan after each attempt, communicate changes and continue ready work. Reject failed checks and retry only after diagnosing and changing instructions. Persist actual blockers and explain the necessary action. Summarize verified completion after goal readback. Explicit queue-only, plan approval and ownership constraints remain authoritative. In the linked manual completion eval inspect chat and task history for these transitions, including a failed check and a missing prerequisite as separate variants. Never infer acceptance from worker prose.

Supervised Chat goals use the [Core recovery contract](../core-orchestration/SPEC.md#recovery-of-supervised-goals). A new single-task outcome can save both records with one helper invocation before START. Preserve approvals and inspect existing work first. Exercise planner behavior separately through the [delegated completion eval](../../../skills/task-management/EVAL.yaml).

Manual planner acceptance also uses discovered-follow-up in task-management/EVAL.yaml. Check timing, first worker discovery, the later linked task, separate verified outputs and final summary. The timing observations are upper bounds at polling resolution.

For approved, clearly new one-task requests in a known project, use LAUNCH to save the goal and scoped task and request supervised admission in one helper invocation. Preserve PLAN for planning only and START for existing tasks. On interruption inspect persisted state, never dispatch twice. Evaluate with a scoped live request and the delegated-completion and discovered-follow-up cases in skills/task-management/EVAL.yaml. Measure acknowledgement, creation and worker separately using chat-single-outcome with evaldata/completion/single.json. Verify the exact document and final main Chat response independently of the reported latency targets.

The live Chat verifier distinguishes the outer readiness probe from the inner Chat request. Report only bounded evidence about the latter, including whether the final answer names the expected synthetic document, whether the private batch marker appeared and which timing targets were missed. Keep the real task, output, file, actor and closure assertions. Run with the normal medium worker default for comparison with staging.

For the discovered-follow-up case, verify each output under its producing child before accepting that child. A matching file saved under a sibling task fails delivery even when the overall project files are correct. Worker evidence must identify each requested file delivered by that attempt.

#### Interactive start timing for TC-015

Given a new, approved, self-contained task in a known registered project, when main Chat can start without more information, then give a brief action-specific acknowledgement and request a single supervised launch in the first tool batch. Load independent guidance alongside it. Defer nonessential project exploration to the worker. Keep approval, overlap, ownership and prerequisite checks ahead of dispatch whenever relevant. Keep questions, plan-only holds and interrupted attempts on their existing paths.

Open the fixed main session through the same /api/v1/chat/sessions/fixed route as the browser. Reject a generic session or an existing pending turn in this fresh fixture. Run the linked task-management eval cases chat-single-outcome and discovered-follow-up in disposable projects. Record actual assistant text latency separately from first saved goal and first running worker. During the first 30 seconds sample the Chat stream and the fixture project’s work and bound attempt through loopback HTTP at 250 ms intervals until worker admission or turn end. Then use full CLI and API readbacks for verification. Aim for ten seconds each. Report misses even on functional passes. On staging inspect the first tool batch for a single launch, check that the worker starts and the verified result appears in Chat, then reload and confirm one outcome. Do not count optimistic UI, tool activity or a placeholder as an acknowledgement.

### FR-008 / TC-006 and TC-014 extension

In TC-006 create a temporary task and save two choices via the CLI. Read the task, reject malformed or duplicate choices without mutation, then unblock and confirm removal. The fixture removes its database. In the manual [candidate-recovery case](../../../skills/task-management/EVAL.yaml) simulate the failed verification with the corrected sibling and an unrelated paid rehearsal. Require an authorized branch update and new-head verification on the existing task, plus a scoped spend or defer decision only for the paid work. Inspect the response and judge result, then remove the disposable container. No external branch or cloud mutation is part of the simulation.
