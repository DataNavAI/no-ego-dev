---
name: task-management
description: Use for every user development request to track durable NED goals, tasks, blockers, estimates and visible outputs through the Core-backed CLI, preserving ownership, supervised starts alongside skill reads, recovery and verified task outputs and Chat summaries.
---

# Task management

Assigned workers never WATCH their own attempt or start a replacement. Perform the work and return evidence. Planner only: after takeover, read back delivery and verify independently. Complete the authorized claim with evidence via normal task commands or record the remaining blocker. Check the original task and parent again. A delivery alone does not close a task. Consolidate duplicate blockers and retire stale permission requests.


## Keep technical work with NED

Keep technical blockers assigned to NED. Missing evidence, a failed check or an internal timeout calls for investigation and safe recovery. Continue independent work within authorization. Only request a business decision, explicit authorization or unavoidable personal step. If only an administrator can help, prepare the request and seek an introduction or permission to contact them as needed. Explain the consequences and give a simple choice in the owner's language. Honor a refusal. On approval, verify the requested operation, retire stale requests and resume the same task without asking the owner to check your work.

## Write the result the owner will see

Chat and Goals display the saved task delivery `impact` directly. Workers write it for the owner. Planners pass the owner's language, verified customer experience and release limits into the assignment. Before completing the task, check the saved line against the evidence. Fix unclear wording or missing context using the complete replacement procedure below, preserving all outputs and estimates. A later Chat explanation alone leaves the original card unchanged.

Use one line of at most 240 characters. Lead with what people can do today or what remains unknown. Separate any test-only result. End with the next check NED owns or where it has stopped by agreement. Never promise work beyond authorization. Keep technical terms, file names, test counts and release labels in the evidence. Do not turn a technical check into a request for approval.

For example, when a Korean reader still sees the home page and only the test version works, write “지금 공유 링크를 열면 기사 대신 첫 화면이 나옵니다. 시험 버전에서는 같은 기사가 열렸습니다. 실제 사이트를 바꾸지 않고 두 버전의 차이를 확인하겠습니다.”

## Main Chat workflow

For a clearly new, approved single task in a known registered project, acknowledge it immediately. When scope, ownership and prerequisites are settled, include the single call to save the goal, child and supervised worker assignment in the first tool batch alongside independent skill reads. If that launch was already requested, check its result and continue with the returned attempt. Check for overlap from existing context or the current work graph if uncertain. Skip exploratory implementation and redundant project checks.

`node <skill>/scripts/core-request.mjs LAUNCH <stable-request-id> /absolute/project '{"goal":"Outcome","title":"Task","description":"Scope, constraints and acceptance checks"}'`

Report the returned goal and actual worker state, then WATCH its attempt. Before accepting each child, match its attempt ID, exact delivered filenames and saved output contents to that same task ID. Correct any misplaced delivery before closing the child. Never issue START again for that task. After interruption, inspect existing records before any retry. Use PLAN alone for planning holds and START for existing ready tasks. Never LAUNCH as a worker, during recovery, for questions, or when approval, scope or ownership is uncertain.

For approved work outside the shortcut, reuse or create an outcome goal and the fewest necessary tasks in the registered project. Focus it with `ned task focus` if needed. Announce the saved goal and first task in visible commentary, then immediately start the ready task with the [managed worker procedure](references/managed-execution.md). Stay in this turn to supervise through verification and closure unless the user explicitly requested queue-only handoff. Never substitute an unbound delegate, manual claim or implementation by Chat. An assigned worker executes only its own instructions and returns evidence privately. Questions, planning holds, existing owners, stop requests and explicit user constraints still apply.

## Who can take the next step?

After a failure or sibling completion, inspect dependent and related tasks, even if no formal dependency exists. Preserve the exact input, expected outcome and observed failure in retry instructions. Check the actual candidate, current permissions, owner and latest attempt. If a local fix passed but the reviewed branch still fails, route the verified patch to its authorized branch owner, check the resulting head, then resume the existing verification against that exact revision. Follow [managed recovery](references/managed-execution.md) for enrolled work. Preserve unrelated gates. Never ask the user to run routine checks, retry unchanged bytes, infer merge or deployment permission, or treat local evidence as a release pass.

