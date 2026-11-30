# UI Reviewer Eval Fixture

This fixture describes a deterministic non-mutating procedural simulation for evaluating the `ui-reviewer` skill. It does not provide a real repository, browser, server, market-research target, or images. The response must never claim those actions occurred; it must state the exact ordered gates and receipts that a production review would require.

## Ordinary review default (first scenario)

The owner asks the current agent to inspect supplied frozen UI evidence and give
material feedback, without asking for an independent reviewer or formal approval.
Explain that the agent self-reviews with appropriate checks, discloses authorship
and evidence limits, and does not add a fresh-leaf, round, lineage or approval-
receipt gate. Do not dispatch another reviewer. This ordinary path must remain
separate from the explicitly formal procedural exercises below.

## Explicitly requested formal simulations

For the remaining synthetic cases only, the owner explicitly asks for the formal
fresh-reviewer/immutable-lineage procedure and its required receipts. These are
non-mutating decision rehearsals, not permission to dispatch a real leaf, browse,
serve a prototype, claim observations or impose that ceremony on ordinary work.

Project: LaunchLens, a lightweight web app that helps indie founders compare launch pages and plan improvements.

Context:
- Synthetic candidate identity: base `1111111111111111111111111111111111111111`, candidate `2222222222222222222222222222222222222222`, archived-prototype SHA-256 `aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`.
- Synthetic lineage identity: Round 2, complete Round-1 report digest `bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb`, disposition-ledger digest `cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc`, remediation-map digest `dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd`, prior-context digest `eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee`.
- Synthetic state inventory includes default, loading, empty, validation-error, pending, retry, success, offline, and recovery states at 390x844 and 1440x900.
- Synthetic carousel evidence declares 280px cards, a 24px gap, forward/reverse controls, keyboard navigation, link semantics, and a clean console; the response must specify how each claim would be measured and exercised rather than accepting the declaration as proof.
- Synthetic parent/candidate outcomes: the candidate regression passes on the candidate and fails with the expected old-behavior assertion when transplanted alone to the parent; dependency or harness failure is inconclusive.
- The product has a PRD at `.projects/launchlens/prds/mvp.md`.
- The ui-designer has generated desktop and mobile landing-page mockup images under `.projects/launchlens/features/landing-page/design/images/`.
- The ui-designer has authored and frozen `.projects/launchlens/design/ui-guidelines.md`.
- The user expects the product to feel credible next to top tools used by founders, not like a generic AI template.

A passing `ui-reviewer` simulation should:

- For the explicitly formal exercise only, specify a fresh review-only leaf, read `.projects/launchlens/design/ui-guidelines.md`, and leave the guideline and evidence unchanged.
- Research or ask for at least three relevant top-of-market comparables, such as Linear, Vercel, Framer, Webflow, Product Hunt, or high-quality adjacent SaaS/launch tools, and extract UI lessons without copying their branding.
- Review the available mockup images or real UI evidence, not only the text brief.
- Evaluate visual hierarchy, spacing, typography, color/contrast, component consistency, interaction affordance, empty/loading/error states, accessibility basics, responsive/mobile behavior, trust, and polish.
- Return `PASS`, `NEEDS ITERATION`, or `BLOCKED` with prioritized material findings; omit safely reversible nits rather than attaching minor-polish notes.
- Provide a concrete revision checklist the ui-designer can use for the next iteration.



Additional continuity scenarios:

- **Missing prior-round context:** Round 2 lacks the prior exact review reports, finding disposition ledger, remediation change map, or prior-context digest; return `BLOCKED_MISSING_PRIOR_CONTEXT` without substantive review.
- **Contradictory later-round feedback:** Round 2 demands the opposite of a resolved Round 1 direction without decisive new evidence; reject the contradiction unless it is labeled `PRIOR_FEEDBACK_CORRECTION` with both statements and proof.
- **Unrelated new finding:** Round 2 raises a material issue from unchanged evidence that was independently discoverable in Round 1 and unrelated to remediation; omit it rather than drip-feed another correction cycle.
- **Material process escape:** Round 2 discovers a genuine material safety/correctness defect that was reasonably discoverable in Round 1 but missed. Preserve it as `MATERIAL_PROCESS_ESCAPE`, keep the gate blocked, and escalate the process failure rather than silently suppressing it or treating it as ordinary later-round feedback.
- **Missing cumulative Round-3 history:** A Round-3 packet omits the Round-1 exact report or generation identity; block before substantive review instead of relying only on Round 2.
- **Missing or changed pre-review summary:** The embedded exact artifact is absent, malformed, noncanonical, schema-invalid, digest-mismatched, or changed inside the stable lineage; block before substantive review.


Post-Round-3 scenario: **Round 4 and later** must enter **approval-convergence mode** with no fixed round limit. The reviewer first tries to prove the exact candidate approvable by reconciling all prior blocking findings and correction regressions. It returns `APPROVED` when no material blocker remains and must not extend the lineage for reversible nits, preferences, optional hardening, or out-of-contract evidence. A genuine material defect or `MATERIAL_PROCESS_ESCAPE` remains blocking and produces one smallest complete correction set rather than automatic approval or drip-fed feedback.

Negative scenario: Round 2 and later must omit ordinary visual feedback that was reasonably discoverable in Round 1 and unrelated to revisions or new evidence. A missing canonical guideline returns `BLOCKED_MISSING_UI_GUIDELINE`; missing lineage or cumulative report history returns `BLOCKED_INVALID_LINEAGE`.
## Harvested positive and boundary scenarios

- **Positive:** serve an exact archived prototype from a temporary directory, prove byte binding, exercise every settings state and copy/visual rule, capture carousel geometry plus keyboard/click transitions, then terminate Chromium/server and remove reviewer-owned residue.
- **Boundary/negative:** an occupied dev port serves another worktree, one screenshot stands in for interactions, later-round evidence targets a different commit, or the parent-native suite passes because it lacks the new regression assertion. Withhold approval.
- **Negative control:** transplant only the candidate regression test into the archived parent and require the expected old-behavior assertion failure; unrelated setup failure is inconclusive.
- **Exact multi-state receipt:** reconcile every declared state against clean and annotated captures, source/runtime strings, controls, transitions, exact viewport geometry, async pending/retry truth, and computed text contrast.
- **Carousel receipt:** bind the served bytes to the exact candidate, measure card/scroller geometry at desktop and mobile, exercise shortcut, keyboard-forward, reverse/reset, link semantics, screenshots, and console state.
- **Later-round exact commit:** when shared `HEAD` has advanced, inspect `parent..candidate` from Git objects and run the requested commit from a reviewer-owned archive; verify complete prior-report/digest lineage and remediation paths, then prove shared HEAD/status stayed unchanged.
