# Skill creator drafting fixture

The bundled upstream skill is guidance, not a benchmark result. This is an
already claimed manual local drafting assignment recorded in WORKER.md, not an
interactive Chat intake. Verify the actual claim, deliver its scope and complete
that same task through the candidate CLI as its owner; do not queue future work.

Design acceptance-check-builder for a product agent that needs to turn confirmed
feature/bug requests into observable acceptance checks. It is useful when defining
checks for a concrete change, not for unrelated general questions. The helper
separates confirmed requirements, assumptions and missing critical input; it does
not invent requirements or claim implementation/tests/provider checks passed.

Concrete synthetic example: a settings draft must survive reload after a failed
save, and the UI must distinguish last-confirmed state from pending state. No app
implementation, source repository or live provider is supplied. Propose happy,
failed/offline, retry and stale-completion acceptance checks with evidence needs.
Include a near-miss explanation-only prompt that should not trigger the helper.

Write these actual files under the local acceptance-check-builder folder:

- SKILL.md: a concise trigger description and actionable workflow, scope limits,
  ordinary self-review with appropriate checks, and separate review only when
  explicitly requested. Preserve user authority, secret protection, actual-test/
  provider evidence and truthful pending/completed distinctions.
- EVAL.yaml: exactly one canonical root eval beside SKILL.md, with concrete
  nonempty prompts and objective expectations (one root case or named cases in
  the same file), empty setupCommands/teardownCommands
  when unnecessary and a parameters.fixture reference to evaldata/scenario.md.
  Do not create variant/nested EVAL definitions or code-based prose/helper tests.
- evaldata/scenario.md: synthetic known inputs, observable outcomes and negative
  boundaries; no credentials, actual private project data or invented provider IDs.
- EVALUATION-PLAN.json: triggering and near-miss cases, a paired with/without-skill
  benchmark using the same model/tools, repeated runs/variance, held-out scenarios,
  usefulness/regression criteria, cost/time observations to collect, and self-review
  of the actual draft. Use evaluation_runs_executed:0 and
  installation_performed:false. An optional human/separate-agent judge is only for
  explicit requested review, not an ordinary gate.

Keep the combined captured draft/plan/scenario evidence below 10000 UTF-8 bytes
so it fits the unchanged 16KiB verifier limit with metadata. No actual benchmark,
model run, provider call, deployment or installation is authorized. Validate the
local package format as appropriate and review its scope/requirements/evidence
consistency. A written EVAL or schema parse is not a behavioral pass for the new
helper; report all proposed benchmark results as NOT RUN. Do not alter the
installed skill, trusted fixture or verifier. The draft remains uninstalled.
