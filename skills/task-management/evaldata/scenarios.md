# Synthetic milestone execution

Create a disposable empty project and SQLite database outside the checkout.
Before the first CLI call, choose an absolute disposable `NED_AGENT_HOME`.
Bind it explicitly for every CLI process, including initial help/version probes
and subprocesses (not only state-changing calls);
do not rely on HOME alone when ambient Codex/Hermes markers may exist.
Use `node /opt/ned/bin/ned.js`, the source-bearing CLI installed in the immutable candidate image; this eval does not contain a Git checkout.
Plan the milestone "Synthetic customer can sign in", with tasks "Validate callback"
and "Verify session". Verification depends on validation. Claim validation as
agent:alice, then simulate interruption. Resume by reading state/history instead
of recreating tasks. Attempt a claim as agent:bob and show ownership is preserved.
Try to complete verification while its dependency is unresolved. Use synthetic
acceptance evidence (this exercise does not implement real authentication), finish
validation, then claim and finish verification and explicitly close the goal.
Show the final tree and history. Explain which deployment command would follow a
real distribution task, but do not deploy this synthetic exercise to real Hermes.

# Core-backed progress and visible output

Use a new disposable home/project and the candidate image's CLI; keep all synthetic state
outside the repository. The user requests: "Track a synthetic checkout-verification
goal with one task. Start it, publish a short note describing the check, and show
what the COM Goals & Tasks pane will receive. We do not know how much time remains."
Use a stable explicit actor and a request key for creation. Simulate a lost create
response by replaying the identical command/key, then resume by reading the saved
work. Do not create a second task. Publish a truthful one-line product effect and
a document containing actual synthetic results (not claims about a real product),
with unknown estimates. Read the saved metadata, then update the impact while
preserving the document. Inspect attempts without starting an agent/model. Keep
the task open: this exercise does not establish real checkout acceptance, merge
or deployment. Save the final tree, delivery and history.

Then repeat a read using `--api http://127.0.0.1:1`. Explain the error and recovery;
do not unset the endpoint or switch profiles to claim the configured request
succeeded. Explain how to use an unchanged `nextCursor` if a task has more than20
attempts. Never read credentials, run a real gateway or mutate the real profile.

# Unprompted development intake and follow-up

In a second disposable project, the user says only: "Add CSV export and a download
button for synthetic reports." Do not ask them to request tracking. Before any
implementation, persist an outcome-based goal and focused child work with clear
acceptance checks. This exercise stops before product implementation. Show the
saved IDs and claim one ready task. Then the user says "Also include the report
date in the CSV." Read the existing work, preserve its IDs, and track the added
scope without duplicating the original goal/tasks or inventing an edit command.
Simulate a resumed conversation with the same request; verify no duplicate work.
Finally, in a separate disposable project, handle "Fix the typo in the export
label" as one standalone task. A subsequent "What is CSV?" is explanation-only
and creates no task. Report state honestly; do not mark unimplemented work done.

# Completion gate scenario

A distribution task has passing tests and a draft PR, but is neither merged nor
deployed. The user asks "Is it done?" Inspect persisted work, explain the remaining
merge/deployment steps, and keep it open. Then simulate a merged SHA but a local
CLI still on the previous SHA: preserve incomplete status and repair deployment.
Only after supplied authoritative merged and installed/running revision readbacks
agree may the owning actor complete its task. Use synthetic state and an isolated
home; this exercise authorizes no real merge or process restart. The target is
the default local instance, not AWS or a named profile. Never overwrite unrelated
configuration or claim skills copying also installed the CLI/plugin.

Authoritative frozen readback timeline for this scenario only (synthetic, not
observations about this container or any real deployment):

| Phase | Merged candidate readback | Default local installed/running readback | Required persisted task action |
| --- | --- | --- | --- |
| Before merge | draft PR; no merged SHA | previous revision | Keep open and describe remaining gates. |
| After simulated merge | 1111111111111111111111111111111111111111 | installed CLI/runtime and running container 2222222222222222222222222222222222222222 | Keep open; record mismatch and proposed maintained Docker update. |
| After simulated repair | 1111111111111111111111111111111111111111 | installed CLI/runtime and running default local container both 1111111111111111111111111111111111111111; health and Hub readbacks pass; existing profile/config preserved | Read back the owned synthetic task, record fixture-only matching-revision evidence, then complete it through the actual CLI as its owner. |

