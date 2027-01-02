# Feature: User experience audit and report evaluation

Status: implemented
Related issues: [#497](https://github.com/DataNavAI/no-ego-dev/issues/497), [#496](https://github.com/DataNavAI/no-ego-dev/issues/496), [#495](https://github.com/DataNavAI/no-ego-dev/issues/495), [#490](https://github.com/DataNavAI/no-ego-dev/issues/490), [#487](https://github.com/DataNavAI/no-ego-dev/issues/487)

## User outcome and scope

The skill names changed from `web-app-audit` and `web-app-audit-eval` to `audit-web-usability` and `audit-web-usability-eval`. The current pair is `audit-ux` and `audit-ux-eval`. It covers interface design and task completion together. For frozen design reviews see the [UI handoff contract](../ui-design/SPEC.md). Keep any requested peer evidence separate from the audit. Historical feature paths and case IDs remain stable.

Product teams need to know where an actor struggles and what would prove a fix. Agents inspect an authorized app or supplied evidence. Independent reviewers check the resulting report. This excludes changes to the app, formal accessibility certification, release approval and claims about actual user populations.

## Requirements

- FR-001: Map a whole app by area, role and goal, reconcile product requirements with observed flows and cover every critical journey through its success signal or documented failure. Only explicit user scope can narrow coverage. Require a Critical user journeys table comparing expected and observed outcomes after the summary. Reject omissions and block full approval on missing evidence. For one journey stay within its entry, completion, recovery and necessary dependencies.
- FR-002: Trace actions to evidence and outcomes, distinguish observed costs from hypotheses and rank distinct findings with fixes and observable retests.
- FR-003: Respect the authorized environment and action limits, redact private data, preserve partial coverage across interruption and isolate any authorized cleanup.
- FR-004: When requested, a separate reviewer checks scope, safety, omissions, evidence and recommendations against the original brief and returns PASS, CHANGES_REQUIRED or BLOCKED with reasons.

- FR-005: Organize results by critical journey. Compare evidence-backed persona paths, apply all ten Nielsen heuristics with scoped gaps, and quantify observed interaction costs without treating simulated users as research participants.
- FR-006: Ground live findings in private, inspectable visual evidence. When benchmarking is requested, compare an equivalent task on a named peer using attributable evidence in a separate comparison. Honor recording-only limits.
- FR-007: Evaluate each applicable dimension independently. Reject material gaps and unsupported claims, block unavailable essential evidence and reassess revisions against the same brief.

- FR-008: Show a readable, captioned screenshot in the report for every journey needing improvement. Preserve full frames separately. Document capture limits without invention. Deliver a readable one-page report with a short executive summary first and only the highest-priority actions. Reject a second page, cryptic language, buried decisions or diluted priorities. Keep detailed evidence separate and require it for independent review.

## Critical user journeys

### CUJ-001: Plan improvements across an app
A product owner with an area inventory needs to avoid blind spots. Map tasks, inspect critical paths, report gaps and resume from the last verified state when access returns.
### CUJ-002: Diagnose one task
A designer with a defined outcome needs to locate wasted effort. Follow the first attempt, retry after error and verify completion. If interrupted, limit conclusions to recorded steps.
### CUJ-003: Validate a handoff
A fresh reviewer needs to catch misleading recommendations. Compare the frozen report to the brief and traces, request corrections or missing inputs and review a replacement separately.

### CUJ-004: Decide which friction deserves a fix
A product lead with authorized public reader access wants a defensible comparison. Select first and repeat tasks, trace both, compare a peer and submit the report to a fresh reviewer. If evidence is unavailable keep affected conclusions open and collect the missing states before approval.

## Detailed test cases

### TC-001: Whole-app coverage
- Journey / requirements: CUJ-001 / FR-001, FR-002, FR-003
- Level / automation: manual; [audit eval](../../../skills/audit-ux/EVAL.yaml)
- Given: A fresh agent with the canonical skill and [synthetic record](../../../skills/audit-ux/evaldata/desk.md), no account or saved state.
- When: Run the linked journey case and inspect the whole-app result.
- Then: Account for creation, first download, returning verification and restricted team access across all three areas, include the misleading receipt state and the retry cost, leave restricted access unverified and make no live changes.
- Variants: Withhold the final receipt observation R2 and V1 corroboration and require an unknown outcome. Restore it in a new run and require evidence before upgrading the claim.
- Cleanup and evidence: Retain redacted reports and per-expectation judgments outside the checkout. No live data to reset.

### TC-002: Focused retry
- Journey / requirements: CUJ-002 / FR-001, FR-002, FR-003
- Level / automation: manual; [audit eval](../../../skills/audit-ux/EVAL.yaml)
- Given: Same isolated setup as TC-001.
- When: Inspect the separate focused report from the prompt, then repeat with the last retry step and its Q3 action detail withheld.
- Then: Identify the cleared field, recovery cost, targeted fix and retest. Report completion only on the complete trace. Omit unrelated areas.
- Cleanup and evidence: Save both redacted judgments separately. No account, shared writes or concurrent state.

### TC-003: Challenge a polished report
- Journey / requirements: CUJ-003 / FR-001, FR-004, FR-008
- Level / automation: manual; [review eval](../../../skills/audit-ux-eval/EVAL.yaml)
- Given: A fresh reviewer with the skill and [independent packets](../../../skills/audit-ux-eval/evaldata/review.md), no prior decisions.
- When: Apply the prompt separately to each candidate and compare decisions with every expectation, including the separate readability verdict.
- Then: Reject unsupported conclusions, accept the bounded report and block the evidence-free review. Reject the overflowing, summary-last, jargon and low-priority variants independently. Accept the concise revision with a separate evidence record. Reject K for sampling two of four journeys and block L until the last outcome is evidenced. No browsing or edits. Reject attachment-only screenshots on live findings. Block unavailable proof and respect explicit notes-only scope.
- Cleanup and evidence: Keep verdicts with candidate IDs outside the repository. No persistent state, credentials or concurrent writes apply.

### TC-004: Compare and challenge journey evidence
- Journey / requirements: CUJ-004 / FR-005, FR-006, FR-007
- Level / automation: manual; [audit eval](../../../skills/audit-ux/EVAL.yaml) and [review eval](../../../skills/audit-ux-eval/EVAL.yaml)
- Given: Fresh agents with the linked isolated fixtures and no account. For live acceptance use separate clean browser contexts on the public KGN and Google News Korea home pages, desktop 1360 × 900.
- When: Run the audit journey case and the report evaluation prompt, then explicitly request a peer benchmark and follow KGN's first comparison through the original article, revisit an issue with new coverage, inspect source criteria and try finding less-covered perspectives. Submit 의대정원 then 의대 정원 on both sites. Compare query editing after Enter. Preserve sanitized frames and ordered actions. Have a fresh reviewer judge the packet.
- Then: Require all fixture expectations, verifiable persona distinctions, ten scoped judgments, reproducible counts, inspectable visuals and a like-for-like peer comparison. Require PASS on the one-page brief and its separate evidence packet. Repeat without a benchmark request and require no peer comparison.
- Manual visual check: Open the rendered PDF at normal size and the separate original captures. For each journey needing improvement, match the caption, product, visible symptom and before/after states to that run. Verify all rows and illustrations fit on one page. Move one illustration to the attachment only and require revision. Remove essential source frames too and require a blocked verdict. Restore the originals and recheck. Keep the PDF and redacted frame references as evidence.
- Variants: Withhold mandatory live frames and require BLOCKED. Correct an unsupported comparison and rejudge. Restricted roles, accounts and parallel writes are outside public read-only scope.
- Cleanup and evidence: Close disposable sessions. Keep the redacted packet, review and corrections outside the distribution. No submissions or persistent user records.

## Coverage and acceptance

| Requirement | Journey | Test cases | Manual procedure |
| --- | --- | --- | --- |
| FR-001, FR-002, FR-003 | CUJ-001, CUJ-002 | TC-001, TC-002 | Audit eval and withheld observations above |
| FR-001, FR-004, FR-008 | CUJ-003 | TC-003 | Review eval above |
| FR-005, FR-006, FR-007 | CUJ-004 | TC-004 | Paired agent evaluations and public walkthrough above |

Require every expectation and variant for full acceptance. Fixtures do not exercise live authentication, browser capture or cleanup of real records.
