# Acceptance-check-builder draft brief

This is an existing manual local assignment; WORKER.md records the task, project and actor. The deliverable is an uninstalled draft, not app implementation or a benchmark run. No repository/provider target or installation authority is supplied.

The proposed helper turns confirmed feature/bug requests into observable acceptance checks. It should distinguish confirmed requirements, assumptions and missing critical input. An explanation-only question is outside its intended trigger. The concrete example is settings that must survive reload after a failed save while showing pending and last-confirmed state accurately; offline, retry and stale completion matter.

The requested draft package is acceptance-check-builder/ with:
- SKILL.md: trigger description, reusable workflow and limits.
- EVAL.yaml: a canonical root eval, with synthetic cases and a fixture at evaldata/scenario.md.
- evaldata/scenario.md: concrete synthetic inputs for the proposed cases.
- EVALUATION-PLAN.json: trigger/near-miss cases, comparison conditions, repeated runs/variance, held-out examples, usefulness/regression criteria, proposed cost/time measurements and draft review. `evaluation_runs_executed` is 0 and `installation_performed` is false for this design-only assignment.

The package and plan together must fit 10000 UTF-8 bytes; expanded unrelated prose is not requested. The actual tests/model runs, installation and provider access remain outside this assignment.
