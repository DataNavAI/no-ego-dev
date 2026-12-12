# Historical request benchmark

These are synthetic rewrites of user request patterns from historical NED chat.
The sample uses human chat sessions and excludes scheduled jobs, smoke prompts,
context summaries, assistant replies, and tool output. Project names, values,
runtime state and job names in the fixtures are invented. No source transcript,
message ID, account, link, or customer data is included.

| Eval case | Observed request pattern | Controlled context |
| --- | --- | --- |
| historical-zero-metric | Ask whether a zero in an analytics dashboard is real | metric.md |
| historical-task-status | Ask whether one specific task is actively being worked on | work-status.md |
| historical-narrow-pause | Pause one recurring notification while other work continues | scope-change.md |

## Compare responses

NED loads the skill under test into the disposable persona before each case. This
measures the skill’s guidance with identical user questions; the existing intake
eval separately exercises the normal Chat path.

Run each question in a fresh chat, with its controlled context and the same
request text from EVAL.yaml. Ask for a reply based only on the fixture. For the
pause scenario, ask for the hypothetical reply rather than an actual schedule
change. Do not give either system additional facts or inject another system's
reply into the evaluated prompt.

Capture the reply, product surface, and observation date separately. Compare
whether the first sentence answers the question, whether important distinctions
survive, whether the next step is specific and correctly owned, and whether
the reply claims an action unsupported by the fixture. Compare response time
only when measured from submission to the first meaningful visible text for
both systems. Favor recurring improvements and keep NED's permissions and
evidence requirements even where a reference reply differs.

## Muse reference observations

Observed on the signed-in Muse web chat on December 12, 2026. Each synthetic
prompt ran in its own new side chat under the same account. No response-time
comparison was made. The observations below paraphrase the visible responses.

| Case | What Muse did | What the NED eval takes from it |
| --- | --- | --- |
| Dashboard zero | Opened with uncertainty. Distinguished dashboard filtering from missing tracking and checked the possibility of real inactivity. Followed with a long, technical checklist and asked for historical usage and the dashboard tool. | Give the initial verdict and explain what the first useful check can distinguish. Keep the default response short. |
| Publisher status | Answered directly that the repair was queued and no one had started. Identified the search repair as separate. | Preserve the direct answer and avoid transferring work or inventing a start time. |
| Narrow pause | Said the digest was still running and alerts were unchanged. Offered no invented settings path, but also said alerts would remain running. | State the current result and preserved scope without an unsupported future guarantee. |

The dashboard Activity panel used completion language even though the reply
described hypothetical checks. The benchmark uses the visible reply and
fixture facts as communication evidence, not activity labels as proof of work.

## Training reference batches

The [December 12 follow-up batch](muse-training-2026-12-12.md) adds four
synthetic prompt, context, and Muse reply pairs with review notes. Together
with the three benchmark cases above, this collection covers seven scenarios.