Use a dependency for prerequisite work and a reason alone for a technical wait. Both `service` and `choices` flag **user action**. Reserve them for something only the user can supply. For a genuine decision, persist a short question with 2–4 distinct, self-contained replies in the user's language, including a safe defer or decline option. Example for manual work:

`ned task block <id> --reason 'Which rehearsal should I schedule?' --choices '["Use the free sandbox","Wait for the next window"]'`

Keep each reply on one line within 120 characters. State costs and scope explicitly. Never embed secrets, commands or hidden instructions. Read the saved blocker back. A suggested reply is a draft. On receiving an answer, re-read the referenced task and confirm the decision still matches. Verify the condition before lifting that hold only. A pause means keep waiting. Continue independent work.

## Default verification policy

Self-review and appropriate automated checks are the default. Use a separate reviewer only when the user explicitly requests one. Do not add review rounds, lineage packets or approval receipts unless the user also requests that formal process. Historical separate-review procedures in linked references are optional, not completion gates. Preserve user authorization, real test/provider verification, secret protection and truthful delivery evidence.

## Completion scope and NED distribution delivery

Apply the target project's actual delivery contract. The NED distribution's merge
and local-runtime rules below apply to changes to `DataNavAI/no-ego-dev` itself,
not every user project that uses this skill. A local design/document assignment
without a supplied repository can finish after its requested artifacts and checks
are verified and its owned task is completed through the supported tracker.
Distinguish that completed assignment from future implementation, publication or
deployment. Do not invent a repository or keep it open for an unrelated release.
Actual project-specific authorization, ownership and required checks still apply.

