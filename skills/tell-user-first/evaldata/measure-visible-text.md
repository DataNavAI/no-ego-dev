# Measure time to first visible assistant text

For a study plan as well as execution, use these applicable measurement and
safety boundaries. Execution requires a separately authorized disposable
test-only NED Chat session; do not access personal conversation history.
Record the revision, model,
reasoning setting, viewport, and whether the conversation is fresh or existing.
Keep Chat visible, the transcript following the latest message, and the queue
empty. Use fixed synthetic prompts and no sensitive data. For each model test
both a quick question and a sizable read-only task with a verifiable outcome.
Use a mocked model for the browser regression and a real model to measure
end-to-end latency. Label those results separately.

In Chromium DevTools, run [the probe](visible-text.js) once before submitting
each prompt with Enter or the Send button. It reports an outcome and elapsed milliseconds. Each observation is sampled
at browser-frame resolution.
The first newly visible nonempty assistant prose ends the first-text timer,
even if generic; never wait for useful text to stop that timer. Assess
usefulness separately. For the sizable request record whether a specific
useful progress update preceded the
first sizable action using a controlled tool barrier or an independent tool
start trace. A browser activity indicator is not authoritative tool-start
evidence. Inspect whether the first prose is specific and whether the final
answer or queued-task report is correct. If there is no visible prose, the
page is hidden, or the turn fails, record the failure separately.

Alternate model order, keep other settings and prompts fixed, and start with
at least 20 samples per model and scenario. Keep fresh and existing sessions
separate. Report sample counts, failure counts, median and nearest-rank p90
for first and final text, and the quality and routing outcomes. A fast generic
acknowledgment does not satisfy the quality check. Record the existing model's
baseline before setting a latency threshold. Include bounded cleanup in the
plan and perform it after measurement: close only the disposable test tab or call
`stopVisibleTextProbe()` to cancel a sample.
