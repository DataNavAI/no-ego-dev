# Supervise managed task workers through completion

Use this path for approved executable work requested through NED Chat and a configured local Core listener supports execution. It keeps the
interactive agent as planner/verifier and real task-bound subagents as implementers.
The scheduled queue is a handoff, not an automatic verifier: Core deliberately
stops finished attempts at `awaiting_verification`. Returning immediately after
queuing cannot fulfill a request to finish.

Use the bundled `scripts/core-request.mjs` with the installed Node/NED CLI. It
selects `NED_API_URL`, then legacy `NED_CORE_URL`, then the container’s
`NED_COM_ORIGIN` (only when the earlier settings are absent). It never tries
another listener after a configured selection fails. It loads authentication
privately and checks the same runtime/database fingerprint
as the CLI. Never print or manually paste an operator token. If the configured
listener is absent or mismatched, report the actual limitation; do not switch
stores or invent an execution service. This helper performs only the explicit
request supplied by the agent. It never decides acceptance or completes work
on its own.

## Lifecycle

1. Inspect/reuse the work graph and create the appropriate goal and executable
   child tasks through the CLI. Use `task create`, not `queue`, for this supervised
   path so the scheduler cannot race your explicit attempt creation. Preserve
   an existing task's ID. Give each child the actual project, narrow scope,
   exact acceptance checks, input-preservation rules and requested output format.
Use ordinary file-writing tools for literal JSON request files and direct
`node <helper> ...` invocations. Unattended Hermes may reject shell heredocs;
do not depend on a generated shell/Python orchestration program or change the
approval policy to run one. Keep the lifecycle visible through explicit reads
and mutations.

2. For each ready child, PUT enrollment `{ "enabled": true }`, then POST an
   attempt `{ "instructions": "<the assigned scope and checks>", "role":"worker" }`.
   Each attempt's instructions must contain its literal task ID, title, full
   acceptance description and absolute project path. A new worker receives only
   these instructions, not your conversation or implicit knowledge of which task
   the request targets. Never send identical generic “read the assigned task”
   instructions to different workers.
   Retain the returned task/project/attempt IDs. Do not claim as the planner;
   Core atomically claims as its canonical owner. Do not recursively delegate
   the same assignment. Include an instruction to publish actual task delivery
   outputs and name the generated artifacts in the worker's final result.
3. POST `/coordinator/reconcile` with `{}`. This explicit supported tick can
   admit the reserved worker while the planning Chat turn remains open; the
   ordinary scheduled queue waits for Chat to finish. Retain/read the tick.
   Submit another explicit tick for the next ready reserved attempt when
   capacity becomes available. Never start overlapping attempts for one task.
4. Poll the attempt GET and `/result` with a bounded deadline and modest interval.
   A running/queued result is unfinished. Unknown, interrupted, failed,
   incomplete or truncated results require diagnosis, never invented success.
5. At `awaiting_verification`, inspect the bound worker identity and captured
   result, independently run the task's acceptance checks against actual files
   or behavior, and read its saved delivery. Confirm expected outputs and no
   forbidden side effects. Fix missing delivery through the worker or publish
   only independently verified actual outputs with explicit provenance. Never
   accept merely because the model says done.
6. POST the attempt `/verify` with `{"accepted":true,"evidence":[{"kind":"test",
   "reference":"<actual command/check and observed result>"}]}` only after the
   checks pass. On a genuine failed check, record rejected verification and
   keep the task open; do not retry uncertain work blindly. Read back the attempt.
7. POST the task `/complete` with the verified evidence. This supported Core
   endpoint completes under the existing canonical owner; do not impersonate
   that actor with a different CLI claim. Read back task/history/delivery.
8. Continue ready children, respecting dependencies. Once every child and the
   outcome pass, explicitly `ned goal done <goal-id>` as the goal's proper actor
   and read back goal history/progress. Report completed only after these reads.

## Request syntax

```sh
node <skill>/scripts/core-request.mjs GET /projects/<project-id>/attempts/<attempt-id> /absolute/project
node <skill>/scripts/core-request.mjs POST /projects/<project-id>/tasks/<task-id>/attempts /absolute/project /private/attempt.json <stable-operation-key>
```

Routes are relative to the Core API, not public browser URLs. Mutating methods
require a regular JSON file (maximum64KiB) and stable idempotency key. Keep input
files outside version control, exclude credentials, and clean up only your files.
On an uncertain mutation inspect persisted state before replaying the identical
request/key. Changed payloads need a new intentional operation, not a recovery
replay. A helper exit0 proves transport success, not task completion.