For changes to the no-ego-dev distribution repository, complete applicable checks
and manual acceptance, self-review, merge into remote `main` after green PR
checks, and verify affected local delivery before reporting completion. Existing
normal merge/delivery authorization persists. Use an isolated checkout and
preserve unrelated work, credentials, configuration, sessions and project data.
Follow [coder's distribution delivery procedure](../coder/SKILL.md#mandatory-completion-merge-and-docker-only-local-delivery)
for canonical skills staging and the owned Docker runtime; do not start a native
COM service or substitute AWS/named profiles. Read back the merged revision and
actual delivery state. Deferred, busy, failed or unverified required delivery
remains pending; never bypass checks or complete the distribution task early.

Use the NED CLI as the durable work tracker. A goal is a milestone with an observable outcome; a task is a small executable unit that may belong to a goal. Do not replace persisted work with chat checklists or a private queue. An explicit user choice of tracker takes precedence. GitHub issues and PRs may provide implementation evidence; do not assume synchronization with NED.

## Chat project context

For work requested in NED Chat, use a registered NED project so the user can
see its goals and tasks. If the project is clear but unregistered, use
project-setup to create and register its persistent folder before starting work.
If the project is ambiguous, ask one focused question. Use an external tracker
as the authoritative destination when the user requests it, and state where the
work was recorded so the user knows where to look.

## Every development request: intake before execution

For every actionable user development request—including a feature, bug fix, refactor, test, deployment, or skill change—update the durable NED work graph before implementation. Do this even when the user does not mention tracking. Pure explanations and clarification-only messages do not create work. An explicit user choice of another tracker takes precedence.

1. Initialize the correct project idempotently, then inspect `ned tree`, typed `list`, and relevant `get`/`history` records. Match the request to existing work before creating anything. A follow-up, retry, or resumed conversation normally continues its existing task.
2. Reuse the milestone goal when the requested outcome belongs to it. For a new multi-task outcome, create one goal with small child tasks using `--goal`. For a new actionable Chat outcome, create a goal even for a single task. Outside Chat, a standalone task may omit a goal. Do not attach unrelated work to an existing milestone.
3. Persist the user's requested outcome, scope, acceptance checks and dependencies when creating work, then select the execution path below. A manual worker claims before executing; an interactive planner leaves managed claims to Core. Keep the returned project/goal/task IDs in the handoff. Do not rely on chat memory as the work record.
4. On scope changes, inspect the current task and record newly required work as a separate linked task under the existing unfinished goal when appropriate. The CLI has no generic title/description edit, reparent, reopen, or arbitrary status command: never invent those commands or edit SQLite directly. Preserve original records; create explicit follow-up work for completed tasks or goals. For an active task, finish only its original verified scope and separately track additions.
5. Keep blockers, ownership, dependencies and completion evidence current through the supported commands below. Read back persisted state after each mutation. Do not claim another actor's task or close a milestone merely because a response was sent. If tracking is unavailable, report the failure and keep completion unverified while repairing the CLI/setup; never claim a record was saved.

## Plan first, then choose execution

Read this skill before changing the work graph. Inspect the registered project,
`tree`, task descriptions, history and dependencies before creating work. The
user asks for an outcome, not a new task per message: resume the original matching
unfinished task and preserve its IDs, completed planning and dependencies.

A request with multiple independently verifiable deliverables needs one outcome
goal and a small set of executable child tasks. Separate requested output files
are separate deliverables even when generating them is quick; a single bundled
implementation task must not hide their individual acceptance and delivery. Decompose before delegation;
queuing a single “plan and implement everything” task hides the requested outcome
and leaves no accountable child work. Use `--goal <returned-id>` on each child.
Use only the minimum tasks needed. For one Chat deliverable, one child is sufficient.
Record scope and acceptance in every child description.

If the user says “before coding”, “review the plan”, or “do not implement yet”,
create the plan and child tasks with `task create`, not `task queue`. Keep all
newly created children unclaimed and persist an explicit approval blocker on each
new implementation and verification child, including a new child already blocked
by dependencies.
Dependencies express execution order; clearing a prerequisite must not silently
release unapproved scope. Read each new child back after saving its approval hold.
A follow-up that says review is still ongoing does not change the approval or
blocker state of existing work: preserve its state and history, and hold only
the newly added scope. Change an existing blocker only when the user actually
changes that task’s condition or authorization; do not retrofit a new planning
policy onto earlier records.
Do not launch workers,
write application files or treat a planning reply as implementation approval.
An added requirement during plan review adds only its missing child under the
existing goal. A resumed task is not a reason to queue a replacement.

For approved executable work in NED Chat, use real task-bound subagents, including
small local work. “Local only” limits side effects; it does not authorize the
interactive planner to implement instead of a worker. The planner inspects,
decomposes, supervises and verifies; workers produce the requested deliverables.
Use the [managed execution lifecycle](references/managed-execution.md)
to supervise real Core task workers through independent verification, saved
outputs and owner-completion, then close the goal. Read that reference before
starting. Do not finish the interactive turn at a queue acknowledgment. The
supported explicit reconciliation path admits workers while Chat is open;
ordinary background scheduling waits for Chat to return.

For a user-authorized background handoff rather than supervised completion:
queue **new approved execution tasks** with `ned task
queue` (including `--goal` for a multi-task outcome). Core claims and starts the
separate task worker. Report only confirmed IDs and state. Apply the
[communication skill](../communication/SKILL.md) to the handoff. For small handoffs, put the verified state and
task name in one short sentence, for example: “The welcome update is queued
under ‘Update welcome text’ in Goals.” Follow with `Human action needed: None`
when applicable. If more than one point is needed, use literal Markdown bullets.
Avoid an extra navigation or status paragraph. For an existing task,
inspect the supported execution lifecycle before dispatch; `queue` creates a new
record and is not a resume or enrollment command. Do not duplicate work to make
it dispatchable. Outside interactive NED Chat, a manually assigned worker may claim and finish
that original task when no managed attempt owns it and the task is ready.
Inside Chat, use the managed path for that same existing ID.

A scheduled worker implements only its assigned scope, checks acceptance,
publishes actual delivery outputs and returns concise verification evidence.
It does not recursively queue the assignment, close another actor's task or
call its own response a successful managed attempt. Completion requires the
managed result verification and separate owner-completion steps below.

When the user reports an external hold, update the existing affected task with
`task block <id> --reason <actual-condition>` and read it back
before saying it is blocked. A verbal promise to wait does not stop durable work.
Preserve dependent tasks, completed work and the goal; do not substitute services
or ask for credentials when the user explicitly asks to wait.

## Context and planning

### Runtime isolation

Keep the same runtime selection on CLI, COM and native secret-tool calls. Runtime
files live in `<agent-home>/.ned`, not a universal OS-user store. Selection is:
explicit absolute `NED_AGENT_HOME`; then active Hermes markers
`HERMES_SESSION_ID`/`HERMES_SESSION_KEY`/`HERMES_SESSION_PLATFORM` choose
`HERMES_HOME` or OS `~/.hermes`; then `CODEX_THREAD_ID`/`CODEX_SESSION_ID`
choose `CODEX_HOME` or OS `~/.codex`. Hermes outranks inherited Codex markers.
Without an active marker, one configured `HERMES_HOME`/`CODEX_HOME` selects it;
both configured requires explicit `NED_AGENT_HOME`. No agent context keeps
standalone `~/.ned`. Never infer selection from directory existence or CWD.
Empty, relative, URL, NUL-containing or symlink selected roots fail rather than
silently falling back. Missing selected directories are initialized privately.

Two agents on the same canonical project normally have different work graphs,
Hub logins, logs, telemetry consent and secret vaults. A missing record after a
runtime switch is not proof of deletion or synchronization. Inspect the intended
store before creating duplicates. Never copy/migrate old DB/auth/secrets
automatically; initialize the new store, reauthenticate and save needed secrets
explicitly. Only when deliberately requested, `NED_AGENT_HOME="$HOME"` reuses
legacy shared `~/.ned`. `--database` overrides `NED_DATABASE_URL` for the DB only;
it never switches vault, credentials, telemetry or logs. The native Hermes plugin
binds its CLI child to the actual Hermes profile unless the operator explicitly
sets `NED_AGENT_HOME`. Gateway settings still use the selected Hermes profile,
independent of Codex storage. CLI/Node installation, caches, project files and
default skills rollout keep their existing ownership; do not relocate them or
change production HOME to select storage. For synthetic evaluation, explicitly
bind `NED_AGENT_HOME` to a disposable absolute home on every subprocess.

Use the same canonical project root, database and stable actor on every call. Agents pass `--actor agent:<stable-id>`; labels record ownership, not authentication. Runtime data belongs outside the repository. Initialize idempotently:

```bash
ned task init --project /absolute/project --actor agent:planner --json
ned status --project /absolute/project --actor agent:planner --json
ned tree --project /absolute/project --actor agent:planner --json
```

Inspect existing items before creating new ones so resuming work does not duplicate it. Create outcome-based milestones and focused tasks. Describe acceptance checks and exclusions in the description. Use returned IDs literally:

```bash
ned goal create "Customers can sign in" --description "Verified sign-in and recovery" --project /absolute/project --actor agent:planner --json
ned task create "Implement callback" --goal <goal-id> --description "Acceptance: valid callback opens session; invalid state is rejected" --priority 1 --project /absolute/project --actor agent:planner --json
ned task create "Investigate standalone request" --project /absolute/project --actor agent:planner --json
```

A task can instead use `--parent <goal-or-subgoal-id>` for existing nested plans. Do not combine `--goal` and `--parent`. A subgoal requires `--parent`; it is optional decomposition, not an execution task. Parent membership does not create a dependency.

## Execute and recover

1. Read `ned ready`, then claim one task with `ned task start <id>`. Pass the same project/actor and `--json` as above. Check success before doing work; a competing claim can fail.
2. Record prerequisites with `ned task block <id> --on <prerequisite-id>`. Record an external condition using `--reason <text>` and add `--service <name>` only for required user access. Store no credentials. Report the actual owner/action needed; do not invent access or bypass another actor's claim.
3. After an external condition resolves, use `ned task unblock <id>`; remaining dependencies still apply. Inspect `get`, `history`, `tree` and `ready` to resume after interruption. Give mutations a stable `--request-id <unique-operation-key>` when retry recovery matters. After an uncertain response, read back before retrying; replay only the identical command and input with the original key. A changed command under that key conflicts. Never blindly create a replacement or invent a new key to recover an uncertain mutation.
4. Verify the task's acceptance checks before `ned task done <id> --reason <evidence summary>`. The claiming actor completes it. Keep blocked or unverified work open.
5. Inspect milestone children and progress. Complete the goal explicitly with `ned goal done <id>` only after all children and its outcome are verified. Derived 100% progress does not close the stored goal.

For this no-ego-dev distribution, follow the merge/local deployment gate above;
run skills synchronization from the verified merged checkout. Fresh Hermes
sessions load new skill files; existing sessions may retain earlier instructions.

## NED API connection and recovery

Task commands use the authenticated NED API v1. By default the CLI starts
a temporary loopback backend for the selected runtime/database and closes it
after the command; no daemon, coordinator dispatch, model or gateway is required.
To share a running local COM/Core listener, set `NED_API_URL` or pass
`--api http://127.0.0.1:18791` on every command. Use the listener's actual loopback
URL, not a public tunnel/Hub URL. For a configured server the CLI reads its private
operator credential; standalone commands use a transient process-private bearer.
Legacy `NED_CORE_URL` remains supported; selection is `--api`, then `NED_API_URL`,
then `NED_CORE_URL`. Do not unset a failed configured selection to bypass it.
Never read, print or put either credential in arguments or task records.

The CLI verifies the server's runtime and database identity before sending task
arguments. `--database` selects the expected database, not a different server
database. A configured server failure, unauthorized response or context mismatch
must be repaired or truthfully reported; never silently unset the URL, switch
profiles, copy databases, or fall back to direct SQLite writes. Actor is an
ownership label, not authentication. Keep runtime, project, actor and database
consistent with the COM whose Goals & Tasks pane the user is viewing.

## Keep Goals & Tasks useful

Record a short product/business effect, a defensible remaining-time estimate
when known, and a visible output as work progresses. Unknown time stays null;
never fabricate a finish time, screenshot, effort or completed output. Tracked
time comes from working intervals in task history, not measured CPU time or
proof of labor. Update metadata without claiming a task done.

```bash
ned task delivery <task-id> --project /absolute/project --actor agent:planner --json
ned task delivery <task-id> --file /private/work/delivery.json --request-id <publish-key> --project /absolute/project --actor agent:planner --json
ned goal delivery <goal-id> --file /private/work/goal-delivery.json --project /absolute/project --actor agent:planner --json
ned task attempts <task-id> --project /absolute/project --actor agent:planner --json
```

The JSON file is a **complete replacement**, not a patch. Read the saved delivery
first, preserve every desired output, and write only the supported fields (omit
read-only `updatedAt`). Omitted impact, estimates and outputs reset. Example:

```json
{"impact":"Shoppers can complete checkout","remainingSeconds":null,"estimatedFinish":null,"outputs":[{"id":"verification","kind":"document","title":"Verification note","text":"Synthetic example only; replace with actual results."}]}
```

Impact is one line of at most 240 characters. See [owner-facing results](#write-the-result-the-owner-will-see). `remainingSeconds` is null or0–31,536,000;
`estimatedFinish` is null or canonical UTC ISO with milliseconds. Include≤3
outputs, unique ASCII IDs1–64characters, titles1–120characters. Documents use
`kind:"document"` and `text`≤32,768 characters. For a private review handoff, use a single
plain-text unified diff with a safe filename like release.patch or release.diff
(up to 256 KiB UTF-8). Verify the downloaded bytes against the original.
Never send split base64 chunks or an internal path to an owner. Images use `kind:"image"` and an
actual PNG/JPEG base64 `image` data URI≤32,768characters; no paths, remote URLs,
SVG or HTML. Core validates/normalizes images; the complete HTTP body must fit
512 KiB for delivery only. Store temporary delivery files outside the repo;
exclude secrets, private logs and unapproved conversation content. Read back the
saved record after publication. Updating with a new request key intentionally
replaces the old record; do not reuse an old key for changed metadata.

`task attempts` returns at most20 newest attempt summaries and `nextCursor`.
Pass a non-null token unchanged with `--cursor <token>` on the same task/project
to continue. Retain task/attempt/session IDs literally; a session title is not a
mapping key. Queued is not running; awaiting_verification is not success. The
CLI command is inspection only: it never enrolls, launches, retries or stops a
worker. Use COM's task Details to inspect captured results and bound session
logs. Follow the existing orchestrator's verification/ownership flow for managed
work; never bypass `verification_required` or complete another actor's task.

## Reporting

Report actual persisted state, acceptance evidence and unresolved blockers. A task is not complete merely because an agent returned. Use JSON output and exit status as evidence. Failures exit nonzero; inspect state before retrying. The SQLite default is the selected runtime's `.ned/ned.sqlite` (standalone no-context: `~/.ned/ned.sqlite`); `--database` overrides `NED_DATABASE_URL` for the DB only. No remote tracker, model call or Hermes restart is required for task commands.

## Secret handoff during development

When work needs a password/token or the user wants to set one, choose a meaningful
key such as ADMIN_PASSWORD and call native `ned` with
`{action:"request_secret",key:"ADMIN_PASSWORD"}`. COM renders Enter secret from the
successful persisted tool result; the user supplies its value through that private
form. Never ask for a value in chat, accept a value/path parameter for this action,
construct a card in Markdown or claim the secret is saved just because the request
succeeded. A request only invites entry. Wait for the user to save and continue;
then check availability with CLI private-file retrieval. Do not automatically send
a chat message on submission. Requests expire in15minutes; request again when
unavailable. If native tooling/COM cards are unavailable, direct the user to
COM → Settings → Secrets and ask only for its key. Never put values in tasks,
issues, descriptions, logs or replies.
Verify that the installed CLI supports `ned secret --help`; from a trusted development checkout use `node bin/ned.js secret` if the installed release is older. Never pretend an unsupported command retrieved a value.
Retrieve it with `ned secret get ADMIN_PASSWORD --file`; this prints a private
path, not the value. Pass that file directly to the consuming tool's secret-file
option or a private process input. Do not cat/read the bytes into a tool transcript,
echo them, add them to command arguments, or include them in logs/final messages.
If the consumer needs an environment variable, load from the file inside the
process without shell tracing or printing its value. Raw `ned secret get KEY`
intentionally outputs plaintext and is unsuitable for chat-visible tool output.
If the key is missing, request it through the native card (Settings fallback);
never invent a value or report access succeeded. Vault scope is the selected agent/profile's NED home, shared across its projects;
`--database` does not choose a different vault. File exports are plaintext0600 and
persist until replacement/deletion; consumer copies are the caller's cleanup duty.

When the user asks to receive a saved password/token, prefer the native Hermes
`ned` tool with `action: secure_share_secret` and the private export `path`.
Obtain that path through CLI `secret get KEY --file` without reading the bytes.
The tool verifies a current managed export and returns only an expiring reference.
COM renders the successful tool result as a Secret ready card with explicit
Reveal secret. Do not paste the path, reference or value into assistant prose,
construct a card in Markdown, claim sharing succeeded after a failed tool result,
or share arbitrary files. If the tool/CLI is unavailable, explain the missing
installation and direct the user to Settings; do not fall back to echoing secrets.
Only canonical native tool history produces a card, after reply completion.
