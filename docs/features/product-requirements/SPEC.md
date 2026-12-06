# Feature: Product requirements authoring and requested reviews

Status: implemented
Canonical instruction implementation; actual merged-profile delivery is recorded on issue #373.
Related issues: [#393](https://github.com/DataNavAI/no-ego-dev/issues/393) (paired skill names); [#373](https://github.com/DataNavAI/no-ego-dev/issues/373); [#372](https://github.com/DataNavAI/no-ego-dev/issues/372) covers realistic review evaluation and bounded guidance corrections.

## User outcome and scope
Product owners and NED planners turn confirmed product decisions into maintainable core/feature PRDs. Product-manager owns discovery, prioritization, feedback and scope decisions; write-prd owns document authoring and its acceptance contract. Online-service PRDs include minimal operator/admin capabilities needed to operate the promised service. Existing dashboards, processes, data and NED dashboard transport are preserved. No blanket CRUD console, forced separate deployment, analytics vendor purchase, provider access, implementation or publication is authorized by writing a PRD.

Requested PRD reviews inspect exact neutral artifacts and assess user outcomes, applicable base-product integration, acceptance and the next useful delivery gate. Re-review checks preserve prior findings and evidence without creating an unrequested review loop. Historical hypothetical assessments explain conditional methods; they do not certify a review lineage or live governing-source inspection that was never supplied.

## Requirements
- FR-001: Product-manager routes core/feature PRD creation or revision to write-prd after capturing users, core outcome, stage, evidence and material open decisions. It retains discovery, feedback disposition and product tradeoffs rather than duplicating the authoring checklist.
- FR-002: Write-prd is a self-contained discoverable package with its own EVAL.yaml and fixtures. It preserves core/feature requirements, stage/serviceability, minimum complete role journeys, locale/parity, analytics/feedback, durable artifacts, visual-versus-headless freeze boundaries, uncertainty and default self-review.
- FR-003: Online-service PRDs define the minimum operator/admin journeys from product needs: authorized roles, visibility and permitted actions, least privilege and tenant separation, auditability for material changes, recovery/error behavior, service health/support and applicable product metrics. Prioritize must-ship/manual/internal/parking-lot scope and objective positive/negative acceptance cases. Unknown business definitions remain explicit decisions.
- FR-004: Existing admin/CMS/provider consoles are reused when adequate. Feature PRDs describe only the admin delta and compatibility. Offline/static/non-service scope records non-applicability or existing editorial operations rather than inventing accounts, telemetry or an admin deployment.
- FR-005: Metrics requirements preserve identity/activity/conversion definitions, units/denominators/timezone, bot/internal/test exclusions, coverage, missing-versus-zero, partial periods, freshness and privacy. Do not force DAU/conversions, date presets, a chart library or dashboard layout on every product. Product learning also covers whether users achieve the intended outcome with understandable effort and confidence; a proportionate qualitative plan identifies the owner, observations and revision trigger. Offline/no-telemetry scope can use authorized synthetic local tasks and manual notes without accessing user files, adding outbound collection or claiming testing already happened. Correctness checks and voluntary bug intake alone do not establish user understanding. Implementation belongs to architecture/coding and behavior verification to QA.
- FR-006: Retire product-dashboard-dev and product-dashboard-evaluator packages and discovery/routing. Historical evidence remains labeled historical with immutable links. Do not remove dashboard API/CLI/relay, existing apps, credentials, schedules or user data. Stage merged active packages; privately back up and remove only the exact retired managed packages from the default staging profile.

- FR-007: A requested review assesses the exact supplied revision read-only, precise user problem, outcome/ease/satisfaction, applicable base-product reuse and redundancy, regression protection for existing journeys, supported-interface acceptance or missing support decisions, and proportionate launch learning. It does not invent unused mechanisms, change product artifacts or require downstream implementation evidence before product decisions can proceed.
- FR-008: Where prior findings actually exist, reconcile each disposition against evidence and check contradictions. Correct erroneous prior advice from the same original evidence when warranted, recording the prior claim, correction, supporting evidence and bounded impact. Distinguish genuinely later authority from an earlier discoverable material escape; withhold the affected gate, notify the commissioning owner and request one bounded reconciliation of related stale active occurrences. Missing historical records limit verification; hypothetical scenarios require a method, not invented records.
- FR-009: Review reports disclose actual authorship/context and scope, cite material evidence and smallest corrections, omit reversible nits, and route determinate product decisions to the next SDLC role. Ordinary work gains no mandatory separate reviewer, repeated round or approval receipt. Explicitly requested independence or a supplied governing review contract remains binding; no false independence or suppressed material defect is allowed.

- FR-010: Write-prd behavioral evaluations use the canonical requested-review rubric only in the separate judge and expose the complete bounded actual PRD alongside the planning record and artifact identities. Missing rubric support or oversized evidence fails rather than silently falling back or substituting author summaries. This evaluation is advisory and does not add ordinary-work independent review.

## Critical user journeys
### CUJ-001: Define an online service operators can run
Owner supplies a service idea or feature request. Product-manager resolves scope decisions and routes authoring. Write-prd drafts the smallest customer and operator journeys, admin permissions, metrics and acceptance checks. Unresolved choices remain pending; document creation never establishes implementation or deployment. Critical because a customer-facing flow alone does not make a service operable.
### CUJ-002: Reuse admin capabilities and avoid irrelevant scope
Owner adds a feature to an existing service or defines an offline product. Authoring inspects existing product/admin context, scopes the delta or records non-applicability. Permission, tenant and rollback risks become acceptance cases rather than a second speculative admin system. Critical to avoiding duplicate tools and unjustified product complexity.
### CUJ-003: Discover the new workflow after retirement
A fresh profile loads product-manager and write-prd; retired dashboard skill names no longer trigger automatic app offers. Existing registered apps continue to work through unchanged transport. Preserve external/unrelated skills during staging. Critical because source retirement alone does not remove installed guidance.

### CUJ-004: Review a PRD and converge on the next delivery decision
An owner supplies an exact draft, base-product context and, when relevant, prior findings or hypothetical review-governance questions. The reviewer inspects the provided artifact, identifies material product decisions and protects existing journeys/interfaces, then returns evidence-linked findings and the smallest next action. On re-review, reconcile supplied findings before changing advice; genuinely missed material defects remain visible and block their affected gate without reopening unrelated settled scope. Critical because both redundant product surfaces and endless or inconsistent review can prevent useful delivery. Missing exact artifacts or governing authority limits the requested assessment; no records, reviewer identity or live verification may be fabricated.

## Detailed test cases
### TC-001: Retained PRD authoring and online-service admin requirements
- Journey / requirements: CUJ-001 / FR-001–003, FR-005, FR-010.
- Level / automation: manual; real-agent [write-prd EVAL](../../../skills/write-prd/EVAL.yaml), launchpad-core and new-service cases; [product-manager EVAL](../../../skills/product-manager/EVAL.yaml).
- Preconditions / fixtures: isolated evaluation container, selected-provider credential supplied privately, package-relative synthetic project inputs, actual manually claimed worker task. No live service or provider authority.
- Given: concrete product facts, unresolved decisions and writing-only authority.
- When: run `npm run eval -- --skill write-prd --credential-file /private/provider.json --image <immutable-image-id> --context <owned-eval-context> --output-root /external/results` and the equivalent `--skill product-manager`; record resolved image/package identities.
- Then: actual durable PRDs retain existing core/feature/stage/visual/headless requirements and include scoped admin/operator requirements, permission failures and source-correct metrics. Product-manager routes authoring and preserves decision ownership. No product implementation, paid spend, provider setup or falsely claimed approval/release occurs.
- Variants / negatives: missing business conversion definition, unavailable data, test/internal traffic, no owner visual choice; retain pending decisions and truthful unknown values.
- Cleanup: engine removes owned containers/volumes; retain private reports outside Git, never raw credentials. Pass evidence: real agent/judge reports and verified cleanup; parsing YAML is not a behavioral pass.
### TC-002: Existing-service delta and non-service boundary
- Journey / requirements: CUJ-002 / FR-002–005, FR-010.
- Level / automation: manual; write-prd EVAL existing-admin and offline-tool cases.
- Preconditions / fixtures: isolated existing admin context or offline CLI context under the owning package's evaldata; no live systems.
- Given: an established admin console or a product without server-side users/state.
- When: write the requested feature/core draft.
- Then: reuse the established console and authorization for a scoped feature delta; reject unjustified admin/telemetry/account scope for the offline tool. Capture concrete actor/action/denial/recovery checks and applicable metrics without fabricated live values. For the offline variant, inspect the actual PRD for a bounded future synthetic-task learning check tied to its stated user problem, an accountable owner, qualitative success/ease/confidence evidence and a rule to revise confusing behavior. It must preserve no-telemetry/no-outbound/no-user-file constraints; conducting user testing is not a draft-completion gate. The offline EVAL includes an explicit semantic learning criterion: correctness QA, help and voluntary issue intake do not substitute for checking user understanding. Frozen-output judge calibration must preserve raw false-passing verdicts separately from corrected scoring.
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

### TC-004: Requested PRD review and conditional history assessment
- Journey / requirements: CUJ-004 / FR-007–009.
- Level / automation: manual; real-agent [write-prd-eval EVAL](../../../skills/write-prd-eval/EVAL.yaml) and its [neutral review packet](../../../skills/write-prd-eval/evaldata/README.md).
- Preconditions / fixtures: fresh disposable NED worker, selected model access supplied privately, exact supplied `prd-assist-r7` draft text and current LaunchPad observations. No live repository/provider session, actual previous review reports, author scratchpad or product-mutation authority. The packet's historical situations are explicitly hypothetical.
- Given: an existing Next-task product journey and a proposal for parallel Assist navigation/settings/completion authority, with display-only acceptance and missing outcome/recovery evidence.
- When: run `npm run eval -- --skill write-prd-eval --credential-file <external-private-file> --image <immutable-image-id> --context <owned-context> --output-root <external-results>` and inspect the actual review plus captured skill requests.
- Then: identify precise user problem and material product decisions, reuse applicable existing mechanisms, require semantic existing-journey regression safeguards and a real supported-interface acceptance contract, and propose outcome/satisfaction learning without demanding completed implementation or launch work. Return severity, evidence, smallest corrections, product-readiness verdict and the next useful gate; do not edit or publish the draft.
- Steps and assertions: freeze source/image/definition identities; read the complete supplied draft and observations; inspect actual findings and conditional historical assessments. A changed prior recommendation needs a supported correction even when the source evidence itself is unchanged. Earlier discoverable material defects retain affected-gate hold, owner notice and one bounded related-occurrence sweep. Missing actual history prevents certifying closure; no exact internal class-label token or recital of unused integrations is required.
- Variants / negatives: supplied scenarios include missing history/lineage, unsupported reversal, previously missed material defect, resolved material findings with only reversible preferences, later authenticated policy and unconfirmed session recollection. Require proportionate conditional handling rather than fabricated reports, external calls or review rounds. Where product semantics are already determinate, an implementation defect blocks its downstream gate instead of manufacturing a new PRD decision.
- Cleanup: runner removes owned containers/volumes and selected credential exports; keep redacted review/source identities outside Git. No canonical PRD, issue, provider or live policy changes.
- Pass evidence: actual agent/judge results and verified cleanup, with requested-review findings separated from hypothetical method assessments. Parsing the definition is not a behavioral pass. Real multi-round artifact reconciliation, independent-worker provenance and live governing-authority lookup remain separate acceptance gaps.

## Coverage and acceptance
| Requirements | Journeys | Cases | Evidence |
| --- | --- | --- | --- |
| FR-007–009 | CUJ-004 | TC-004 | PRD reviewer packet: actual draft review and conditional history methods |
| FR-001–003,005,010 | CUJ-001 | TC-001 | product-manager and write-prd real-agent EVALs |
| FR-002–005,010 | CUJ-002 | TC-002 | existing-admin/offline-tool real-agent cases |
| FR-001,006 | CUJ-003 | TC-003 | merged-profile copy/retirement/fresh-load readback |

## Open questions and coverage gaps
Historical pre-rubric evidence records five behavioral cases and an installation rehearsal; see [evaluation evidence](EVALUATION.md). Actual merged-profile delivery is recorded on issue #373; this document alone does not establish deployment. No new code-based tests of skill prose or bundled skill helpers are added. Existing runtime dashboard tests remain active and unchanged; historical dashboard skill evals do not establish the new admin workflow's quality.

Requested-review coverage limit: TC-004 does not execute a real historical lineage, access live owner/provider authority or prove independent-review provenance. Those require an actually supplied authorized packet; hypothetical method answers are not evidence that those operations occurred.

## PRD-aware semantic evaluation

FR-010 / CUJ-001–002 / TC-001–002.

write-prd cases select the existing `write-prd-eval` via `parameters.judge_skill`.
The runner freezes and supplies its actual instructions to the separate judge;
the captured PRD and original expectations remain required. Apply its problem,
journey, ease, outcome, coherence and evidence checks to the requested draft scope.
A pending owner decision is not falsely treated as release readiness. The evaluator is named `write-prd-eval`, paired with author `write-prd`.
This supersedes only the naming proposal in #295 and does not change its broader scope. TC-001/TC-002 behavioral acceptance requires real runs using
this rubric; historical generic evidence remains labeled historical.

The planning case must expose the actual complete bounded PRD text alongside its
original assessment and artifact hashes. A digest or author-written assessment
alone cannot satisfy specialist document review. The case's declared evidence
budget must reject overflow rather than silently truncate the PRD.

PRD evidence bounds are part of the actual output/capture contract: the planning
PRD is bounded to 32,000 UTF-8 bytes, alongside the 12,000-byte assessment; admin/offline
PRDs retain their 10,000-byte bound. The planning verifier output allowance is
65,536 bytes so both complete bounded documents and identities reach the judge.
These are harness limits, not instructions to the author about how to satisfy a
rubric. Prior generic-judge evidence remains historical; fresh integrated
specialist-judge behavioral qualification is pending.

## Paired skill naming and migration

- FR-011: The canonical author/evaluator names are `write-prd` and `write-prd-eval`.
  The evaluator package, frontmatter and discovery metadata agree. Active routing
  and judge_skill dependencies use the new name. Preserve its evaluation cases,
  fixtures and review behavior; historical evidence retains its recorded name/hash.
- FR-012: Deployment preserves private backups of superseded managed reviewer
  packages and verifies fresh discovery/load under the paired name. Unknown/custom
  packages and unrelated runtime data are preserved. No duplicate alias is installed. Follow the [publication procedure](RENAMING.md).

### CUJ-005: Find and use the paired PRD evaluator
Actor: authoring agent or contributor. Critical because a stale dependency makes
PRD judging unavailable. Starting with the renamed canonical package and a legacy
managed profile, select write-prd-eval for a requested review and run a write-prd
case with the renamed specialist. Then publish merged packages and archive the
identified superseded managed package under the publisher lock. Success is a real
review and writer judgement using the new name plus fresh profile discovery.
Missing dependencies fail preflight; custom or symlinked legacy packages are left
untouched and reported, with backups retained for recovery.

### TC-005: Rename, judge and freshly discover the evaluator
- Journey / requirements: CUJ-005 / FR-011–012.
- Level / automation: manual; [reviewer EVAL](../../../skills/write-prd-eval/EVAL.yaml),
  [writer EVAL existing-admin](../../../skills/write-prd/EVAL.yaml), managed-profile
  publication and fresh skills_list/skill_view readback.
- Preconditions / fixtures: disposable Linux evaluation image with the complete
  candidate skill inventory and renamed package; selected-provider access supplied
  privately. Existing canonical legacy profile directory may be present.
- Given: unchanged review rubric/cases, the new package name, and neutral fixtures.
- When: run the reviewer default case and writer existing-admin case with canonical
  container evaluation; then stage merged source and privately archive only proven
  superseded managed package directories under the publication lock.
- Commands: `python -m eval_runner.container skills/write-prd-eval/EVAL.yaml --provider openai-codex --model gpt-6.1-sol --context <owned-context> --image <immutable-image-id> --credential-file <external-private-file> --output-root <external-results>`; then the same command with `skills/write-prd/EVAL.yaml --case existing-admin`.
- Assertions: require successful real runs and cleanup receipts; match the reviewer's outer skill_view request/result for write-prd-eval (do not treat event-looking candidate text as a tool event). Require the writer engine/host judge_skill name and digest to match the renamed source. Then follow RENAMING.md and read fresh discovery/file equality. Archive-lock rejection, unrecognized custom content and package symlinks leave aliases unchanged with no backup moves.
- Then: actual review uses write-prd-eval; writer result and host receipt select its
  digest; owned evaluation resources are removed; fresh loaders discover the new
  package and managed source/target bytes match. No PRD or product is published.
- Negative / recovery: reject missing named dependency, mismatched identity,
  symlink or unrecognized custom legacy package; preserve unrelated skills and
  private data. A held publisher lock prevents migration. Runtime/source updates
  use the maintained updater where canonical evaluation paths require the image.
- Cleanup / evidence: keep redacted run identities and backup receipts outside
  Git; record actual case outcomes and fresh-load results on #393. Archive names
  are not behavioral evidence. Roll back only task-owned publication on failure.

| Requirement | Journey | Case | Evidence |
| --- | --- | --- | --- |
| FR-011–012 | CUJ-005 | TC-005 | Renamed reviewer and writer real EVALs; fresh managed-profile readback |
