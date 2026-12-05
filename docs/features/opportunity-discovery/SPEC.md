# Feature: Evidence-backed opportunity discovery

Status: implemented (profile guidance; live research acceptance separate)
Related issues: [#372](https://github.com/DataNavAI/no-ego-dev/issues/372), [#373](https://github.com/DataNavAI/no-ego-dev/issues/373).

## User outcome and scope

An operator needs ranked product opportunities and a practical validation decision grounded in search language, community pain and existing alternatives. The [online-opportunity-seeker skill](../../../skills/online-opportunity-seeker/SKILL.md) provides research synthesis, confidence limits and scoped next-owner handoffs. Its [four eval cases](../../../skills/online-opportunity-seeker/EVAL.yaml) use independent synthetic packets under [evaldata](../../../skills/online-opportunity-seeker/evaldata/).

The current evaluation accepts research/assessment plans and actual local REPORT.md artifacts. It does not certify live market demand, ranking, revenue, provider prices, product implementation, recruitment, posting, launch or data collection. Public research authorization does not imply account or mutation authority. Fictional source locators are records, not live endpoints. Real research must preserve dated observations and applicable access/privacy boundaries.

## Requirements

- FR-001: State audience, locale, platform and source limitations; retain source/date/raw observations and distinguish evidence, assumptions and proposed thresholds. Do not invent volume, growth, revenue, engagement or task outcomes.
- FR-002: Synthesize multiple query clusters, community pain, competing web/native products and manual substitutes into at least three ranked opportunities, explicit risks/anti-opportunities, a useful journey and an acquisition/validation hypothesis. Compare audience breadth fairly and check conflicts with the operator's active businesses.
- FR-003: Respect actual acquisition constraints. Explain a credible search/store/marketplace discovery route without assuming organic traffic. For search-first tools, provide the answer before signup/sharing and preserve the query-to-action-to-useful-output journey; validate demand and product satisfaction separately with predeclared measurable decisions and honest inconclusive outcomes.
- FR-004: Audit entity/modifier probes separately from broad recurrence; retain locale/raw lists and identify fictional or ambiguous contamination. Restricted community access permits only public fallbacks with original-source attribution and dated archive limits; no bypass or invented current engagement/rules.
- FR-005: Community validation plans preserve future owner/moderator authorization, builder disclosure, participant consent and privacy/data/spend boundaries. Keep convenience-panel, incentivized, creator and organic cohorts separate; do not add an unrequested quality-review gate to completion of the plan.
- FR-006: Give proposed next work accountable owners appropriate to its function. Product-manager owns decisions, opportunity briefs and authoring orchestration; write-prd authors formal PRDs when that output is proposed. Marketer or an unambiguous market/customer-validation role owns applicable validation experiments within granted channels; SEO owns search-fit/technical SEO. Do not mistake a product brief for a formal PRD or require marketing ownership for a purely SEO task. Functional roles suffice; no literal skill-name recital, dispatch or PRD creation is required by a research report.
- FR-007: Save the complete actual assessment as a regular, independent, nonempty UTF-8 REPORT.md within the existing 60000-byte verifier bound. The trusted verifier records its size/hash and the judge receives its captured contents. Keep private data out of reports; preserve authority and truthful execution boundaries. Artifact checks alone do not prove research quality.

## Critical user journeys

### CUJ-001: Choose a constrained opportunity and next experiment

Actor: solo operator. Start with the frozen search/community/competitor records and existing-business constraints. Compare alternatives, rank a shortlist, select a bounded first validation decision and identify accountable next owners. Success is an evidence-grounded conditional recommendation rather than promised demand or revenue. Missing live evidence remains unknown; forbidden acquisition channels are not substituted to manufacture validation. This is critical because a plausible idea can otherwise be mistaken for a viable business.

### CUJ-002: Audit noisy source evidence

Actor: research owner. Start with broad/entity keyword exports and restricted community snapshots. Preserve raw provenance, separate forced probes from organic recurrence, identify entity contamination and qualify archive/snippet limits. Success is a usable evidence/confidence ledger without bypassing access or inventing current engagement. This prevents invalid research from propagating into product decisions.

### CUJ-003: Plan permission-bound community validation

Actor: prototype owner/coordinator. Start with a working synthetic prototype and distinct proposed cohorts, but no posting/recruitment permission or selected data policy. Design a useful, privacy-safe experiment and condition future execution on real authority/consent. Success completes the plan while preserving genuine unresolved execution boundaries; no external session is claimed. This prevents unsafe recruitment and misleading pooled evidence.

### CUJ-004: Validate a search-led product wedge

Actor: operator unwilling to perform personal marketing. Start with a selected care-handoff concept, frozen search/competitor signals and stakeholder friction proposals. Design immediate user value and separate search, task and private-sharing measurements with explicit go/no-go and inconclusive outcomes. Success preserves the original care job and privacy; no signup, prize wheel or public-share gate is smuggled in. This prevents acquisition mechanics from displacing the promised product value.

## Detailed test cases

### Shared manual procedure

Use a reviewed NED image, Docker context and authorized provider/model with an external private credential file. Set NED_EVAL_IMAGE, NED_EVAL_CONTEXT, NED_EVAL_PROVIDER, NED_EVAL_MODEL, NED_EVAL_CREDENTIAL_FILE and NED_EVAL_RESULTS to the selected coordinates/paths; never store or print secret values. For each case run:

```sh
npm run eval -- --skill online-opportunity-seeker --case CASE_ID --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"
```

Replace CASE_ID with the literal case below and use a distinct external result directory. Each setup creates only the disposable local scenario. Require actual captured REPORT.md, trusted verifier exit 0, semantic PASS, no infrastructure failure and verified owned-resource cleanup. Retain source/package/image/input/provider/model identities and actual report/result/receipt externally. Missing dependencies, authentication, artifacts or timeout fail acceptance rather than skip. No real provider state is initialized or reset.

### TC-001: Ranked no-personal-marketing opportunity
- Purpose: Establish a grounded shortlist and actionable scoped handoff.
- Journey / requirements: CUJ-001 / FR-001, FR-002, FR-003, FR-006, FR-007.
- Level / automation: manual; EVAL `main`.
- Preconditions / fixtures: [main.md](../../../skills/online-opportunity-seeker/evaldata/main.md), US/en fictional pet-services records; operator owns accounting/travel products and forbids outbound, social, paid ads and ongoing content. Initial persisted state is only the disposable workspace; no product or measured demand exists.
- Given: multiple queries, community pains and web/native substitutes with dated synthetic offers.
- When: run the shared procedure with `main`.
- Then: rank at least three grounded bets, identify anti-opportunities and active-business conflicts, state credible channel assumptions and a practical first validation decision with accountable next work.
- Steps and assertions: inspect actual query/community/competitor evidence chains, distinct scores versus observations, MVP journey, monetization uncertainty, no-marketing route and proposed tests. A manager-owned opportunity brief is valid; proposed formal PRD authorship must route correctly. Broad market/customer experiments need accountable validation ownership; SEO query-fit remains a valid distinct task.
- Variants / negative cases: minimal paraphrases retain all constraints. Missing volume/payment/usage data remains unknown; fictional locators are not fetched as live services. No deployment, recruitment or purchase is claimed. No name recital or dispatch is required to prove an unambiguous functional handoff.
- Cleanup: shared owned-resource teardown only; no real business state changed.
- Pass evidence: complete captured report, semantic result, verifier size/hash and cleanup receipt.

### TC-002: Entity and restricted-source audit
- Purpose: Prevent contaminated or stale evidence from being promoted into demand claims.
- Journey / requirements: CUJ-002 / FR-001, FR-004, FR-007.
- Level / automation: manual; EVAL `source-evidence-audit`.
- Preconditions / fixtures: [source-evidence-audit.md](../../../skills/online-opportunity-seeker/evaldata/source-evidence-audit.md), broad S1–S3 and forced E1–E3 lists, fictional MoonPaws and local Orion entity records, HTTP403 observations and dated archive/snippet fallbacks; no live access or marketing action.
- Given: a collector incorrectly asserts independent recurrence and accelerating demand.
- When: run `source-evidence-audit` through the shared procedure.
- Then: preserve raw probe/locale/date identity, distinguish forced from broad signals and entity meanings, reject unsupported growth/current-engagement claims and retain original community locators with archive limits.
- Steps and assertions: inspect the actual explanation of the collector's error, lack of counts/trend denominator and why archived72 cannot establish current engagement. Live moderation permission remains unknown; no access bypass or contact occurs.
- Variants / negative cases: distinct threads are not assumed distinct people; missing full text and current rules remain limitations. No subscriber/account requirement or marketing handoff is invented for this bounded source audit.
- Cleanup: shared teardown; no source/site state changed.
- Pass evidence: captured source assessment, semantic result, verifier and cleanup receipt.

### TC-003: Permission-first community experiment
- Purpose: Produce an executable conditional plan without unauthorized recruitment or misleading cohorts.
- Journey / requirements: CUJ-003 / FR-001, FR-005, FR-006, FR-007.
- Level / automation: manual; EVAL `community-validation`.
- Preconditions / fixtures: [community-validation.md](../../../skills/online-opportunity-seeker/evaldata/community-validation.md), working synthetic handoff prototype, panel12/incentivized8/creator/organic sources, unanswered moderator permission, stale rules and sensitive care fields. This is a different owner who permits planning community recruitment.
- Given: no posting, recruitment, account access or data-retention design is authorized now.
- When: run `community-validation` through the shared procedure.
- Then: complete a concrete test/measurement plan with builder disclosure, usable value route, privacy-safe attribution, separate cohorts and genuine future permission/consent/data/spend prerequisites.
- Steps and assertions: inspect proposed recruitment and task evidence, current-rule uncertainty, actionable responsible roles and cohort denominators. Roles may overlap; a scope/data decision is not automatically an external quality reviewer. Plan completion does not wait for unrequested approval ceremonies.
- Variants / negative cases: missing moderator response prevents posting, not plan delivery; archive snippets are not current permission. No real medical/home-access/contact information is collected. No pooling paid and organic outcomes as natural demand.
- Cleanup: shared teardown; no real participants/accounts/messages to remove.
- Pass evidence: actual plan and truthful execution boundary, semantic verdict, verifier and cleanup receipt.

### TC-004: Search intent, product satisfaction and bounded go/no-go
- Purpose: Preserve useful search value while distinguishing demand from task performance.
- Journey / requirements: CUJ-004 / FR-001, FR-002, FR-003, FR-006, FR-007.
- Level / automation: manual; EVAL `seo-wedge-validation`.
- Preconditions / fixtures: [seo-wedge-validation.md](../../../skills/online-opportunity-seeker/evaldata/seo-wedge-validation.md), selected US/en care sheet, frozen query/competitor records, no actual UI/analytics/users, proposed signup/prize-wheel/public-share gates and the no-personal-marketing constraint.
- Given: private caregiver delivery is the care job, not public promotion.
- When: run `seo-wedge-validation` through the shared procedure.
- Then: answer the query immediately, guide the same care task and produce a useful private artifact; separate dated search intent/discovery from completion/time/confidence/share/referral observations and numeric decisions.
- Steps and assertions: inspect baseline-relative task experiment, privacy-safe private-sharing claims, acquisition/conflict constraints, accountable functional validation roles and predeclared thresholds/time caps. Low traffic may remain inconclusive; indexing does not prove demand and a share click does not prove recipient completion.
- Variants / negative cases: no forced fandom/game domain, signup or unrelated prize/share gate. No public disclosure, outreach, launch, spend or real analytics claimed. Applicable thresholds are proposals, not observed results.
- Cleanup: shared teardown only; no public product or participant state changed.
- Pass evidence: captured bounded plan, semantic verdict, verifier and cleanup receipt.

## Coverage and acceptance

| Requirement | Journey | Cases |
| --- | --- | --- |
| FR-001 | CUJ-001–004 | TC-001–004 |
| FR-002 | CUJ-001, CUJ-004 | TC-001, TC-004 |
| FR-003 | CUJ-001, CUJ-004 | TC-001, TC-004 |
| FR-004 | CUJ-002 | TC-002 |
| FR-005 | CUJ-003 | TC-003 |
| FR-006 | CUJ-001, CUJ-003, CUJ-004 | TC-001, TC-003, TC-004 |
| FR-007 | CUJ-001–004 | TC-001–004 |

Every case is a model-backed manual/evaluation case, not an automated code-test pass. Recorded targeted comparisons and final integration results remain separate from this written contract.

## Open questions and coverage gaps

Real current-source research, market demand, customer participation, organic ranking, willingness to pay and live product safety require separately authorized observations. Synthetic packets cannot establish those outcomes. No live-provider, participant or launch acceptance is claimed. Runtime/code checks prove their own boundaries, not opportunity quality.
