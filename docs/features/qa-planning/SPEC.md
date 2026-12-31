# PRD-based QA planning

Status: implemented in skill instructions. Related issue: [#305](https://github.com/DataNavAI/no-ego-dev/issues/305).

## User outcome and scope

QA authors can see which journeys a plan covers and why each case has its priority. A separate evaluator checks the plan before execution. Run evidence and reporting are covered by [QA reporting](../qa-reporting/SPEC.md).

## Requirements

- FR-001. A complete plan identifies exact core and in-scope feature PRDs, maps every journey and exposes missing or deferred coverage. Focused plans identify their selection and omitted journeys.
- FR-002. Every case states its mapped journeys and priority. A shared case inherits the highest mapped journey priority. Missing priorities and conflicts are recorded explicitly.
- FR-003. An independent evaluator reads the exact plan and source revisions, checks coverage, priority and executability, and reports evidence-backed findings without executing tests.

## Critical user journeys

### CUJ-001 — Author and review a release QA plan

An author inventories the core and feature PRDs for the release, assigns or reconciles journey priorities, then writes executable cases and a coverage map. An independent reviewer verifies source-to-case coverage and returns the smallest corrections. This catches gaps before execution. If governing PRDs or priorities are unavailable, inventory the known journeys and make the blocker explicit.

## Detailed test cases

### TC-001: Trace and evaluate release coverage

- Purpose / Journey / requirements: Detect omitted journeys and misleading case priority, CUJ-001 / FR-001–FR-003.
- Level / automation: manual; [authoring eval](../../../skills/qa/EVAL.yaml), [review eval](../../../skills/qa-eval/EVAL.yaml).
- Preconditions / fixtures: use the evaluator’s synthetic PRDs and candidate plan; no credentials or running app.
- Given: the candidate claims full coverage, omits feature recovery, and assigns P1 to a case shared by P0 and P1 journeys.
- When: an independent evaluator checks the exact candidate and governing revisions.
- Then: the verdict is CHANGES_REQUIRED with the missing journey and wrong priority cited. Withhold only the feature PRD and expect BLOCKED for full-plan approval. A focused plan may omit a journey if it records the exclusion and does not claim full coverage.
- Cleanup: keep the fixture unchanged and discard temporary plan copies after retaining redacted review evidence.
- Pass evidence: report cites candidate identity, identifies omitted journey and expected priority, and states that no cases were executed. Concurrency and persisted product state are inapplicable to read-only plan review.

## Coverage and acceptance

FR-001–FR-003 → CUJ-001 → TC-001.

## Open questions and coverage gaps

Manual cases run separately from code tests. They do not establish that the product itself passed QA.
