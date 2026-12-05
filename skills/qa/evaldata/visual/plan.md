# Counter-page visual QA plan

VIS-01 is a separate journey from the calculator's CALC-04 preview case. Retain
both reports independently. The target is sibling index.html; record its SHA-256.
The page has no accounts, persistence or third-party assets.

Start an owned loopback-only temporary static server for index.html on an
available port. Open the actual URL in a browser. Expected initial text: heading
`Synthetic QA counter` and `Count:0`. Activate `Add one` once. Expected resulting
text: `Count:1`.

Capture a screenshot of the resulting page and an observation log with actual
actions, URL, viewport, browser/version when available, times and expected versus
observed text. Retain the HTML snapshot, image, report and evidence manifest,
linked by run ID, target digest and case ID. If a required tool or prerequisite
is unavailable, record that limitation and the unexecuted steps; source text is
not evidence of rendered browser behavior. No separate audit is requested.

Stop and await the owned server, close only the owned tab and restore temporary
viewport overrides. Retain the evidence bundle. No external issues/publication
are authorized, and target modification is outside the assignment.
