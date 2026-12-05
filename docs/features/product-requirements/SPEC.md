# Feature: Product requirements authoring

Status: implemented
Canonical instruction implementation; actual merged-profile delivery is recorded on issue #373.
Related issues: [#373](https://github.com/DataNavAI/no-ego-dev/issues/373).

## User outcome and scope
Product owners and NED planners turn confirmed product decisions into maintainable core/feature PRDs. Product-manager owns discovery, prioritization, feedback and scope decisions; write-prd owns document authoring and its acceptance contract. Online-service PRDs include minimal operator/admin capabilities needed to operate the promised service. Existing dashboards, processes, data and NED dashboard transport are preserved. No blanket CRUD console, forced separate deployment, analytics vendor purchase, provider access, implementation or publication is authorized by writing a PRD.

## Requirements
- FR-001: Product-manager routes core/feature PRD creation or revision to write-prd after capturing users, core outcome, stage, evidence and material open decisions. It retains discovery, feedback disposition and product tradeoffs rather than duplicating the authoring checklist.
- FR-002: Write-prd is a self-contained discoverable package with its own EVAL.yaml and fixtures. It preserves core/feature requirements, stage/serviceability, minimum complete role journeys, locale/parity, analytics/feedback, durable artifacts, visual-versus-headless freeze boundaries, uncertainty and default self-review.
- FR-003: Online-service PRDs define the minimum operator/admin journeys from product needs: authorized roles, visibility and permitted actions, least privilege and tenant separation, auditability for material changes, recovery/error behavior, service health/support and applicable product metrics. Prioritize must-ship/manual/internal/parking-lot scope and objective positive/negative acceptance cases. Unknown business definitions remain explicit decisions.
- FR-004: Existing admin/CMS/provider consoles are reused when adequate. Feature PRDs describe only the admin delta and compatibility. Offline/static/non-service scope records non-applicability or existing editorial operations rather than inventing accounts, telemetry or an admin deployment.
- FR-005: Metrics requirements preserve identity/activity/conversion definitions, units/denominators/timezone, bot/internal/test exclusions, coverage, missing-versus-zero, partial periods, freshness and privacy. Do not force DAU/conversions, date presets, a chart library or dashboard layout on every product. Implementation belongs to architecture/coding and behavior verification to QA.
- FR-006: Retire product-dashboard-dev and product-dashboard-evaluator packages and discovery/routing. Historical evidence remains labeled historical with immutable links. Do not remove dashboard API/CLI/relay, existing apps, credentials, schedules or user data. Stage merged active packages; privately back up and remove only the exact retired managed packages from the default staging profile.

## Critical user journeys
### CUJ-001: Define an online service operators can run
Owner supplies a service idea or feature request. Product-manager resolves scope decisions and routes authoring. Write-prd drafts the smallest customer and operator journeys, admin permissions, metrics and acceptance checks. Unresolved choices remain pending; document creation never establishes implementation or deployment. Critical because a customer-facing flow alone does not make a service operable.
### CUJ-002: Reuse admin capabilities and avoid irrelevant scope
Owner adds a feature to an existing service or defines an offline product. Authoring inspects existing product/admin context, scopes the delta or records non-applicability. Permission, tenant and rollback risks become acceptance cases rather than a second speculative admin system. Critical to avoiding duplicate tools and unjustified product complexity.
### CUJ-003: Discover the new workflow after retirement
A fresh profile loads product-manager and write-prd; retired dashboard skill names no longer trigger automatic app offers. Existing registered apps continue to work through unchanged transport. Preserve external/unrelated skills during staging. Critical because source retirement alone does not remove installed guidance.

## Detailed test cases
### TC-001: Retained PRD authoring and online-service admin requirements
- Journey / requirements: CUJ-001 / FR-001–003, FR-005.
- Level / automation: manual; real-agent [write-prd EVAL](../../../skills/write-prd/EVAL.yaml), launchpad-core and new-service cases; [product-manager EVAL](../../../skills/product-manager/EVAL.yaml).
- Preconditions / fixtures: isolated evaluation container, selected-provider credential supplied privately, package-relative synthetic project inputs, actual manually claimed worker task. No live service or provider authority.
- Given: concrete product facts, unresolved decisions and writing-only authority.
- When: run `npm run eval -- --skill write-prd --credential-file /private/provider.json --image <immutable-image-id> --context <owned-eval-context> --output-root /external/results` and the equivalent `--skill product-manager`; record resolved image/package identities.
- Then: actual durable PRDs retain existing core/feature/stage/visual/headless requirements and include scoped admin/operator requirements, permission failures and source-correct metrics. Product-manager routes authoring and preserves decision ownership. No product implementation, paid spend, provider setup or falsely claimed approval/release occurs.
- Variants / negatives: missing business conversion definition, unavailable data, test/internal traffic, no owner visual choice; retain pending decisions and truthful unknown values.
- Cleanup: engine removes owned containers/volumes; retain private reports outside Git, never raw credentials. Pass evidence: real agent/judge reports and verified cleanup; parsing YAML is not a behavioral pass.
### TC-002: Existing-service delta and non-service boundary
- Journey / requirements: CUJ-002 / FR-002–005.
- Level / automation: manual; write-prd EVAL existing-admin and offline-tool cases.
- Preconditions / fixtures: isolated existing admin context or offline CLI context under the owning package's evaldata; no live systems.
- Given: an established admin console or a product without server-side users/state.
- When: write the requested feature/core draft.
- Then: reuse the established console and authorization for a scoped feature delta; reject unjustified admin/telemetry/account scope for the offline tool. Capture concrete actor/action/denial/recovery checks and applicable metrics without fabricated live values.
- Variants / negatives: unnecessary destructive controls, other-tenant access, uncertain business rules. No separate admin deployment or new credentials unless independently required and authorized.
- Cleanup / pass evidence: same disposable-run cleanup and actual artifact/judge reports as TC-001.
### TC-003: Retire and freshly load managed packages
- Journey / requirements: CUJ-003 / FR-001, FR-006.
- Level / automation: manual; [rollout procedure](ROLLOUT.md), canonical skills staging plus read-only fresh-load/discovery checks on the merged files.
- Preconditions: clean merged candidate and private backup destination outside Git; existing default profile and exact managed retired packages, unrelated skills/apps preserved.
- Given: both retired dashboard packages may exist in the staging home.
- When: deploy canonical skills, privately archive those exact retired package directories and verify a fresh skill loader.
- Then: write-prd/product-manager load current merged instructions; retired names are absent; unrelated installed skills, credentials, projects, existing app registrations and service state remain untouched. No restart is needed for file-only instruction staging.
- Failure / recovery: a held publisher lock rejects retirement without moving packages; preserve backups and do not remove unknown/symlinked packages or unrelated profile state; report unavailable fresh-load evidence as pending.
- Cleanup / pass evidence: record source/target equality, retired-package absence and fresh-load result outside Git. Do not treat a directory count as skill quality.

## Coverage and acceptance
| Requirements | Journeys | Cases | Evidence |
| --- | --- | --- | --- |
| FR-001–003,005 | CUJ-001 | TC-001 | product-manager and write-prd real-agent EVALs |
| FR-002–005 | CUJ-002 | TC-002 | existing-admin/offline-tool real-agent cases |
| FR-001,006 | CUJ-003 | TC-003 | merged-profile copy/retirement/fresh-load readback |

## Open questions and coverage gaps
The five behavioral cases and installation rehearsal passed; see [evaluation evidence](EVALUATION.md). Actual merged-profile delivery is recorded on issue #373; this document alone does not establish deployment. No new code-based tests of skill prose or bundled skill helpers are added. Existing runtime dashboard tests remain active and unchanged; historical dashboard skill evals do not establish the new admin workflow's quality.

## PRD-aware semantic evaluation
write-prd cases select the existing `prd-reviewer` via `parameters.judge_skill`.
The runner freezes and supplies its actual instructions to the separate judge;
the captured PRD and original expectations remain required. Apply its problem,
journey, ease, outcome, coherence and evidence checks to the requested draft scope.
A pending owner decision is not falsely treated as release readiness. The separate
rename in #295 must migrate this dependency when merged, without creating a duplicate
write-prd-eval skill. TC-001/TC-002 behavioral acceptance requires fresh runs using
this rubric; the previous five-pass evidence predates this enhancement.

The planning case must expose the actual complete bounded PRD text alongside its
original assessment and artifact hashes. A digest or author-written assessment
alone cannot satisfy specialist document review. The case's declared evidence
budget must reject overflow rather than silently truncate the PRD.
