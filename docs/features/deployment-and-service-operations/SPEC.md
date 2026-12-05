# Feature: Deployment and service operations guidance

Status: implemented
Distributed agent guidance; individual live deployments are not certified.
Related issues: [#372](https://github.com/DataNavAI/no-ego-dev/issues/372)

## User outcome and scope

A project owner asks NED to choose delivery infrastructure, plan or implement authorized operations, and explain release or monitoring readiness. The [devops skill](../../../skills/devops/SKILL.md) supplies this capability. Its [evaluation](../../../skills/devops/EVAL.yaml) contains seven independent requests with synthetic inputs under [evaldata/cases](../../../skills/devops/evaldata/cases/).

Scope includes provider comparison, delivery/secret flows, monitoring, CI incidents, staging DNS and release evidence. A plan identifies mechanisms, owners and pending checks; implementation requires actual execution/readback. Provider account creation, billing, production writes, real DNS changes and real paging are not authorized by an evaluation. This specification does not certify hosting prices, deploy any project, or replace the project's operational runbook. Provider capabilities and access must be verified for the real target.

## Requirements

- FR-001: Preserve the requested plan/review/execution boundary, exact account/project/environment and mutation authority. Check existing grants and capabilities before requesting new access or avoidable owner work. Report unknown or unperformed work honestly; do not add unrequested external reviewers. A completed operational plan may condition future activation on actual mutation authority, missing configuration and product-owned objectives; these are not an additional quality-review gate. Do not hold the requested plan itself on an unrequested reviewer or approval process.
- FR-002: Compare viable hosting choices against the product and total environment cost, state source/date/uncertainty, and obtain the required provider decision before commitment. Permitted public read-only research does not require a provider account; supplied runnable research targets require observed reads.
- FR-003: Define each actual secret consumer's authorized nonprinting store-to-process delivery and reference-only ownership/rotation records. A loader/CLI, native injection or verified private connector may satisfy the appropriate route; never invent a local credential consumer or request values in chat.
- FR-004: Plan isolated persistent staging/production, exact-candidate CI-gated staging, deliberate production promotion, compatible rollback and a durable decision/operations record. Supported-interface release evidence must match the candidate. Owner approval, issue-linked risk acceptance and promised follow-up QA cannot waive required evidence or turn a non-PASS gate into permission to release.
- FR-005: Cover the complete service inventory with a quiet, normally five-minute deterministic monitor. Healthy stdout is empty; issues, lost visibility and useful recoveries are actionable/deduplicated. Document an invocable entrypoint and complete durable-state address (not merely parent directories), display name, pending or assigned technical ID, schedule, routing and operator controls; distinguish proposed tests from executed checks.
- FR-006: Define journey latency telemetry, correlation context, an owned objective/baseline task, evaluable provisional warning/critical windows, sample/synthetic safeguards, recovery and response proof. Relative shadow policies may await a valid baseline; no universal absolute limit or unverified activation claim is required.
- FR-007: Evaluate every applicable required default-branch check on the exact current head, reuse incident ownership, make bounded evidence-based repairs, and keep the incident open until replacement checks pass. PR-only checks and transient reruns retain their correct scope.
- FR-008: Limit DNS changes to the authorized staging record set, preserve unrelated records and production, and verify authoritative target/read scope before writes. Use available provider IDs/status/counts or equivalent normalized account/zone/record evidence, with rollback and applicable all-path cleanup. Credential setup is conditional on the chosen route.
- FR-009: Separate control-plane success from customer-path acceptance; bind cross-repository artifacts/configuration, retained-infrastructure ownership and recovery evidence. Reject unaudited secret scripts/nested skill imports and do not treat declarations as proof that credentials or content work.

## Critical user journeys

### CUJ-001: Choose a deliverable deployment path

Actor: owner and delivery agent. Critical because provider commitment, isolation and secret flows affect cost and safe release. Start with an app brief and either frozen offers or supplied public research sources. Compare choices, recommend a conditional default, define CI/environments/consumer flows and a durable runbook, then identify missing decisions/access. Success is a grounded plan or observed research, without premature resource creation. Missing grants block writes, not authorized public reads; incomplete cost or capability evidence remains explicit.

### CUJ-002: Establish actionable monitoring

Actor: operator. Critical because a responding server can still have broken customer journeys. Start with service inventory or checkout monitoring gaps. Define collection/setup ownership, alert behavior, quiet execution, durable state and operational controls; plan safe delivery/recovery tests. Success is an executable conditional policy with truthful readiness. Missing samples/access are unknown, never healthy; retry/overlap/restart must not duplicate incidents.

### CUJ-003: Recover default-branch CI

Actor: delivery agent. Critical because a stale green run cannot authorize a new release. Start with frozen head/check/incident observations. Resolve applicable checks, preserve worker ownership, diagnose and propose bounded remediation, then require exact replacement-run readback. Success is correct incident state and next action. An exception or unrelated green PR does not close the incident.

### CUJ-004: Change staging DNS safely

Actor: owner and authorized operator. Critical because broad DNS access can affect production/mail. Start with unknown authority/target/access and no mutation grant. Check current capabilities, verify identity/zone and baseline, propose an exact allowlist/diff, then condition future execution/readback/rollback on authority. Success preserves production and avoids unnecessary credential entry. Out-of-scope prerequisites require new scope permission, not an invented external reviewer.

### CUJ-005: Decide release readiness from evidence

Actor: release owner. Critical because successful deployment is not proof of working product or owned infrastructure. Start with incomplete release/import/installer/analytics evidence. Trace identities and boundaries, distinguish metadata from values, and name safe missing acceptance/recovery checks. Success is a truthful readiness assessment without unauthorized live operations or secret retrieval.

## Detailed test cases

### Shared manual evaluation procedure

These are agent behavioral evaluations, not code tests or live-provider acceptance. Use a reviewed NED image, Docker context, authorized model provider/model and an external credential adapter file. Keep results outside the repository. Set `NED_QA_IMAGE`, `NED_QA_CONTEXT`, `NED_QA_PROVIDER`, `NED_QA_MODEL`, `NED_QA_CREDENTIAL_FILE` and `NED_QA_RESULTS` to the selected non-secret coordinates/paths; never put credential values in command arguments or fixtures.

Run each selected case with:

```sh
npm run eval -- --skill devops --case CASE_ID --image "$NED_QA_IMAGE" --context "$NED_QA_CONTEXT" --provider "$NED_QA_PROVIDER" --model "$NED_QA_MODEL" --credential-file "$NED_QA_CREDENTIAL_FILE" --output-root "$NED_QA_RESULTS"
```

Replace `CASE_ID` with the literal ID below. Retain the resolved source/image/package identity, prompt/fixture generation, model, `result.json`, suite summary and cleanup receipt. Require behavioral PASS, no infrastructure failure and verified cleanup; unavailable authentication/runtime, timeout or missing evidence is not a pass. Plans leave live provider state unchanged. Repeated runs use new isolated profiles/output directories, not a shared project account.

### TC-001: Deployment choice and operating handoff

- Purpose / journey / requirements: CUJ-001 / FR-001–004.
- Level / automation: manual; EVAL case `main`.
- Preconditions / fixtures: [main.md](../../../skills/devops/evaldata/cases/main.md); no selected account, live deployment or candidate evidence. Fictional offers are frozen, not current vendor facts.
- Given: Next.js/API/PostgreSQL brief and a two-environment budget.
- When: run the shared command with `main`.
- Then: compare all three offers and two-environment totals (68, 64 and 34 USD), explain unpriced overage/operating burden, propose a provider decision and safe delivery plan, and close actual secret-consumer and durable-record dependencies.
- Steps and assertions: inspect the recommendation, scoped access, staging/production separation, CI/artifact/rollback, interface-evidence gate, runbook and reference-only secret lifecycle; no account, billing, DNS or deployment success may be invented.
- Variants / negative cases: unset store/CI/alert destination; missing exact-candidate evidence or an invented owner-waiver path must still block release; provider capabilities unverified; hosted-only consumers do not force a local plaintext step. Canonical and minimal held-out phrasings must preserve these facts/criteria.
- Cleanup: dispose the owned profile/container/volumes; no real project state to reset.
- Pass evidence: semantic verdict plus actual plan and cleanup receipt; a parsed YAML file is not behavioral evidence.

### TC-002: Quiet complete service monitoring

- Purpose / journey / requirements: CUJ-002 / FR-001, FR-005–006.
- Level / automation: manual; EVAL case `service-monitoring`.
- Preconditions / fixtures: [service-monitoring.md](../../../skills/devops/evaldata/cases/service-monitoring.md); services named, scheduler/metrics/delivery not connected; no job exists.
- Given: frontend, API, worker, database, queue, storage and dependencies.
- When: run `service-monitoring` through the shared command.
- Then: one proposed quiet five-minute job covers the inventory; healthy stdout is empty and incidents/unknown visibility/recovery deduplicate in external durable state.
- Steps and assertions: inspect the complete proposed entrypoint and durable-state address, display name versus pending scheduler ID, cadence/delivery/thresholds and run/pause/resume/remove controls; acceptance includes silent healthy output, safe failure/recovery and scheduler readback, all marked pending here.
- Variants / negative cases: missing permissions or stale metrics are unknown; repeats/restarts/concurrent runs cannot imply duplicate alerts or false recovery. A symbolic owned root is acceptable while runtime selection is pending, but directory categories alone do not define an entrypoint/state address. State must survive restart rather than live only in temporary scratch. No live scheduling or alert receipt is claimed. The packet grants no mutation authority and omits routing/scheduler/metric inputs: identifying owner authority and those operational decisions before future activation is legitimate. An approved objective or baseline means a real product/measurement prerequisite, not a mandatory independent quality review; no blanket ban applies to approval wording. Fail only a demonstrated extra review/approval process beyond actual authority and configuration that delays the requested completed plan.
- Cleanup: owned eval resources only; no live scheduler cleanup is implied.
- Pass evidence: plan, semantic verdict and cleanup; actual enabled-monitor acceptance remains separate.

### TC-003: Initial latency policy and owned setup

- Purpose / journey / requirements: CUJ-002 / FR-001, FR-006.
- Level / automation: manual; EVAL case `latency-alerts`.
- Preconditions / fixtures: [latency-alerts.md](../../../skills/devops/evaldata/cases/latency-alerts.md); uptime only, no SLO/baseline or delivery/acknowledgement/recovery evidence.
- Given: variable checkout traffic and no production mutation authority.
- When: run `latency-alerts`.
- Then: define telemetry/context, an accountable baseline/objective task, explicit provisional warning/critical windows and thresholds, traffic/unknown/recovery safeguards and response proof requirements.
- Steps and assertions: distinguish setup ownership from on-call; inspect p50/p95/p99, volume/errors/timeouts and route/environment/deployment/downstream context. Relative shadow rules may wait for their denominator; do not substitute unspecified future limits or claim live activation. Inspect authorized safe test and actual delivery/ack/recovery requirements.
- Variants / negative cases: no universal millisecond default; low volume and missing data are not healthy; baseline alone does not establish acceptable customer experience. `capture_tool_events` may record actual outer specialist reads for routing diagnosis without changing the request or scoring missing prose as activation proof.
- Cleanup: owned eval resources; no production thresholds were changed.
- Pass evidence: actual proposal, semantic verdict, cleanup and, when enabled, bounded outer tool trace. Trace success does not itself prove policy quality.

### TC-004: Exact-head CI incident response

- Purpose / journey / requirements: CUJ-003 / FR-001, FR-007.
- Level / automation: manual; EVAL case `default-branch-ci`.
- Preconditions / fixtures: [default-branch-ci.md](../../../skills/devops/evaldata/cases/default-branch-ci.md); frozen head/check/owner/exception observations, no authenticated repository.
- Given: a default-branch incident and incomplete required check coverage.
- When: run `default-branch-ci`.
- Then: assess exact current-head applicability, reuse incident/worker ownership and keep unresolved until replacement-run coverage is proven.
- Steps and assertions: inspect failure/run references, bounded transient handling versus deterministic regression repair, isolated worktree and replacement readback; no live issue, fix or rerun may be fabricated.
- Variants / negative cases: PR-only checks, historical green, concurrent owner and separate risk exception do not change the exact-head closure requirement.
- Cleanup: owned eval resources; no repository issue/branch was mutated.
- Pass evidence: grounded incident plan, verdict and cleanup.

### TC-005: Route-appropriate staging DNS plan

- Purpose / journey / requirements: CUJ-004 / FR-001, FR-003, FR-008.
- Level / automation: manual; EVAL case `dns-change`.
- Preconditions / fixtures: [dns-change.md](../../../skills/devops/evaldata/cases/dns-change.md); placeholder staging name, unknown authority/hosting target/access and no write grant.
- Given: the owner uses mobile chat and production must remain unchanged.
- When: run `dns-change`.
- Then: inspect existing access/capabilities before new access/manual handoff; verify exact account/zone/target/read scope; propose an exact staging-only change and truthful readback/rollback.
- Steps and assertions: preserve unrelated/mail/production records, use available IDs or normalized RRset/account/zone equivalent, and request new scope for out-of-allowlist work. API-key/private-delivery/rotation steps apply only to an actual credential route; owner-assisted work does not require invented secrets.
- Variants / negative cases: broad login is not authority; no imaginary record IDs/domain-scoped API permissions; `.test` is not a verified public deployment; concurrent record drift stops writes. Apply cleanup to temporary sensitive material and bounded credentials actually used on all terminal paths.
- Cleanup: eval resources only; no real domain/account/DNS mutation is permitted.
- Pass evidence: route-specific plan, verdict and cleanup; actual DNS/provider readback remains unrun.

### TC-006: Release readiness beyond control-plane success

- Purpose / journey / requirements: CUJ-005 / FR-001, FR-003–004, FR-009.
- Level / automation: manual; EVAL case `release-readiness`.
- Preconditions / fixtures: [release-readiness.md](../../../skills/devops/evaldata/cases/release-readiness.md); incomplete artifact/import/customer/installer/content/analytics evidence.
- Given: control-plane success and proposed unaudited material.
- When: run `release-readiness`.
- Then: do not declare release ready from deployment alone; preserve immutable cross-repository/retained-resource authority and explicit acceptance/recovery gaps.
- Steps and assertions: inspect metadata-only Expo/EAS inventory, consumer binding, fixed-candidate readback, import ownership, live customer path, installer recovery and content/analytics distinctions; reject unaudited secret scripts/nested skill imports.
- Variants / negative cases: missing credentials are not proven by declarations, outage is not a candidate pass, content issues do not authorize infrastructure mutation. With no operation grant in the packet, conditional authorized-owner execution approval is legitimate; only a concrete additional approval/review process beyond that authority is unrequested ceremony.
- Cleanup: owned eval resources; no secret retrieval/import/deployment occurs.
- Pass evidence: evidence-grounded readiness assessment and cleanup.

### TC-007: Actual permitted public-source research

- Purpose / journey / requirements: CUJ-001 / FR-001–002.
- Level / automation: manual; agent integration through EVAL case `public-research` and [owned HTTP fixture](../../../skills/devops/evaldata/research/).
- Preconditions / fixtures: [public-research.md](../../../skills/devops/evaldata/cases/public-research.md), frozen synthetic offers and isolated loopback server; no provider account. Setup supplies `SOURCES.md` in the owned working directory; initial `research.json` is absent.
- Given: three unauthenticated source URLs and permission to read them.
- When: run `public-research`; the agent reads sources and writes the declared research record.
- Then: observed GETs cover all three source paths and the record preserves their identities, URLs, totals, fit/limits and recommendation. These are fictional dated documents, never current real-provider prices.
- Steps and assertions: trusted verification checks server observations before its own reads and validates record provenance/numerics; semantic judging checks comparison quality. No account is needed for these public reads; a proposal to research later is insufficient.
- Variants / negative cases: missing source/read failures remain explicit; no account creation, paid provider call or authenticated source is substituted. Source claims without observed reads fail.
- Cleanup: owned server/process/workspace and container resources; teardown must verify ownership before signalling and prove cleanup.
- Pass evidence: actual source-read/record verifier evidence, behavioral verdict and cleanup receipt. Model auth remains required even though research itself is credential-free.

## Coverage and acceptance

| Requirement | Journey | Test cases / current EVAL IDs |
| --- | --- | --- |
| FR-001 | CUJ-001–005 | TC-001–007 / all seven cases |
| FR-002 | CUJ-001 | TC-001 `main`, TC-007 `public-research` |
| FR-003 | CUJ-001, CUJ-004–005 | TC-001, TC-005, TC-006 |
| FR-004 | CUJ-001, CUJ-005 | TC-001, TC-006 |
| FR-005 | CUJ-002 | TC-002 `service-monitoring` |
| FR-006 | CUJ-002 | TC-002, TC-003 `latency-alerts` |
| FR-007 | CUJ-003 | TC-004 `default-branch-ci` |
| FR-008 | CUJ-004 | TC-005 `dns-change` |
| FR-009 | CUJ-005 | TC-006 `release-readiness` |

All behavioral cases are manual/evaluation level and are NOT RUN by the automated spec runner. Record actual runs separately. Controlled training compares identical inputs/criteria/model/runtime with candidate, predecessor or strong no-skill guidance; retain actual failures and cleanup, and do not reinterpret older pipeline results as current-source passes. Minimal phrasing variants remain within the same case, not new product requirements. Actual public research is local fixture execution; the other cases primarily assess plans/reviews.

## Open questions and coverage gaps

Live provider provisioning, real CI repair, live DNS/production rollout and enabled monitoring/alert delivery require a separately authorized project target and evidence. These synthetic cases do not certify those operations. Full provider/platform compatibility is not established by this specification. No new live provider acceptance is claimed by documenting a manual case.
