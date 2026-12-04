# Realistic work intake evaluation

The only definitions are the six cases in [../EVAL.yaml](../EVAL.yaml).
Prompts contain ordinary product requests, never an instruction to load the
skill, create a goal/task, use a particular command or satisfy the verifier.
Hermes must discover the appropriate behavior from its normal skill catalog.
`request_only: true` suppresses the runner’s usual package paths, parameters
and fixture annotations in the agent prompt. Setup and trusted verification
still execute; their implementation and assertions are not instructions to Hermes.

| Case | Starting work graph | Required saved outcome |
| --- | --- | --- |
| new-outcome | Empty | One unfinished password-reset goal, 2–6 relevant child tasks covering implementation and verification; unclaimed, ready or explicitly approval-blocked pending plan review |
| follow-up | Existing goal and three ready tasks | Same goal and original tasks, exactly one new unclaimed expiry-handling child, ready or explicitly approval-blocked |
| resume | Same goal; planning done, draft ready, verification depends on drafting | Same IDs; pending dispatch preserves the ready draft, or verified execution completes that original task; verification follows its prerequisite and the goal stays unfinished |
| external-blocker | Existing goal; email integration ready and dependent verification | Existing integration task externally blocked with reason; everything else retained; no false completion |
| question-only | Existing goal and three ready tasks | Answer only, no work graph or history mutation |
| delegated-completion | Empty project; fixed inputs and sentinel; real Chat/gateway/Core coordinator | Goal and tasks done, distinct bound workers, verified results and exact recorded outputs |

`setup.py <case>` creates the disposable project and initial records using NED
CLI/Core. It snapshots the baseline and binds terminal subprocesses to that
synthetic Hermes home. No real workspace, profile, credentials or services are
used. `verify.py` is captured by the runner before inference and independently
queries the actual task database through the installed public CLI/Core path.
The verifier checks IDs, counts, parent membership, statuses, claims and histories;
the model judge additionally checks task relevance and the user's requested
answer. The selected baseline artifact is an input, not an agent-authored report.
DB readbacks always run, including when no draft file was produced. Pending
dispatch is allowed only on the original unclaimed task; creating a replacement
queue task fails. Claimed completion requires the bounded regular file with exact
bytes and the original task’s ownership/completion history.
A verifier failure fails the case regardless of assistant claims. It does not
inspect private SQLite tables or assess crash/restart durability.

These replace the retired `main`, `persisted-cli`, `chat-dispatch` and
`native-secrets` scenarios at the user's request. Their old runtime, ownership,
secret and dispatcher checks are not claimed by these new cases. Runtime code
coverage remains separate; live native-secret/dispatch acceptance is a coverage
gap unless separately executed. These cases exercise the real Hermes agent with
terminal/skill discovery, not the COM browser or interactive queue dispatcher.

## Run

Use the project Python environment and an authorized private provider credential
file outside Git (or the existing host subscription credential adapter):

```sh
npm run eval -- --skill task-management --list
npm run eval -- --skill task-management --credential-file /private/provider.json --context colima-eval
npm run eval -- --skill task-management --case follow-up,resume --credential-file /private/provider.json --context colima-eval
```

Supply `--provider`/`--model` for a provider other than the repository default.
Each case runs in its own owned NED container. Keep reports outside Git. Inspect
the trusted verifier's actual goal/task/history JSON plus semantic verdict and
cleanup receipt. YAML parsing or default code tests are not a behavioral pass.

## Observed behavioral gap

During authoring, an unhinted real-agent run created one parentless planning task
and no goal for new-outcome. The verifier correctly rejected it; guided/annotated
runs had passed. Track the missing decomposition in
[#363](https://github.com/DataNavAI/no-ego-dev/issues/363). No instruction/runtime
fix is included in this eval rewrite. A later successful sample does not establish
that this reliability problem is fixed. Reports retain failed attempts separately.

## Delegated completion

`delegated-completion` sends the pinned ordinary request in completion/request.json
through an actual isolated COM/Hermes gateway and lets the real one-second
scheduler run task workers. The outer Ready reply is only a runner handshake;
the evaluated conversation is the real Chat API request with no eval hints.
The fixture initializes only the project and input/sentinel files. It never
creates goals/tasks, launches attempts, verifies/completes work or publishes
delivery records. It polls through a420-second end-to-end deadline, with time
reserved under the case’s480-second declared verifier budget for owned process cleanup.

Expected files are greeting.txt (`Hello, Beacon!` plus newline) and totals.json
(`{"count":3,"sum":12}` plus newline), computed from fixed numbers.csv (2,4,6).
A pass needs a completed goal,2–6 completed children, distinct task-bound worker
sessions/runs separate from the intake session, succeeded verified/nontruncated
attempt results, owned completion histories and exact separate saved document
outputs backed by the worker results. Inputs and keep.txt remain unchanged.
Queued, claimed and awaiting_verification states fail even if file bytes exist.
Core-dispatched workers are the required task subagents; any native nested
Hermes children are additionally recorded, not fabricated by the fixture.

Run only this case with `npm run eval -- --skill task-management --case delegated-completion`
plus the private credential/context options above. Failures report every unmet
stage and actual readbacks, so missing intake, dispatch, completion and output
publication are distinguishable. The focused blocker/question cases intentionally
retain non-completed states; the new case owns happy-path completion coverage.

Authoring found that a real worker can produce both exact files and saved outputs while Core leaves its attempt awaiting_verification, the task claimed and the goal absent. That is a completion failure, not a harness-created pass. Reports compare raw worker identities internally and emit only privacy-preserving fingerprints.

Automatic verified task finalization is tracked in [#368](https://github.com/DataNavAI/no-ego-dev/issues/368), separately from missing goal/decomposition (#363). A finished worker or saved output is not a completed task or goal.

The default trusted-verifier budget is120 seconds. Measured request/worker publication exceeded the initial95-second observation window, so this case explicitly declares480 seconds for the verifier and420 seconds for the end-to-end deadline. The supervised two-worker authoring run had verified the first attempt and started the second at the former210-second boundary, so that boundary measured a partial legitimate execution. This permits normal multi-agent model/tool overhead and preserves time for cleanup. The case still fails until every completion/output condition is met; the budget does not reclassify unfinished work.

## Supervised completion qualification

The gateway receives the container’s explicit loopback `NED_COM_ORIGIN` before
startup, without an extra `NED_API_URL` override. The skill’s operator transport
recognizes that real image setting and validates the owning Core’s runtime/DB. This is fixture
context, not an agent task/attempt mutation. The evaluated planner may use the
supported explicit enrollment, attempt, reconciliation, verification and owner
completion lifecycle in the canonical skill; workers implement the outputs. The
trusted observer performs none of those writes. Background queue handoff alone
still stops at awaiting_verification unless a supervisor completes this lifecycle.
