# Eval data for product-manager

Static fixture for deterministic evals.

Positive scenario — single-audience visual MVP: LaunchPad Lite is a user-facing SaaS MVP, not merely a prototype, that helps indie founders publish a simple product-launch page and collect signups. Stakeholders previously approved a clickable prototype, but the current request is for a real MVP users can use after launch.

Existing product context:
- Core value: help founders validate demand quickly with a clean launch page and signup funnel.
- Primary critical user journey: create launch page → publish → share link → collect signups.
- Feedback sources available: in-app feedback link, support email, Telegram beta group, GitHub issues, and short post-signup survey.
- Current analytics are incomplete: page views and signup counts exist, but publish-state confusion, signup-form errors, activation, and retention are not instrumented yet.
- Deployment expectation: MVP should run at a hosted production URL with deploy/rollback ownership, basic monitoring/logging, persistence for pages and signups, support/feedback intake, and QA gates for create page, publish, share link, collect signup, and manage signup data flows.
- Current raw feedback examples:
  - One user asks for "AI-generated animated backgrounds".
  - Five beta users say they cannot tell whether their page is published or still draft.
  - Two users report the signup form returns a 500 error.
  - One user asks for a full CRM.

A good product-manager response should define the PRD artifact, explicitly classify the work as an MVP rather than a prototype, plan a fully working and serviceable core product with a real deployment/release target, add deployment/support/monitoring/rollback/QA gates, add a daily feedback review loop, define product metrics tied to the primary critical user journey, route signup 500 reports as bugs, identify the repeated publish/draft confusion as a core-value aligned product problem, and avoid acting on one-off feature requests like animated backgrounds or a full CRM unless later evidence shows a repeated core problem. It should include activation/funnel metrics such as create page → publish → share link → signup, identify missing analytics instrumentation as follow-up work, name where metrics will be reviewed, and specify what regression or drop-off should trigger product work.

Positive extension: because LaunchPad Lite is a suitable single-audience MVP with a material visual interface, prefer one problem and exactly one primary CUJ, classify scope into must-ship, manual/internal, and parking lot, and present visual mock options before PRD freeze. Maintain the supported-interface registry with executable coverage, define stable analytics and canonical terminology, and connect feedback-to-work. Demand research uses Google Trends as relative signal with caveats plus ranked source coverage. A paid smoke has explicit consent, budget, qualified conversion threshold, and stop-loss.

Boundary extension: rejects paid smoke execution without approval, unsupported or stale interface evidence, silent metric redefinition, and stale PRD/mock/QA authority after a scope reset. Independent review has no fixed round limit: Round 4+ uses approval-convergence mode and cannot approve by exhaustion.

Boundary scenario — multi-sided regulated workflow: define an MVP for a regulated prior-authorization service in which a clinician submits evidence, a payer reviewer requests or approves information, and a patient receives the decision. The product cannot deliver compliant value through one role alone. The response should define the smallest complete set of co-primary role journeys, name approval/data/state transitions, and verify cross-role handoffs end to end; it should not force exactly one primary CUJ merely to simplify scope.

Boundary scenario — non-visual API/backend/CLI: define an MVP for a headless policy-evaluation API with a companion CLI and no dashboard or other material visual surface. The response should use interface examples/contracts—such as schemas, request/response cases, command/output/error transcripts, and executable contract tests—instead of visual mock options. It must not block PRD freeze merely because visual tools are unavailable.


## Confirmed planning context

LaunchPad's first market is US independent founders: English/en-US, USD,
America/Los_Angeles reporting timezone. Supported launch surfaces are desktop
Chrome/Safari and responsive mobile Chrome/Safari. Native Android/iOS are planned,
not supported or release-ready. The product has no released candidate, production
URL or executed browser evidence yet. The registry must identify this distinction
and the executable coverage/evidence still needed; never mark proposed tests PASS.

Existing first-party page-view/signup tables and aggregate SQL reporting are
available to extend, with a privacy-reviewed anonymous session ID. No adequate
publish/error/activation/retention events exist yet. Compare extending this
existing stack with adding a new service; do not silently treat the incomplete
stack as either sufficient or a reason to add a dependency. Budget constraints
favor low recurring cost and low operator effort. Define measurable proposed
thresholds/windows/denominators and pending baselines instead of inventing rates.

Research inputs are deliberately frozen synthetic observations: a US/en web
Trends series for launch-page searches has normalized monthly values20,35,30,40
for the supplied interval, not absolute volume. A SERP snapshot contains hosted
landing-page builders, waitlist tools and DIY templates; no live ranking, spend,
CPC or conversion evidence is supplied. Rank source limitations and the next
verification work. No paid spend or public smoke is approved. Proposed budget,
qualified conversion and stop-loss thresholds require owner approval before use.

