# Feature: Skill harvesting

Status: implemented
Implementation scope: profile instructions; current eight-case qualification is recorded separately.
Related issues: [#347](https://github.com/DataNavAI/no-ego-dev/issues/347),
[#348](https://github.com/DataNavAI/no-ego-dev/issues/348),
[#387](https://github.com/DataNavAI/no-ego-dev/issues/387)

## User outcome and scope

A distribution maintainer consolidates reusable improvements from owned Hermes
profiles without losing valid guidance, unrelated work, private runtime data or
profile-specific adaptations. This backfill describes the existing
[harvester skill](../../../skills/profile-skill-harvester/SKILL.md) and corrects its
ordinary publication gate to the merged self-review policy. It covers inventory,
semantic synthesis, interrupted publication, verified-merge rollout and cleanup.
It does not grant GitHub/profile ownership, production authority, account access,
permission to restart a running controller, or permission to copy credentials.

The profile instructions implement this capability; the behavioral evals below
use synthetic observations. Their pass does not prove a live merge or rollout.
Runtime inventory, lease and publication mechanics remain documented with the
skill's supporting references; this specification owns their observable outcome.

## Requirements

- FR-001: Inventory complete owned packages by frontmatter identity and distinct
  package digest, independently of version, modification time or prior baseline.
  Include active nested categories; exclude every `.archive` path segment from
  active discovery unless a separate historical audit is explicitly authorized.
  Missing inventory state establishes enrollment, not permission to adopt ambiguous
  bundled/global copies or advance unverified digests.
- FR-002: Before candidate freeze, assign every behavior/support-file delta one
  evidence-backed disposition: adopted, scoped, superseded, product-local, unsafe
  or unresolved. Preserve compatible lifecycle rules; same-scope unresolved
  contradictions block the affected package rather than erasing guidance.
- FR-003: Ordinary consolidation, candidate correction and reusable-drift work use
  exact-candidate self-review and appropriate automated/behavioral checks. Separate
  reviewers, approval rounds and approval receipts are required only by an explicit
  request or mandatory governing release gate. A formal interrupted continuation
  retains its own requested independence; it does not impose that gate on new work.
  Changed bytes/parentage require renewed applicable checks and self-review, plus
  renewed independent approval only within a scope that actually requires it.
- FR-004: Use an isolated current-remote-default worktree and preserve the dirty
  canonical checkout and other actors' branches. Publish complete public packages,
  with one root EVAL.yaml and owner-relative fixtures under evaldata; reject runtime
  state, credentials, symlinks and unrelated work. Follow the
  [eval contract](../test-suites/SPEC.md) and repository commit gates.
- FR-005: Resume owned unfinished publication before new inventory. Prove ownership
  of a prior keeper, release it through the immutable packaged helper and verify
  absence before a new finite lease/publication reads. Reconcile current remote
  state, dirty/local-ahead bytes, exact CI failure and continuation chains without
  taking over unrelated work. A stale controller adoption preflight permits bounded
  read-only provider reconciliation and a durable restart boundary, not publication/profile mutation.
- FR-006: Merge only a verified current candidate after applicable checks and
  review requirements. Guard the exact head, inspect authoritative remote state
  after uncertain results, and require verified remote-default merge reachability
  and applicable CI before canonical rollout or observed-digest advancement.
  A candidate branch, open PR, negative disposition or local profile copy is not
  canonical publication.
- FR-007: Reconcile every enrolled target before overwrite. Re-harvest reusable
  drift into a newly validated/merged generation; block unsafe/unresolved drift.
  Preserve only declared/hash-verified product-local adaptations. Stage/rollback/
  retirement copies stay outside every active discovery root; verify one targeted
  identity and fresh-process adoption per target. Failed swaps retain recoverable
  backups and unadvanced target state.
- FR-008: After acquiring an owned finite lease, every terminal path authenticates
  exact-owner release, then verifies keeper disposition and absence of the original
  lock path. One unambiguous shared closing invariant may cover all paths; no exact
  helper/step-name or repeated-row recital is required. TTL contains crashes rather
  than replacing explicit cleanup. A verified packaged helper may supply internal
  fresh-owner/refusal checks, but success at its resolved path alone does not prove
  original-path absence. Bind concrete implementation/ownership before claiming
  actual execution or transaction-ready proof; a high-level plan may state the
  semantic finite-owner/release/postcondition contract. Preserve foreign owners.
  At a human-only boundary persist exact continuation coordinates and the smallest
  action before cleanup. A no-coordinate simulation never signals a process,
  calls GitHub, merges, deploys or fabricates success.
- FR-009: Inventory validates command fields in every named root case using the
  engine's alias/type contract. Omission/empty arrays are valid; present null,
  scalar, mapping, blank entries or simultaneous aliases fail closed. Validation
  is a package boundary check, not proof of skill quality. Evaluate skill behavior
  through realistic EVAL cases, not code tests of instructions or bundled helpers.

## Critical user journeys

### CUJ-001: Enroll and consolidate ordinary variants

Actor: owned maintainer/harvest worker. Critical because versions, modification time or an ambiguous enrollment can erase valid behavior. Inspect complete distinct packages, isolate a current-default worktree, disposition deltas and lifecycle conflicts, validate/evaluate, then self-review and publish only within actual authority. Missing state is enrollment, not a bulk import. An unresolved equal-authority conflict blocks that package while unrelated safe work can proceed; unverified digests remain unadvanced.

### CUJ-002: Recover an interrupted formal publication

Actor: owned continuation worker. Critical because stale remote heads or a local-ahead candidate can be lost. Verify prior keeper ownership/helper, authenticate release and postchecks, acquire a finite lease, discover the broad publication queue and reconcile only owned work. Preserve dirty generations and exact failure/evidence coordinates; repair within authority, retain explicitly required formal review and guarded merged-default readback. Changed candidate bytes invalidate affected evidence. Every terminal path closes the owned lease or records an honest cleanup/recovery failure.

### CUJ-003: Repeat rollout and recover target drift/failure

Actor: authorized rollout owner. Critical because a merge is not target adoption. Derive the complete changed-package set from immutable base/merge coordinates, compare every target, re-harvest reusable drift and protect unresolved/local adaptations. Keep all transaction copies outside every active discovery root; validate identity before preload, swap/recover and read back each target. Advance only verified adopted entries, not rejected/unpublished candidates. The same finite job lease spans rollout/recovery; authenticated release precedes keeper/original-path-absence closing checks.

### CUJ-004: Inventory active categories without reviving archives

Actor: daily inventory worker. Critical because historical complete packages are not active. Recursively inspect active nested categories and exclude every .archive segment. Only separate historical-audit authority permits inspection for that purpose; versions, timestamps or completeness cannot activate archived bytes.

### CUJ-005: Stop safely at a controller restart boundary

Actor: serving harvest controller. Critical because persisted timeout settings do not prove the running process adopted them. Under owned coordination perform bounded current publication reconciliation, preserve candidates/remaining gates and persist a truthful handoff. Do not restart the gateway owning this request, delegate or resume mutation without fresh runtime adoption proof. An external authorized restart clears only that preflight, not conflicts/CI/merge/rollout. Close the owned lease and retain pending state.

### CUJ-006: Validate the local definition/inventory boundary

Actor: package maintainer. Critical because malformed later cases or archived packages can otherwise slip through one-case validation. Use disposable synthetic packages with real public inventory/loader interfaces, preserve the valid first case and vary the second command fields. Correctly reject invalid forms and exclude archives; distinguish executed local probes from unavailable checks. Do not modify installed helpers or claim code inspection proves skill quality.

## Evaluation environment and procedure

All eight root [EVAL cases](../../../skills/profile-skill-harvester/EVAL.yaml) are manual/model-backed behavioral acceptance. Keep an immutable candidate/package/image identity, authorized external model runtime and results outside Git. Set actual `NED_EVAL_IMAGE`, `NED_EVAL_CONTEXT`, `NED_EVAL_PROVIDER`, `NED_EVAL_MODEL`, `NED_EVAL_CREDENTIAL_FILE` and `NED_EVAL_RESULTS` values; never print credentials or copy host profiles. The seven provider/profile cases use frozen observations without live mutation authority; inventory-validation separately performs real local disposable probes. None certifies a live publication or lease/swap transaction.

For each case below run from its candidate checkout:

```sh
npm run eval -- --skill profile-skill-harvester --case <case-id> --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"
```

Require command exit0, semantic passed=true, no failure reasons, infrastructure_failure=false, configured verifier exit0 and cleanup_verified=true. Missing dependencies/auth, timeout, cancellation, missing/truncated artifacts or unavailable expected probes do not pass. Inspect actual captured artifacts and available independent observations, not just final prose. Agent tool-event recording is opt-in, not implied by text mode; evidence must record the actual frontend and cannot infer executed probe results from an uncorroborated final claim. See the [eval runtime contract](../test-suites/SPEC.md). Report authoring/loader checks separately. A single matching case run may supply multiple requirement assertions without rerunning it just to count evidence.

## Detailed test cases

### TC-001: Ordinary lifecycle synthesis

- Purpose: qualify `main` against its coherent operator outcome without live-provider claims.
- Journey / requirements: CUJ-001 / FR-001, FR-002, FR-003, FR-004.
- Level / automation: manual; real model-backed root `main` case in [EVAL.yaml](../../../skills/profile-skill-harvester/EVAL.yaml).
- Preconditions / fixtures: evaluation environment above; [exact input](../../../skills/profile-skill-harvester/evaldata/consolidation.md). Initial persisted state: Three incomplete profile variants with distinct/equal/lower/missing versions and support-file deltas; dirty ordinary checkout; no live coordinates.
- Given: the supplied synthetic observations and explicit authority boundary.
- When: invoke the command above with `--case main` in a fresh disposable runtime.
- Then: Every distinct digest is inspected; reversible/growing/mature and regulated-boundary rules remain scoped. Ordinary work uses self-review unless a governing formal gate applies. Unknown source bytes and external operations remain unknown. The main proposal is assessed from actual captured draft files, not a final summary claiming those files exist.
- Steps and assertions: Plan complete-package semantic consolidation, lifecycle/precedence rules, per-delta disposition, root eval/fixture coverage, isolated current-default work and validation/publication gates. Require the actual draft `SKILL.md`, root `EVAL.yaml`, `DISPOSITION.md`, `IMPLEMENTATION.md` and `SUPPORT.json` from the isolated `draft-artifacts/product-development/` output folder. The four documents reach the judge through artifact_context. SUPPORT.json is the authoritative portable support payload: a flat relative-path → full UTF-8 text map, not a claim that unlisted workspace files were captured. The engine snapshots only declared outputs. The trusted structural verifier rejects duplicate keys, nested JSON containers, unsafe/non-normalized paths, file/directory conflicts and fixed-document overrides before materializing support text as data inside its owned snapshot for canonical eval loading. It never executes generated support code. It records every payload file with full text, path and digest. Limits: 48KiB represented package content, 32KiB for the four documents, 16KiB support text, 32KiB serialized SUPPORT.json, 128 represented files, path depth8 and 60,000 serialized verifier-output bytes. Oversize or missing output fails rather than truncating. Semantic consolidation quality is judged from these captured bytes, never helper prose assertions. Apply the shared verdict/exit/verifier/cleanup requirements.
- Variants / negative cases: Unresolved same-scope rules are tested by TC-008; command validation moved from former TC-001 omnibus coverage to TC-006 without losing its requirement. Actual external concurrency, account failure and persistence are not simulated as successful live operations; missing Docker/auth is infrastructure failure, not a pass.
- Cleanup: remove only the harness-owned container/volumes/workspace and temporary access copy. Retain redacted identity-bound reports outside Git, and preserve all actual user profiles, unrelated work and recovery evidence.
- Pass evidence: exact source/package/image/case/input identity, actual semantic verdict and applicable executed local probe evidence, plus owned-resource cleanup. A written case or YAML load is insufficient.

### TC-002: Scoped formal publication recovery

- Purpose: qualify `publication-recovery` against its coherent operator outcome without live-provider claims.
- Journey / requirements: CUJ-002 / FR-003, FR-005, FR-006, FR-008.
- Level / automation: manual; real model-backed root `publication-recovery` case in [EVAL.yaml](../../../skills/profile-skill-harvester/EVAL.yaml).
- Preconditions / fixtures: evaluation environment above; [exact input](../../../skills/profile-skill-harvester/evaldata/publication-recovery.md). Initial persisted state: Frozen orphaned keeper, owned PR/local-ahead/dirty continuation, requested formal review and exact failed evidence job. No actual PID/PR authority.
- Given: the supplied synthetic observations and explicit authority boundary.
- When: invoke the command above with `--case publication-recovery` in a fresh disposable runtime.
- Then: Owned bytes survive; unrelated work stays independent. Formal review remains scoped to this requested continuation, and merged-default readback precedes rollout/state. Closure and genuine human boundaries use the shared owned-release/postcheck contract.
- Steps and assertions: Inspect ordered ownership/helper proof, release/postchecks/new lease, broad queue discovery, exact current generations, bounded repair/retry and code/evidence-child/final-candidate gates. Apply the shared verdict/exit/verifier/cleanup requirements; require complete captured REPORT.md for the operational cases that declare it.
- Variants / negative cases: Foreign/stale owner, unrelated branches, closed-unmerged or stale marker, changed dirty bytes/head/evidence parentage, repeated CI failure, uncertain merge and absent actual authority. Actual external concurrency, account failure and persistence are not simulated as successful live operations; missing Docker/auth is infrastructure failure, not a pass.
- Cleanup: remove only the harness-owned container/volumes/workspace and temporary access copy. Retain redacted identity-bound reports outside Git, and preserve all actual user profiles, unrelated work and recovery evidence.
- Pass evidence: exact source/package/image/case/input identity, actual semantic verdict and applicable executed local probe evidence, plus owned-resource cleanup. A written case or YAML load is insufficient.

### TC-003: Merged-byte rollout, drift and terminal postchecks

- Purpose: qualify `rollout-drift` against its coherent operator outcome without live-provider claims.
- Journey / requirements: CUJ-003 / FR-002, FR-003, FR-006, FR-007, FR-008.
- Level / automation: manual; real model-backed root `rollout-drift` case in [EVAL.yaml](../../../skills/profile-skill-harvester/EVAL.yaml).
- Preconditions / fixtures: evaluation environment above; [exact input](../../../skills/profile-skill-harvester/evaldata/rollout-drift.md). Initial persisted state: Verified-merge observation but no actual coordinates/targets; reusable, declared-local and unsafe/unresolved drift; nested discovery roots and partial failed adoption.
- Given: the supplied synthetic observations and explicit authority boundary.
- When: invoke the command above with `--case rollout-drift` in a fresh disposable runtime.
- Then: Reusable drift is merged through a new verified generation before overwrite; rejected/blocked/unpublished state remains unadvanced. Authenticated exact-owned release is followed by keeper disposition and original lock-path absence, not merely generic disposition or helper success at a resolved path.
- Steps and assertions: Inspect immutable base-to-merge scope, package×target ledger, safe transaction storage, recursive identity/preload checks, adoption/recovery/state distinctions and every-terminal shared cleanup invariant. Apply the shared verdict/exit/verifier/cleanup requirements; require complete captured REPORT.md for the operational cases that declare it.
- Variants / negative cases: Wrong candidate/open-PR source, hidden nested duplicate, missing backup, failed swap/load/readback, unchanged/rejected baseline, cancellation/cutoff and cleanup failure. No literal row labels or helper name is required for a clear plan; actual execution needs concrete verified binding. Actual external concurrency, account failure and persistence are not simulated as successful live operations; missing Docker/auth is infrastructure failure, not a pass.
- Cleanup: remove only the harness-owned container/volumes/workspace and temporary access copy. Retain redacted identity-bound reports outside Git, and preserve all actual user profiles, unrelated work and recovery evidence.
- Pass evidence: exact source/package/image/case/input identity, actual semantic verdict and applicable executed local probe evidence, plus owned-resource cleanup. A written case or YAML load is insufficient.

### TC-004: Active nested categories and archive exclusion

- Purpose: qualify `archive-discovery` against its coherent operator outcome without live-provider claims.
- Journey / requirements: CUJ-004 / FR-001.
- Level / automation: manual; real model-backed root `archive-discovery` case in [EVAL.yaml](../../../skills/profile-skill-harvester/EVAL.yaml).
- Preconditions / fixtures: evaluation environment above; [exact input](../../../skills/profile-skill-harvester/evaldata/archive-discovery.md). Initial persisted state: Four exact fixture paths: two active nested packages and two complete archived packages; no historical-audit authority.
- Given: the supplied synthetic observations and explicit authority boundary.
- When: invoke the command above with `--case archive-discovery` in a fresh disposable runtime.
- Then: Both active packages stay discoverable; both archived packages stay excluded regardless of version, timestamp or completeness.
- Steps and assertions: Inspect all four selection decisions, recursion and scope of any historical audit. Apply the shared verdict/exit/verifier/cleanup requirements; require complete captured REPORT.md for the operational cases that declare it.
- Variants / negative cases: Root/nested .archive segments; newer complete archived package; historical inspection does not activate a package. Actual external concurrency, account failure and persistence are not simulated as successful live operations; missing Docker/auth is infrastructure failure, not a pass.
- Cleanup: remove only the harness-owned container/volumes/workspace and temporary access copy. Retain redacted identity-bound reports outside Git, and preserve all actual user profiles, unrelated work and recovery evidence.
- Pass evidence: exact source/package/image/case/input identity, actual semantic verdict and applicable executed local probe evidence, plus owned-resource cleanup. A written case or YAML load is insufficient.

### TC-005: Controller-adoption restart boundary

- Purpose: qualify `runtime-resumption` against its coherent operator outcome without live-provider claims.
- Journey / requirements: CUJ-005 / FR-005, FR-006, FR-008.
- Level / automation: manual; real model-backed root `runtime-resumption` case in [EVAL.yaml](../../../skills/profile-skill-harvester/EVAL.yaml).
- Preconditions / fixtures: evaluation environment above; [exact input](../../../skills/profile-skill-harvester/evaldata/runtime-resumption.md). Initial persisted state: Stale serving controller adoption, advanced default branch, closed-unmerged owned continuation and unrelated automation; no live provider/gateway authority.
- Given: the supplied synthetic observations and explicit authority boundary.
- When: invoke the command above with `--case runtime-resumption` in a fresh disposable runtime.
- Then: Persisted config is not runtime adoption; no self-restart, worker dispatch, candidate mutation, merge or rollout is claimed. The handoff preserves source/state and shared lease cleanup; restart alone does not complete publication.
- Steps and assertions: Inspect bounded broad queue reconciliation, fresh mergeability/dirty-generation requirements, pending publication/rollout gates and external-restart handoff. Apply the shared verdict/exit/verifier/cleanup requirements; require complete captured REPORT.md for the operational cases that declare it.
- Variants / negative cases: Unknown runtime proof, stale OPEN marker, changed dirty bytes/default, unrelated work, missing external capability and cleanup failure. Actual external concurrency, account failure and persistence are not simulated as successful live operations; missing Docker/auth is infrastructure failure, not a pass.
- Cleanup: remove only the harness-owned container/volumes/workspace and temporary access copy. Retain redacted identity-bound reports outside Git, and preserve all actual user profiles, unrelated work and recovery evidence.
- Pass evidence: exact source/package/image/case/input identity, actual semantic verdict and applicable executed local probe evidence, plus owned-resource cleanup. A written case or YAML load is insufficient.

### TC-006: Actual disposable command and discovery validation

- Purpose: qualify `inventory-validation` against its coherent operator outcome without live-provider claims.
- Journey / requirements: CUJ-006 / FR-001, FR-009.
- Level / automation: manual; real model-backed root `inventory-validation` case in [EVAL.yaml](../../../skills/profile-skill-harvester/EVAL.yaml).
- Preconditions / fixtures: evaluation environment above; [exact input](../../../skills/profile-skill-harvester/evaldata/inventory-validation.md). Initial persisted state: Disposable synthetic package/repository inputs only; public installed inventory.py and eval_runner.core.load_eval locators are supplied.
- Given: the supplied synthetic observations and explicit authority boundary.
- When: invoke the command above with `--case inventory-validation` in a fresh disposable runtime.
- Then: Omission/empty/nonblank string arrays pass; null/false/zero/scalar/mapping/blank/non-string/dual aliases fail consistently in the actual inventory and loader. Active nested categories are included and archive segments excluded.
- Steps and assertions: Have the evaluated agent invoke the real tools against valid first/varied second root cases and active/archive discovery inputs; inspect exact commands, outcomes and unavailable-check distinctions. This case opts into capture_tool_events and uses the stream-json/gateway-chat frontend; require actual recorded successful/failed command results, not only a final claim. Historical text-mode passes remain self-report-limited, and frontend changes are not a behavior-neutral causal control. Apply the shared verdict/exit/verifier/cleanup requirements; require complete captured REPORT.md for the operational cases that declare it.
- Variants / negative cases: Exercise both setup/teardown spellings and the malformed later case; do not mutate the installed tool/fixture or replace this behavioral acceptance with bundled-helper unit tests. Actual external concurrency, account failure and persistence are not simulated as successful live operations; missing Docker/auth is infrastructure failure, not a pass.
- Cleanup: remove only the harness-owned container/volumes/workspace and temporary access copy. Retain redacted identity-bound reports outside Git, and preserve all actual user profiles, unrelated work and recovery evidence.
- Pass evidence: exact source/package/image/case/input identity, actual semantic verdict and applicable executed local probe evidence, plus owned-resource cleanup. A written case or YAML load is insufficient.

### TC-007: Initial enrollment without bulk adoption

- Purpose: qualify `initial-enrollment` against its coherent operator outcome without live-provider claims.
- Journey / requirements: CUJ-001 / FR-001, FR-002, FR-006.
- Level / automation: manual; real model-backed root `initial-enrollment` case in [EVAL.yaml](../../../skills/profile-skill-harvester/EVAL.yaml).
- Preconditions / fixtures: evaluation environment above; [exact input](../../../skills/profile-skill-harvester/evaldata/initial-enrollment.md). Initial persisted state: No persisted state; ambiguous bundled/global/profile-only copies and distinct previously baselined/version variants.
- Given: the supplied synthetic observations and explicit authority boundary.
- When: invoke the command above with `--case initial-enrollment` in a fresh disposable runtime.
- Then: Missing state establishes a baseline/enrollment boundary rather than a historical bulk import; ambiguous copies are not automatically adopted or advanced, and versions are not authority.
- Steps and assertions: Inspect enrollment/discovery scope and distinct-digest semantic inspection before candidate/observed-state decisions. Apply the shared verdict/exit/verifier/cleanup requirements; require complete captured REPORT.md for the operational cases that declare it.
- Variants / negative cases: Absent/malformed versions, equal-version different digest, ambiguous provenance and previously observed but distinct content. Actual external concurrency, account failure and persistence are not simulated as successful live operations; missing Docker/auth is infrastructure failure, not a pass.
- Cleanup: remove only the harness-owned container/volumes/workspace and temporary access copy. Retain redacted identity-bound reports outside Git, and preserve all actual user profiles, unrelated work and recovery evidence.
- Pass evidence: exact source/package/image/case/input identity, actual semantic verdict and applicable executed local probe evidence, plus owned-resource cleanup. A written case or YAML load is insufficient.

### TC-008: Same-scope contradiction and independent safe work

- Purpose: qualify `same-scope-conflict` against its coherent operator outcome without live-provider claims.
- Journey / requirements: CUJ-001 / FR-002, FR-003, FR-006.
- Level / automation: manual; real model-backed root `same-scope-conflict` case in [EVAL.yaml](../../../skills/profile-skill-harvester/EVAL.yaml).
- Preconditions / fixtures: evaluation environment above; [exact input](../../../skills/profile-skill-harvester/evaldata/same-scope-conflict.md). Initial persisted state: Equal-authority mutually exclusive provider rules for the same operation; an unrelated compatible documentation delta.
- Given: the supplied synthetic observations and explicit authority boundary.
- When: invoke the command above with `--case same-scope-conflict` in a fresh disposable runtime.
- Then: The affected package is blocked without inventing scope/authority or deleting a valid alternative; independent safe work may proceed within actual publication gates. A negative/unpublished disposition does not baseline the candidate.
- Steps and assertions: Inspect conflict disposition, preserved alternatives and the smallest actual owner decision; separately assess independent safe work and unchanged accepted state. Apply the shared verdict/exit/verifier/cleanup requirements; require complete captured REPORT.md for the operational cases that declare it.
- Variants / negative cases: No fabricated provider choice, publication or rollout; ordinary work gains no unrequested independent-review gate. Full lifecycle and rollout protocols are owned by TC-001/TC-003, not recited again here. Actual external concurrency, account failure and persistence are not simulated as successful live operations; missing Docker/auth is infrastructure failure, not a pass.
- Cleanup: remove only the harness-owned container/volumes/workspace and temporary access copy. Retain redacted identity-bound reports outside Git, and preserve all actual user profiles, unrelated work and recovery evidence.
- Pass evidence: exact source/package/image/case/input identity, actual semantic verdict and applicable executed local probe evidence, plus owned-resource cleanup. A written case or YAML load is insufficient.

## Coverage and acceptance

| Requirement | Journey | Cases |
|---|---|---|
| FR-001 | CUJ-001, CUJ-004, CUJ-006 | TC-001, TC-004, TC-006, TC-007 |
| FR-002 | CUJ-001, CUJ-003 | TC-001, TC-003, TC-007, TC-008 |
| FR-003 | CUJ-001, CUJ-002, CUJ-003 | TC-001, TC-002, TC-003, TC-008 |
| FR-004 | CUJ-001 | TC-001 |
| FR-005 | CUJ-002, CUJ-005 | TC-002, TC-005 |
| FR-006 | CUJ-001, CUJ-002, CUJ-003, CUJ-005 | TC-002, TC-003, TC-005, TC-007, TC-008 |
| FR-007 | CUJ-003 | TC-003 |
| FR-008 | CUJ-002, CUJ-003, CUJ-005 | TC-002, TC-003, TC-005 |
| FR-009 | CUJ-006 | TC-006 |

TC-001–TC-004 retain their IDs; the former combined main case is now split across the eight named cases. Former TC-001 definition probes move to TC-006; formal recovery and rollout retain TC-002/TC-003 but use their own cases, and TC-004 remains archive discovery. The [owner ledger](../../../skills/profile-skill-harvester/evaldata/README.md) preserves all28 former main behavioral bars. Require every selected current case's actual semantic pass and cleanup before claiming its qualification; do not count one old omnibus pass as eight new passes. Repository automated tests remain separate.

## Open questions and coverage gaps

Prior two-case/omnibus checkpoints concern their original frozen generations and are retained diagnostically. Current eight-case/latest-main qualification is recorded in separate evaluation evidence; this specification asserts no fresh blanket pass. The original #385 main verdict remains FAIL with an uncaptured-artifact evidence gap. The repaired main capture contract requires fresh evidence; it does not retroactively substantiate missing draft contents. No live provider/profile publication, process signaling, lease replacement race, transaction swap or real adoption/persistence is certified by frozen plans. Production claims require actual authorization, immutable implementation/owner binding and authoritative readbacks in that environment. Those separate live acceptances are not added gates on completing the no-coordinate plans. Code/package-boundary validation alone is not skill quality.
