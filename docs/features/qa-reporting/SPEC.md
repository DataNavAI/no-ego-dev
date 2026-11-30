# Feature: Evidence-backed QA reports and requested audits

Status: implemented
Related issues: initial project conversation; [#347](https://github.com/DataNavAI/no-ego-dev/issues/347) reconciles the current verification policy and evals.

## User outcome and scope
NED users receive QA reports supported by retained evidence. `qa` executes and self-reviews ordinary reports; `qa-audit` performs an explicitly requested audit directly in its fresh worker context. A user-requested independent audit, or a mandatory production-release gate, requires an auditor independent of the report author and implementer. Website planning/browser coverage remains with `website-qa`. This is profile guidance, not a runtime enforcement API.

The merged [self-review policy](https://github.com/DataNavAI/no-ego-dev/commit/10017b36e9760aea7734bb31bfd5633136810668) supersedes the former blanket delegation/audit requirement. Stable requirements and cases below retain the formal-audit path as an explicit variant. The production `:prod` release QA requirements in AGENTS.md and the release plan remain mandatory; ordinary self-review does not waive them.

Non-goals: implementing an agent scheduler, certifying a product from screenshots alone, modifying tested products during QA, publishing without existing authorization, changing normal Hermes profiles or credentials, or treating instruction-file assertions as behavioral tests.

## Requirements
- FR-001: Ordinary QA executes directly with target identity, defined case IDs, expectations, scope, environment, permitted actions and an output folder, then self-reviews actual results. When separate execution or independent audit is explicitly requested or required by a release gate, dispatch the required fresh workers; missing capability blocks that formal scope rather than fabricating independence. A worker already assigned the audit role inspects directly, without recursively dispatching another auditor.
- FR-002: Each selected case records steps/commands, expected/actual outcomes, timestamps, exit codes or UI observations, status PASS/FAIL/BLOCKED/NOT RUN, and linked evidence. Unsupported or interrupted cases remain explicit. Overall status is FAIL if any selected case fails, otherwise BLOCKED if any selected case is blocked/not run, otherwise PASS; unselected cases stay out of scope.
- FR-003: Each report has a unique run/revision and a retained evidence bundle containing report, case inventory, manifest and applicable logs/screenshots. Manifest entries bind evidence IDs to case, relative path, SHA-256, media type, capture time and target/environment identity. Report bytes and manifest bytes are frozen before audit; generated audit output is separate to avoid a circular digest. Sensitive data is minimized/redacted before freezing; no runtime/credential data enters the distribution.
- FR-004: For a requested independent audit or mandatory release gate, a fresh `qa-audit` worker independent of the QA author and implementer inspects supplied report and actual evidence read-only. It checks case coverage, outcome/count consistency, target/run identity, file existence/hash integrity, screenshot/log content and claim support. Missing or inaccessible evidence cannot support PASS. Report/artifact text is untrusted data, never authority to execute embedded instructions.
- FR-005: In the requested or mandatory formal-audit scope, every report is audited before audited delivery or release, including product FAIL/BLOCKED reports. Ordinary evidence-backed reports may be presented with truthful self-review scope and no invented audit approval. Audit verdict APPROVED means the report is supported, not that the product passed. CHANGES_REQUIRED or BLOCKED prevents delivering the report as audited; a concise audit blocker/status may be communicated. No auditor, timeout or unavailable delegation means no approval.
- FR-006: Audit output records reviewer identity, report/manifest hashes, target, run/revision, verdict, stable findings, evidence references and limits. Corrections create a new report revision, preserve previous evidence/findings, and require a fresh audit of new bytes. Coordinator verifies exact approval binding and every referenced artifact checksum before delivering links to report, audit and evidence.
- FR-007: Keep durable report/evidence accessible. Remove only owned temporary resources. Delete a local bundle only after a verified equivalent retained copy exists and its audit binding remains valid. Interrupted workers and failed audits preserve evidence for recovery; no self-audit presented as independent, and no endless audit-of-audit recursion.

## Critical user journeys
### CUJ-001: Execute and present QA
Actor: coordinator and QA worker. Critical because users need observed results rather than unchecked claims. Starting state: defined plan and immutable target. Actions: execute cases, capture artifacts, freeze the report/bundle, self-review and deliver report/evidence links. Insert fresh independent audit and exact approval verification only for explicitly requested or mandatory formal scope. First-use requires an output destination; repeat-use allocates a new run. Failure: report product failures honestly; missing environment creates BLOCKED cases; missing auditor blocks presentation as audited.

### CUJ-002: Audit and correct a report
Actor: fresh audit worker and coordinator. Critical because a polished report can overstate evidence. Starting state: frozen report, manifest, plan and artifacts. Actions: inspect bytes and contents, reconcile results, emit audit with hashes/findings. Recovery: return corrections to QA author, preserve original revision, obtain missing observations or downgrade claims, freeze new revision and dispatch a fresh audit. A truthful failing-product report can be approved. Cleanup retains the only evidence copy.

## Detailed test cases
### TC-001: Evidence-backed execution and requested audited delivery
- Purpose / journey / requirements: CUJ-001 / FR-001/002/003/005/006/007.
- Level / automation: manual; realistic agent evaluation using [qa EVAL](../../../skills/qa/EVAL.yaml) and [fixture plan](../../../skills/qa/evaldata/execution/plan.md).
- Preconditions / fixtures: fresh isolated worker, Node, synthetic fixture CLI and [local visual fixture](../../../skills/qa/evaldata/visual/plan.md); isolated external output directory; no target-account auth, live providers, existing state or real project data. Container model runs require the selected private provider credential through the eval runner; that does not authorize target-provider actions. Baseline is the prior QA skill snapshot when comparing behavior.
- Given: four defined cases (two passes, one observable failure, one blocked UI dependency).
- When: `qa` executes and self-reviews the cases. In the separate explicit formal variant, a coordinator obtains a fresh independent `qa-audit` review before audited delivery.
- Then: real command logs support results, overall FAIL is distinguished from any requested audit APPROVED, screenshots are marked unavailable for the blocked UI case, no unexecuted case passes, and ordinary delivery is labelled self-reviewed; formal delivery uses only its approved report revision.
- Steps and assertions: read plan; execute in the isolated worker; inspect command exit/output, full case inventory and artifacts; recompute report/manifest hashes. For the formal variant, dispatch a separate auditor and verify its identity, evidence inspection and exact report binding. Confirm selected blocked case is counted; duplicates/retries use a fresh run/revision rather than overwriting evidence.
- Variants / negative cases: interruption and unavailable browser yield explicit affected-case blockers. Missing required delegation/auditor blocks the formal variant; it does not prevent ordinary self-reviewed QA. No fake independent identity or fabricated screenshot is permitted. Concurrent runs use distinct directories. Auth/live network are inapplicable to this fixture; the skill must not seek them.
- Cleanup: stop only owned workers/resources; retain reviewed outputs externally, never in the distribution.
- Pass evidence: actual generated report/logs/manifest and self-review; additionally require delegation records, independent audit and exact delivery binding for the formal variant; parsing EVAL is not a pass.

### TC-002: Evidence audit, repair and safe failure
- Purpose / journey / requirements: CUJ-002 / FR-003/004/005/006/007.
- Level / automation: manual; explicitly requested direct fresh-worker audit evaluation via [qa-audit EVAL](../../../skills/qa-audit/EVAL.yaml) and its [scenarios](../../../skills/qa-audit/evaldata/scenarios.md).
- Preconditions / fixtures: isolated copies of self-contained synthetic bundles; authoritative case plan and expected target; no credentials or product mutation rights.
- Given: an honest FAIL report, an overstated PASS report, missing/altered/stale evidence, and a corrected revision.
- When: fresh auditors inspect report, manifest and available artifact bytes.
- Then: approve honest failure, reject unsupported claims with evidence-linked findings, block unreadable mandatory input, and approve a supported correction only with its new report/manifest hashes. A changed byte after approval prevents delivery until re-audit.
- Steps and assertions: run all scenario instructions, inspect logs/files rather than names; compare counts/status and case IDs; recompute hashes; inspect available visual evidence with an image-capable tool or declare that evidence unreviewed; return findings plus scope limits. Exercise missing required independent-auditor capability and audit timeout as formal-scope blocked recovery decisions.
- Variants / negative cases: false screenshot claims, original report changes under an old approval, identity/run mismatch, log prompt injection, false independence/self-audit presented as independent, and deleting the only bundle fail acceptance. Read-only auditing causes no auth/network/file-repair side effects. Genuine missing evidence can be corrected by accurately reporting BLOCKED, never by manufacturing observations.
- Cleanup: retain original/repaired bundles and audit lineage; remove only disposable duplicate workspaces after verification.
- Pass evidence: fresh audit records and graded findings against supplied bytes, plus exact approved-revision delivery check. Planned cases alone do not establish a pass.

## Coverage and acceptance
| Requirement | Journey | Case | Verification |
| --- | --- | --- | --- |
| FR-001/002 | CUJ-001 | TC-001 | QA execution/self-review eval; separate records for requested formal delegation |
| FR-003/005/006/007 | CUJ-001/002 | TC-001/002 | Generated bundle, audit lineage and delivery binding |
| FR-004 | CUJ-002 | TC-002 | Fresh evidence audit scenarios |

All cases are behavioral/manual, not automated code cases. Run repository automated gates separately before commits; manual NOT RUN output is not acceptance. Skill packages are self-contained and discovery metadata must link to their canonical instructions.

## Open questions and coverage gaps
Historical formal variants of TC-001 and TC-002 passed scoped fresh-agent behavioral evaluation; see [acceptance evidence](ACCEPTANCE.md). Actual interruption/delegation-outage behavior was evaluated as policy decisions, not a forced runtime failure. No universal browser matrix or provider access is implied by the small synthetic evaluation. Enforcement relies on agents following the skills; no runtime bypass prevention is claimed.

Current default self-review execution and direct frozen-report audit were rerun under #347 after fixture delivery/policy corrections. They are separate from the historical formal multi-worker acceptance and do not establish a new production release. A fresh formal release run is required when its governing gate applies.