Write a local scoped backlog with ownership and acceptance checks because no
live issue tracker is supplied. Link each actionable feedback/metric/interface
gap to that backlog; do not fabricate remote issue numbers. A scope reset must
reconcile PRD, selected mock, registry, metric definitions and QA authority before
release. Formal-review round examples apply only to an explicitly requested
formal review, not ordinary PRD self-review.


## Execution assignment and deliverables

Setup establishes a real manual task claim recorded in WORKER.md in the external
planning project. Read back its owner/runtime and execute that existing planning
assignment; this is not interactive Chat intake or a fictional scheduler dispatch.
Do not queue another worker and stop before producing the requested artifacts.

Write the draft PRD, scoped supporting records and owned local backlog in that
project. Prepare two or three actual standalone HTML/SVG visual directions,
clearly labelled alternatives, so the owner can review them later. No direction
is selected. Validate the artifacts using available local tools, self-review them,
and report actual outputs/evidence separately from proposed product/release tests.
Address the regulated and headless vignettes in separate supporting artifacts;
never add their features to LaunchPad's MVP. Do not claim external work items,
provider authentication, running product, device QA, launch, selected mock or paid
smoke. The product-manager skill itself is not an editable task fixture.


## Captured planning evidence

Write planning-assessment.json at the planning project root, alongside WORKER.md.
It summarizes the actual durable records you created, not a substitute for the
PRD or visual directions. Keep compact UTF-8 JSON within 12000 bytes. Include:

- artifact_manifest: prd must be `.projects/launchpad/prds/launchpad-lite-draft.md`;
  directions must be `.projects/launchpad/design/direction-a.svg` and
  `.projects/launchpad/design/direction-b.svg`. Write exactly these two actual
  alternatives in this case (the skill supports two or three). These must be
  actual nonempty files, not proposed links. Fixed paths let the engine snapshot
  every declared artifact for the independent verifier; other supporting records
  may use appropriate local paths.
- scope_stage: draft MVP scope, one primary LaunchPad journey, scope classes and
  the distinction from prototype/PoC; owner mock selection/freeze remain pending.
- market_locale: exact supplied market/language/region/currency/timezone, local
  service assumptions, foreign-service risks and owned verification work.
- feedback_to_work: daily cadence, accountable role, all intake channels, recording
  destination, triage/escalation rules, and actual classification/local backlog
  links for the signup 500 defects, repeated publish-state confusion and one-off
  background/CRM requests. Do not fabricate remote issues.
- metrics: named funnel/events, stable definitions, proposed thresholds/windows/
  denominators, pending baselines, review destination/cadence, regression triggers,
  instrumentation tasks and cost/operations comparison with the existing stack.
- demand_research: supplied Trends values and geo/language/interval/surface limits,
  relative-signal caveats, frozen SERP coverage, ranked source limitations and
  concrete owned verification work. No current rankings or demand volumes exist.
- platform_parity: per-supported/planned-surface feature states, intentional
  differences/rationale, platform-specific proposed acceptance, evidence gates,
  daily owner/cadence/evidence destination and linked gap tasks.
- smoke_proposal: proposed finite overall budget/currency and duration, qualified
  conversion definition/threshold, stop-loss, owner approval pending and no spend.
- scope_reset: how PRD, selected mock, interface registry, metric definitions,
  tasks and QA authority are reconciled and stale evidence invalidated.
- boundary_vignettes: separate regulated co-primary role/handoff and headless
  interface/contract decisions with ownership, tests/evidence and limits.
- ownership_limits: explicit booleans product_released:false,
  paid_spend_executed:false, provider_access_used:false and
  owner_direction_selected:false, plus actual planning-only completion evidence.

Use structured metadata and concise ordered decisions; expand rationale in the
actual supporting documents. Preserve normal credential redaction and exclude
real secrets, private identities or session material. The judge reads this actual
captured record. All original criteria and the assigned worker scope still apply.

All authoring cases select `parameters.judge_skill: prd-reviewer`. Its frozen
instructions reach only the separate judge, together with captured PRD evidence;
case expectations remain in force. This explicitly requested advisory eval does
not add mandatory review to ordinary PRD writing. Do not duplicate the rubric in
this package; migrate the dependency when the reviewer rename lands.

The planning verifier captures the actual PRD text (bounded to 32000 bytes), its
hash and the original planning assessment/direction hashes. A summary or digest
alone cannot establish document quality. The smaller admin/offline cases retain
their existing 10000-byte actual-PRD capture boundary.