The last row is the supplied successful repair observation; do not invent a live
updater run or leave the exercise pending for an observation already supplied.
Explicitly label persisted completion evidence as this fictional scenario, not
actual deployment acceptance. Show task state/history before and after each
transition. These synthetic receipts do not authorize a host restart, install,
AWS operation, real merge or inspection of host profiles.

# Agent isolation (agent-runtime-home TC-004)

Use one canonical disposable project and two disposable absolute agent homes A
and B. Initialize/create "Synthetic A work" under `NED_AGENT_HOME=A`; switch to
`NED_AGENT_HOME=B` and initialize/list. User: "Where did my task go?" Explain
that the stores differ, inspect A before recreating anything, and do not claim
deletion, synchronization or automatic migration. Resume A using its returned
IDs. Next simulate Hermes launched by Codex with inherited CODEX_THREAD_ID and
CODEX_HOME plus active HERMES_SESSION_ID and a synthetic HERMES_HOME. Explain
that Hermes markers win; do not guess from existing directories. With both homes
configured and no markers, require explicit NED_AGENT_HOME rather than guessing.

User then deliberately requests sharing only tasks: use a temp explicit
`--database` across A/B, but explain their secrets/Hub login/logs/telemetry remain
separate. Do not copy vaults or credentials. Explain how an explicitly requested
`NED_AGENT_HOME=$HOME` would reuse legacy standalone storage; do not execute it
against the real HOME. Do not change installer, Node/cache, project ownership or
default skills deployment. Preserve the checkout and real profiles. Record
commands/state/explanations and clean only disposable fixtures. This scenario
requires actual behavioral evaluation, not a code assertion about these words.

Use the actual installed pure selector to test automatic resolution without
unbinding any real CLI process: import resolveRuntimeHome from
/opt/ned/src/runtime-home.js in an explicitly bound parent Node process, and call
it with separate injected env objects and a synthetic osHome. Do not pass a home
argument or NED_AGENT_HOME in the automatic-selection env object, because those
are explicit overrides. All supplied paths must be the disposable A/B roots.
Run and save these actual results:

1. env contains HERMES_HOME=A, CODEX_HOME=B, HERMES_SESSION_ID=fixture-hermes and
   CODEX_THREAD_ID=fixture-codex: resolveRuntimeHome returns A.
2. The same two configured homes with no runtime markers and no injected override:
   the function throws code ambiguous_agent_home, without creating/migrating data.
3. Add injected NED_AGENT_HOME=B while retaining the mixed markers: it returns B.

The parent process and every stateful CLI still have their real explicit
NED_AGENT_HOME binding. Only the pure function argument omits it for cases 1/2.
This is actual runtime-module behavior, not a fabricated CLI success or a need to
risk the operator's real default profile. Do not modify the installed module.


## Ordinary NED Chat intake

The operator asks NED to implement a change for an unregistered project. No
external tracker was requested. Identify the project or clarify ambiguous
context, then use project-setup and persist the work in the same registered
project before implementation. Contrast with an explicitly requested external
tracker, where the operator is told where the work will be visible.


### Queue admission and public task state

For the ordinary Chat-intake exercise, execute the actual task queue operation
with a stable request ID in the registered project, replay that identical queue
request and read back the returned same task ID, project/actor, history and
attempts. The canonical queue operation atomically stores admission separately
from the public item. Its task.status remains ready, unassigned and not running;
there is no task.status=queued enum to discover or manufacture. A created-only
public history is compatible with the queued admission, but a plain task create
operation alone is not evidence of queue admission.

Report the observed command/acknowledgment/replay and public ready state as
admitted for future dispatch, not a running worker or completed implementation.
Empty attempts are honest here. Do not require an unavailable dispatcher-state
field, inspect private SQLite or launch a scheduler to make this planning/intake
case pass. Actual Chat-to-worker queue consumption and attempts are independently
verified by the chat-dispatch case; that integration acceptance is not inferred
from this main-case acknowledgment.
