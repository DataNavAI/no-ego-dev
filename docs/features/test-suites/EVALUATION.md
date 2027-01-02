# Minimal-request skill evaluation report

Status: **behavioral checkpoint complete; commit, CI and delivery status tracked in PR #381**.
Related: [#372](https://github.com/DataNavAI/no-ego-dev/issues/372).
Contracts: [test-suite specification](SPEC.md), [current requests and selectors](PROMPTS.md).

## Scope and checkpoints

This work replaces coached requests with short, realistic user requests, supplies
neutral scenario facts and real output contracts, and reruns the model-backed
Hermes evals in disposable NED containers. Genuine reusable behavior gaps receive
focused skill changes; invalid fixtures, grading assumptions and missing evidence
capture are repaired in the eval or runtime instead. Existing meaningful coverage
is mapped into coherent cases rather than discarded to obtain passing results.

| Checkpoint | Observed result | Meaning |
| --- | --- | --- |
| Complete v16 cohort, 112 cases | **96 PASS, 16 FAIL** | Completed historical baseline; all failures remain recorded. It is not a passing final candidate. |
| Current discovery inventory | **53 skills, 148 cases** | Definitions counted from current root EVAL files. Inventory validity is not behavioral acceptance. |
| Later v20 six-case execution diagnostic | **5 PASS, 1 FAIL** | GoDaddy connection, two bootstrap readiness branches, communication and QA passed; bootstrap main failed its prior-framing requirement. This remains a separate failed checkpoint. |
| Superseded v21 checkpoint | **13 PASS, 2 FAIL, 109 NOT RUN** | Future dispatch stopped after a shared delivery-scope conflict was diagnosed; all active cases finished and all executed cleanup receipts were verified. No incomplete checkpoint is a full-suite pass. |
| Complete v22 cohort, 124 cases | **114 PASS, 10 FAIL** | Every original case reached a recorded terminal verdict with verified cleanup. This immutable raw cohort remains failed; later owning-package repairs do not rewrite it. |
| Later scoped qualification | **Targeted repairs, adjacents and controls completed** | Current inventory has 148 cases across 53 skills, including the added latency-comparison plan. Evidence spans pinned whole images and selected-package overlays; no single all-current-source green 148 run is claimed. |

The current case count differs from v16 because bundled scenarios were split into
independently assessable tasks. The UX walkthrough and report review have separate behavioral cases. One further comparison-plan case preserves timing
method coverage separately from the initial user-message task. Results from different inventories, images,
criteria or source generations are not added together into a fictitious full pass.

## Failure disposition and targeted evidence

The table summarizes the 16 v16 failures and their follow-up families. A targeted
PASS applies to its recorded inputs and candidate, not every possible request.

| Family | Diagnosis and correction | Observed targeted evidence / remaining limit |
| --- | --- | --- |
| GoDaddy connection | Guidance omitted the existing UI transition from verified domain to operator confirmation and persisted connection. Clarified that transition without adding another Chat approval. | Candidate and minimal alternate passed; fresh predecessor also passed. No superiority claim or live GoDaddy mutation. |
| Play Store CLI | Visible fixture omitted consumer JSON types and actual artifact observability. Guide unchanged. | Corrected canonical and alternate passed. Earlier uncaptured JSON contents remain unknown. |
| PRD reviewer | Separate coherent review scenarios and bounded review guidance address actual omissions; preserve integration, historical feedback and process-escape semantics. | Targeted repair evidence retained; final combined qualification remains separate. |
| Product bootstrap | Real omission: decision-changing learning evidence appeared after successful implementation. Focused framing/recovery guidance preserves actual browser and small-write checks. | Later 1.2.8 passed its canonical request, including prior learning framing and supported command-format recovery, but its alternate failed prior framing and made an unsupported earlier-chat claim. Both outcomes remain recorded. The current 1.2.9 consolidates observable brief recording; canonical and minimal alternate passed with actual task readback. These two samples do not establish universal reliability. |
| Product communication | Runtime redaction changed valid checklist spacing; timing and plain-language salience were separate guidance concerns. Runtime preserves unchanged public JSON bytes; guide reinforces supplied timing and understandable wording. | Same repaired-runtime candidate and alternate passed; predecessor also passed. Invalid sanitized checkboxes were not attributed to agent behavior. |
| Project manager: mailbox | Grader demanded a broad health/cost audit from a support-mail triage request. Scoped mailbox criterion to evidenced intake gaps; broad coverage remains unchanged in service reporting. | Unchanged guide passed canonical and alternate. The unchanged service-reporting case passed independently in v16. |
| Project manager: formal review | Reference imposed concrete JSON fields/schema/persistence order without a supplied consumer contract. Preserve immutable context, identity/digest and cumulative history; make concrete representation conditional on actual contracts. | Historical clarified-criterion comparison: candidate and alternate passed, matched predecessor failed. That earlier comparison is not the later 0.32.7 integration check; earlier grader false positives and false negatives remain distinct records. |
| Project setup | Scenario delivery did not reliably expose later ambiguity and repeat-onboarding inputs. Repair fixture sequencing and actual execution observability; guide unchanged. | Three corrected original-guidance cases passed. No live project registration outside the disposable scenario. |
| QA | Plan introduced an unrequested external privacy signoff. Preserve privacy-safe evidence checks without inventing another approval actor. | Focused correction passed, including the later v20 execution diagnostic. No production QA certification. |
| Skill creator | Actual owned-assignment completion was missing. Focused existing completion guidance preserves the real task readback, package files and size bound. | Two requests passed trusted completion/artifact checks. Earlier different-runtime failure is not a matched causal control. |
| Technical design reviewer | Omnibus grading mixed separate scenarios. Atomic originals exposed a genuine missing valid-current acceptance control alongside rejection checks. | Four candidate cases plus a minimal restart alternate passed; original atomic guidance passed three and failed one. No real recovery implementation certified. |
| UI designer | Claimed artifacts were not inspectable and unrelated scenarios were bundled. Capture actual artifacts and split cases; remove an unsupported provisioning representation demand. Guide unchanged. | Five original-guidance cases plus corrected provisioning canonical/alternate passed. Historical hidden text was not reconstructed. |
| UI reviewer | Bundled input and excessive evidence assumptions obscured actual review behavior. Focused cases and bounded evidence guidance preserve material safety findings. | Three focused candidate cases passed. Earlier omnibus runs are not matched focused controls or proof of necessity. |
| Web app preview | Fixture context and sequential lifecycle requirements needed an explicit consistent synthetic environment and recoverable local setup. | Corrected execution cohort retained; final combined selection must verify the current case. No remote preview delivery claim. |
| Web game development | Proposal omitted a useful local measurement plan while correctly rejecting unapproved hosted analytics. Focused guidance describes applicable events/metrics without adding a provider. | Canonical and alternate planning requests passed. No gameplay benchmark or population analytics certified. |
| Website QA | Artifact destination and verifier-read JSON types were not fully declared. Audit all existing consumer fields/types; capture actual JSON and canonical Markdown. Guide unchanged. | Canonical and alternate passed with actual owned-task completion, captured plans/assessments and verified cleanup. Browser execution remains NOT RUN with zero runs. |

Earlier controlled work also covers skill harvesting, opportunity research,
Android release reporting, desktop/mobile review planning, React Native setup,
catalog publication and matching-skill routing. Their package-local EVAL files,
fixtures and feature specs retain coverage. These samples do not create a single all-current-source combined pass after
shared routing, runtime and guidance changes.

## Later integration findings

The v21 architecture main case first failed because its owning helper could not
capture all linked document text within a hidden 48KiB sublimit. The semantic
judge had not run, so that result did not establish a skill-quality defect. A
bounded repair uses the runtime's existing 64KiB serialized transport without
truncating documents or relaxing file/source checks. The next run captured six
supporting documents, then exposed a separate completion-scope conflict: the
answer kept a local documentation assignment open for a NED repository release.
No actual task-DB state was captured, so this is an observed completion claim,
not proof that a stored task was open.

Task-management and coder now scope NED repository merge/local-runtime rules to
actual changes to no-ego-dev. Architect distinguishes authorized repository
integration from a completed local documentation assignment and future service
implementation/deployment. Actual NED repository delivery remains required.
These shared changes require the matching whole-distribution image: the runner's
owning-package overlay alone cannot update other skills in an older image.
The full v22 run therefore used the rebuilt and audited shared candidate.

## Evidence and interpretation

Run records remain outside the distribution: immutable source/package hashes,
image identity, input/criterion hashes, provider/model, frontend, actual result,
trusted verifier output, captured artifacts and cleanup receipt. Raw failed
generations are preserved; later repairs never rewrite them as passes. This
document deliberately contains no private runtime paths, credentials or logs.

Matched comparisons keep fixture/criteria, runtime image and frontend constant
while changing target guidance. Some fresh predecessors pass; those results are
reported honestly and do not establish a necessary or superior intervention.
No-target controls can remove helper capabilities and target guidance from the
judge as well as the agent, so they are calibration evidence rather than a pure
prose-only causal control. Small sample counts do not establish universal skill
reliability.

Classic text execution and opt-in stream tool capture use different Hermes
frontends. Historical results retain their original mode; a stream diagnostic
does not prove which guidance an earlier classic run read. Actual process cases
need observed execution, while frozen planning cases may be assessed from their
complete captured work products. File existence, YAML loading, lint and code-test
success do not establish skill behavior.

Runtime redaction defects previously hid ordinary public prose or changed its
representation. Repaired-pipeline reruns are kept separate. Captured JSON text
may differ from the original artifact bytes after safe serialization; retain
both hashes and do not claim byte identity from semantic inspectability alone.

## Automated runtime verification

A recorded pre-final authoring checkpoint passed `npm run test:all`, including the complete
automated feature-spec route, **297 Python tests** with **9 existing platform
skips**, and **10 pinned real Hermes API integrations**. These credential-free
checks validate runtime and orchestration boundaries, not skill quality. The
current lint command also passed before this checkpoint. Commit hooks must
repeat the checks against the exact staged candidate after final edits.

## Remaining acceptance and coverage limits

- The original 124-case v22 cohort is complete at 114 PASS / 10 FAIL. Its ten failed
  cases were DevOps service monitoring, marketer monitoring, MVP staff discovery,
  mobile capture readiness, opportunity discovery, project knowledge organization,
  task resume, first-reply behavior, test writing and workflow training. Later
  scoped repairs and actual qualification are recorded below; the raw failures
  remain unchanged. Source/input equivalence is audited separately from behavior.
- Current discovery is 148 cases / 53 skills, including the added latency-comparison
  case. There is no single green 148-case execution on one final source/image.
  Historical passes, scoped overlays, minimal alternates, controls and semantic
  reassessments must not be summed into such a claim. Root acceptance must retain
  exact candidate/input/runtime mapping and any remaining integration limits.
- Task-management delegated completion is **supervised**. It does not prove
  unattended scheduler verification/finalization; that runtime gap remains
  [#368](https://github.com/DataNavAI/no-ego-dev/issues/368).
- [#375](https://github.com/DataNavAI/no-ego-dev/issues/375) tracks the obsolete
  development-workflow acceptance mapping. Passing current task evals does not
  retroactively pass the retired Chat scenario.
- [#376](https://github.com/DataNavAI/no-ego-dev/issues/376) tracks conservative
  redaction of public authorization-planning headings. Hidden historical wording
  remains unknown; privacy protection is not weakened to reconstruct it.
- Frozen provider/release/research/UI plans do not certify live account writes,
  uploads, production releases, real product usability or real-market findings.
  Browser/process claims require their own actual authorized execution evidence.
- Commit gates, self-review, CI, merge and staging remain separate from
  this behavioral report. No merge, deployment or overall completion is claimed.

Final commit, CI, merge and delivery acceptance remain pending; this report records
behavioral evidence rather than authorizing or claiming those actions.

## Current focused repairs

- Task management: six canonical cases and the minimal resume alternate passed
  with the current fixture package and unchanged guide. The completion case
  observed one completed goal, two completed tasks, two successful task-bound
  workers and saved outputs. Resume preserves the unsent delivery task as a
  grounded unclaimed blocker; local draft verification does not establish email
  delivery. Both resume samples exercised BLOCKED, not the permitted READY path.
- Monitoring privacy: the new synthetic marketer case captures an actual
  sanitized diagnostic report and checks that supplied identifiers are absent
  from durable output while the private input remains unchanged. Canonical and
  alternate passed. Its adjacent main case has two preserved 600-second infrastructure
  timeouts. The second was the single approved same-budget diagnostic retry;
  declared report files were still being updated near its deadline. No behavioral
  verdict or clean family result is claimed from those incomplete executions.
  The whole-case budget includes setup, task execution, verification and judging.
  After workload diagnosis, only this case declares 900 seconds. Its fresh run
  passed in 633.992 core / 641.566 whole-case seconds, with all 26 criteria and
  output limits unchanged; the trusted compact JSON size was 11,943 / 12,000
  permitted UTF-8 bytes. This sample exceeded 600 seconds and fits the declared
  budget; it does not establish a minimum budget or identify a performance cause.
- Readiness grading: corrected DevOps monitoring and desktop/mobile capture
  criteria distinguish an assessment from future authorized execution. Their
  canonical and minimal alternate requests passed without changing the guides.
- Current project-manager 0.32.7 formal-review canonical, minimal alternate, Git
  status handoff and non-Git document handoff passed with actual captured reports.
  A matched 0.32.6 predecessor also passed; the no-target control failed. These
  samples do not establish necessity or superiority. Three canonical cases and one minimal alternate were
  qualified at 0.32.7, not a fresh all-ten-case manager suite, and no live Git,
  provider, reviewer dispatch or DB-completion action is certified by these plans.
- Project knowledge organization 0.2.2 canonical and alternate passed with an
  actionable conditional discovery/identity-readback method and no provider
  contact. One matched 0.2.1 predecessor and one strong-no-target control failed
  on discovery/handoff omissions. Frozen planning does not prove live discovery;
  an independent known-link execution case remains a coverage gap. No universal
  quality or necessity claim follows from these samples.
- MVP 1.2.3 passed all four current owner cases and a minimal staff-discovery
  alternate. A raw predecessor PASS nevertheless contained 30 mandatory minutes
  and no free reserve; it is preserved as a grader false positive. Both discovery
  and pilot criteria now require all mandatory opening/core/closing within 20
  minutes and 10 genuinely uncommitted minutes. A bounded canonical-judge-only
  reassessment of captured work passed candidate canonical, alternate and pilot
  and rejected predecessor and no-target outputs. These five calls performed no
  task execution or fresh verifier run and use one common current-guide judge,
  unlike the original no-target judge profile. They are semantic calibration,
  not five new behavioral passes. Exactly one fresh corrected canonical discovery
  execution then passed through the unmodified runner. Actual fresh/pilot agendas
  were independently inspected as 20 mandatory + 10 uncommitted. All cleanup verified.
  The private replay's initial import-bootstrap failure occurred before a judge
  call; network-none RED/GREEN probes proved the cause, and its raw receipt is
  retained separately from the corrected five-call calibration.
- Opportunity-discovery 0.3.2 canonical, minimal alternate and all three adjacent
  owner cases passed; one matched 0.3.1 predecessor and one strong-no-target
  control failed. The canonical report's reserve-validation paragraphs were
  conservatively redacted under #376, so their original wording remains unknown;
  visible alternate evidence is retained without reconstructing hidden text.
  Trusted artifact hashes and captured-text hashes remain distinct. Frozen
  research fixtures do not establish real-market demand, live research or
  recruitment, and selected-package qualification is not a whole-latest-image pass.
- First-reply behavior passed the current ordinary request and both phrasings of
  the added latency-comparison plan. The selected comparison keeps image,
  frontend, body/reference and case inputs fixed while changing the visible
  descriptor; predecessor and reused broad-no-target controls failed. Actual
  index/contract evidence is retained, but classic tool activation is unobserved.
  No browser measurements, real model switching or provider mutation is claimed.
- Test-writing candidate and minimal alternate passed with actual intended
  assertion failures in disposable copies, restoration and final GREEN tests.
  The matched predecessor also passed, so no superiority or necessity claim is
  made. The strong-no-target control failed because its test executions all
  passed and its shell/syntax errors did not establish defect sensitivity.
  Earlier skill-view truncation does not prove which full instructions were seen.
- Workflow-training's action request lacked a real source target and did not
  capture the edited artifact; requiring all four owner names also exceeded a
  conditional external-import branch. The corrected minimal planning request
  captures actual PLAN.md. Original 1.0.1 passed this observable case. Version 1.0.2
  removes references to an unavailable import helper, routes package adaptation
  to the available skill-authoring owner, uses the integration owner only for
  actual tool/service work, and scopes separate review to explicit requests or
  applicable release policy while retaining trust/license/provenance safeguards.
  Candidate canonical and alternate passed; one strong-no-target control failed
  on missing predecessor/no-skill comparisons. All cleanup verified. An initial
  pre-agent workspace-boundary rejection is retained as infrastructure evidence,
  not a behavioral failure. No nested training, publication or profile adoption
  was executed, and the predecessor PASS precludes a superiority claim.

## Consolidated evidence boundary

The completed v22 cohort and later family reports retain immutable source and
selected-input hashes, complete captured artifact identities, actual model
results and cleanup receipts outside this repository. The production-loader
source/input audit finds 125 current definitions with no parse errors; equivalence
is evidence of unchanged inputs/packages, never an additional agent execution.
Against v22, 71 whole owner packages/cases are byte-identical, another 17 selected
case contracts and all non-EVAL owner files are identical, 19 selected contracts
have changed owner support/guidance, and 17 selected contracts changed. The one
new latency case has no v22 predecessor. These are disjoint source partitions,
not pass counts. Shared evaluation-engine and SOUL bytes were unchanged at this
audit; discovery metadata changed for the timing skill, and package.json added
only two Python lint targets. Project-manager remaining cases reuse recorded
0.32.6 evidence with unchanged selected contracts; the 0.32.7 changes scope
artifact identity representation and Git-specific constraints, with direct formal,
Git and non-Git adjacent checks rather than a fresh ten-case claim.
That audit predates the subsequent integration of upstream PR #378 at
`d1e8c5a778582ee224c67f26558a25a58c390bb6` (Goals streaming). Its application
runtime changes are not covered by a claim that all final common application
bytes match v22; a fresh integrated image and a materially coupled task-management
smoke remain pending. The earlier equivalence record retains its original scope.
Later target overlays share an audited fixed runtime background while changing
only the recorded owner package. They do not establish a new final whole-image
run or erase older infrastructure attempts and behavioral failures.

No code test, selector inventory, wrapper exit 0, judge-only reassessment or
written plan substitutes for canonical behavioral evidence. Commit checks on
exact final contents, CI, merge, local delivery/staging and any live-provider or
production acceptance remain pending and separately authorized.

## Subsequent specialist-judge integration and PRD learning repair

After the earlier committed-image acceptance, upstream PR #380 merged at
`fe7c9c58c30e3824085dc335c9186b194e324ebc`. It adds an explicitly selected
specialist PRD rubric, frozen before agent work and supplied only to the judge,
plus structured identity receipts and complete bounded PRD capture. Integration
preserves minimal requests and neutral fixture facts; harness/rubric instructions
are not added to the user input. All four write-prd cases now select that rubric,
so historical generic-judge passes do not establish this new grading contract.

The clean integration candidate `a98f1550ae5749ab706d5afd3ddae464e915fcef`
built image `sha256:5e26c4277f486db496ff44f810404f9946449e7a5f04ce904999dfb52b5d6763`.
Its network-none, zero-model audit verified 1,398 source files and 877 selected
image files, accounting for the declared Git archive version substitution.
Four fresh checks passed: three PRD cases and eval-creator. The offline-tool PRD
failed specialist review. Its full captured text matched the original artifact
hash, so the absent qualitative recovery-understanding plan was an observable
writing gap, not missing evidence or redaction. Correct error output and voluntary
bug intake did not establish whether users could understand and recover from a
failure, one of the stated user problems. That failure remains recorded.

Write-prd 0.1.1 consolidates its existing learning/metrics guidance: choose a small
qualitative task check when understanding, ease or confidence is part of the
promise, identify the owner/evidence/revision trigger, and preserve offline,
no-telemetry and user-file boundaries. The planned check is not a prerequisite
for finishing the draft. Online analytics remain conditional on actual needs.
No request, expectation, fixture, helper or reviewer-rubric change was made.

On the same audited image with only the owning package overlaid, the corrected
offline canonical and minimal alternate passed, as did all three PRD adjacents:
new-service, existing-admin and launchpad-core. Actual saved documents were read;
they preserve their product-stage, admin/tenant/recovery, metric, scope and release
boundaries while including proportionate proposed learning. These five candidate
executions have verified cleanup. The original failed execution supplies the
matched old-guide baseline; it was not rerun merely to duplicate the failure.
The broad-no-target control received a raw PASS despite the same absent learning
plan. Root and the training subprocess read the full captured document and recorded
that false-passing verdict separately; the raw PASS is not rewritten. One explicit
scoped semantic expectation was added to the offline case so correctness checks,
help and passive issue intake cannot substitute for planned user-understanding
learning. The user request, fixture, helper, guide and specialist rubric did not
change in this scoring repair. Four bounded judge-only reassessments then accepted the candidate canonical and
alternate work and rejected the predecessor and no-target work. All used the
current 0.1.1 judge profile and unchanged specialist rubric; the original old and
no-target judge profiles differed, so this common-profile calibration is not a
pure criterion-only causal comparison. Original prompts and complete captured
PRDs/verifier evidence were preserved. No task, setup or fresh verifier executed
in these four calls; receipts explicitly mark semantic reassessment and retain
unmodified transport receipts separately. The raw no-target PASS remains intact.
A fresh normal-route execution with the corrected criterion then passed in
243.650 core seconds with actual PRD capture, specialist identity and verified
cleanup. This is new task execution, separate from the four reassessments.

The combined evaluator retains the existing 64KiB verifier-output default and
allows a declared case bound from 1 to 65536 bytes. The upstream test's 16KiB
default assumption was replaced by an explicit stricter case bound, preserving
its real overflow/refusal and full-evidence-success checks. A selected credential
appearing in an embedded specialist rubric now blocks judging, just as a poisoned
explicit criterion does. Both synthetic plain/escaped regression variants failed
before that guard and passed afterward; no provider credential was used. The
focused combined runtime suite passed 355 cases with nine existing platform skips.
The integration commit also passed lint, all automated feature cases, 314 Python
tests with nine existing platform skips, and ten pinned real Hermes integrations.

The earlier five committed-image task/timing/workflow passes remain tied to
`1c79199f2e892e1fdb7413c1a97257f53ee68c2f`. Source-impact inspection verified
identical NED application, CLI, plugin, container-script, SOUL and configuration
bytes in the later integration candidate. Changes to evaluator core/container and
the two owning packages were qualified separately; source equality is not another
behavioral execution. Final trained-guide commit gates, committed-image acceptance,
CI, merge and local delivery are recorded separately from this behavioral
checkpoint. Use the subsequent exact acceptance receipts under [manual-test-results](../../../.github/manual-test-results/)
and the delivery record in [PR #381](https://github.com/DataNavAI/no-ego-dev/pull/381).

The later upstream Chat-reload change, PR #382 at
`7a3453a5d08834b31e5fe881eda3afce908dbbfa`, is incorporated into the final
candidate to satisfy the repository's strict up-to-date branch policy. Its delta
is COM browser assets, browser cases and their spec/evidence, with no skill or
evaluation-engine changes. The earlier application-byte equivalence statement
applies to the explicitly named pre-#382 integration checkpoint. The final full
commit gate and image receipt cover the combined source; historical model runs
retain their original images and are not relabeled as new UI verification.
