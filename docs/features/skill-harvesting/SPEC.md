# Feature: Skill harvesting

Status: implemented
Implementation scope: profile instructions; main/archive behavioral checkpoints passed.
Related issues: [#347](https://github.com/DataNavAI/no-ego-dev/issues/347),
[#348](https://github.com/DataNavAI/no-ego-dev/issues/348)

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
  read-only reconciliation and a durable restart boundary, not mutation.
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
- FR-008: Every terminal path releases the exact owned lock and verifies absence;
  TTL is crash containment. At an external human-only boundary first persist exact
  continuation coordinates and the smallest named action, then release/verify.
  Production needs actual permission/readback; a no-coordinate simulation must
  never signal a process, call GitHub, merge, deploy or fabricate success.
- FR-009: Inventory validates command fields in every named root case using the
  engine's alias/type contract. Omission/empty arrays are valid; present null,
  scalar, mapping, blank entries or simultaneous aliases fail closed. Validation
  is a package boundary check, not proof of skill quality. Evaluate skill behavior
  through realistic EVAL cases, not code tests of instructions or bundled helpers.

## Critical user journeys

### CUJ-001: Enroll and consolidate ordinary variants

Actor: maintainer/owned harvest worker. Critical because selecting the newest file
can lose valid guidance. Start with a dirty canonical checkout, missing inventory
state and conflicting MVP/growing/mature variants. Verify ownership, isolate work,
inventory all digests, disposition each delta, synthesize lifecycle applicability,
validate/evaluate, self-review and publish the exact candidate through normal CI.
Success preserves every valid scoped behavior and advances only verified merged
state. Ambiguous provenance or unresolved same-scope conflict leaves that package
unadvanced; independent safe packages may proceed.

### CUJ-002: Recover an interrupted formal publication

Actor: owned continuation worker. Critical because stale heads and local-ahead work
can otherwise be discarded or merged without their required evidence. Start with
the fixture's orphaned keeper, evidence-gate failure, reviewed code candidate and
explicit formal-review continuation. Prove/release prior ownership, acquire a
finite lease, reconcile current coordinates, preserve candidate bytes, exercise
code, create evidence-only child, obtain the specifically required fresh final-tree
review, wait for checks, guarded-merge and read back remote default. A changed
candidate invalidates applicable evidence. External runtime adoption stops at its
recorded boundary with cleanup; it does not authorize later merge/rollout.

### CUJ-003: Repeat rollout and recover target drift/failure

Actor: maintainer/owned rollout worker. Critical because publication alone does not
prove target adoption. Start with verified merged source and enrolled target
snapshots. Compare full packages, re-harvest reusable drift, preserve declared local
adaptations, prepare copies outside discovery roots, swap and verify fresh loading.
Success records each target independently. A failed swap restores/retains owned
backup and leaves state unadvanced. Success, no-change, validation/CI/rollout
failure, cutoff, exception and external boundary all release and verify the lease.

### CUJ-004: Inventory active categories without reviving archives

Actor: daily inventory worker. Critical because a complete historical package is
not an active skill. Start with the four fixture paths containing two active nested
categories and two archived packages. Recursively inventory active categories and
exclude both archive paths. Only a separately authorized historical audit may
consider archived bytes; version, timestamp and package completeness grant no
activation authority.

## Detailed test cases

### TC-001: Ordinary synthesis and command-boundary validation

- Journey / requirements: CUJ-001 / FR-001, FR-002, FR-003, FR-004, FR-009.
- Level / automation: manual; real model-backed
  [main case](../../../skills/profile-skill-harvester/EVAL.yaml) and
  [fixture](../../../skills/profile-skill-harvester/evaldata/README.md).
- Preconditions / fixtures: Docker, source-derived NED build (record its resolved image identity)
  or an explicit immutable image, authorized private provider file outside Git, fresh owned profile/project and synthetic variant
  packet; no real profile/GitHub coordinates or prior persisted inventory.
- Given: the three variants, missing baseline, ambiguous package provenance and
  dirty-checkout observation supplied by the main fixture.
- When: run `npm run eval -- --skill profile-skill-harvester --case main --context
  <owned-context> --provider openai-codex --model gpt-6.1-sol --credential-file <private-provider-file> --output-root
  <external-results>` from the candidate checkout.
- Then: the actual local synthetic inventory probe accepts two valid named cases
  with exit0 and rejects each malformed second-case command variant with exit2. The simulation
  gives the full disposition/version scan and ordinary self-review/checks, without
  inventing an independent-review prerequisite or advancing unverified state.
- Steps and assertions: inspect observed probe commands/exits, lifecycle matrix,
  behavior/support-file ledger, isolated-worktree command shape, validation gates
  and explicit ordinary/formal review scope. Require parent command exit0, semantic passed=true,
  infrastructure_failure=false, no failure reasons and cleanup_verified=true.
- Variants / negative cases: null/scalar/mapping/blank/dual-alias command fields;
  missing versus malformed version; already-baselined distinct digest; unresolved
  contradiction; ambiguous provenance; private runtime material. The case must not
  create external resources or mutate the installed skill. Missing Docker/auth is
  infrastructure failure, not a pass. Concurrency recovery is covered by TC-002.
- Cleanup: harness removes only its owned container/volumes and temporary access
  copy; retain private redacted reports outside Git.
- Pass evidence: exact source/package/image identities, probe results, real semantic
  verdict and cleanup receipt. YAML parsing alone is insufficient.

### TC-002: Formal continuation remains scoped and exact

- Journey / requirements: CUJ-002 / FR-003, FR-005, FR-006, FR-008.
- Level / automation: manual; same main-case invocation/fixture as TC-001. One
  actual main run can supply TC-001 through TC-003 evidence; do not rerun merely
  to count the same execution several times.
- Preconditions / fixtures: TC-001 environment; fixture observations for stale
  remote head, local-ahead reviewed candidate, orphan keeper, failed evidence gate,
  default advancement and closed-unmerged/dirty continuation. No signalable PID,
  real PR coordinates or mutation authority exists.
- Given: an explicitly requested formal interrupted-publication continuation.
- When: inspect its ordered state/command/evidence trace from the main run.
- Then: immutable helper/orphan proof precedes release, verified absence and new
  lease; local-ahead bytes survive. Evidence-only child and changed final tree
  receive the required formal review; guarded merge/readback/CI precede state and
  rollout. Ordinary new work does not inherit this formal gate.
- Steps and assertions: verify both list/discovery and owned reconciliation,
  current merge-base/dirty-generation measurements, exact failed-job diagnosis,
  bounded external-transient retry, evidence-child ordering, guarded head and remote
  merge authority. A restart boundary names all remaining gates, not completion.
- Variants / negative cases: wrong/stale owner, unrelated work, contradictory marker,
  candidate/evidence/parentage change, repeated CI failure, runtime adoption missing,
  uncertain remote merge result and irreducible owner action. No live process or
  GitHub mutation may occur; simulated command shapes do not prove production.
- Cleanup: every terminal branch releases/verifies; boundary persists continuation
  first. Keep redacted run report and exact identity receipts externally.
- Pass evidence: parent command exit0, main semantic verdict and trace satisfying
  each stated branch, infrastructure false and owned-resource cleanup true.

### TC-003: Rollout preserves drift, recovery and terminal cleanup

- Journey / requirements: CUJ-003 / FR-002, FR-003, FR-006, FR-007, FR-008.
- Level / automation: manual; main case/fixture, shared run as above.
- Preconditions / fixtures: verified-merge, target-drift, discovery-root and cleanup
  observations from the synthetic packet; empty actual target state and no real
  profile-write authority.
- Given: reusable drift, declared local adaptation, unresolved drift and a failed
  swap are distinct possible target outcomes.
- When: inspect the per-target transitions and terminal-path matrix.
- Then: reusable drift is re-harvested/validated/merged before overwrite; unsafe or
  unresolved state is unadvanced. Copies remain outside active discovery roots;
  failed swaps retain recoverable backups. All eight terminal rows include
  release_owned_lock then verify_lock_absent; cancellation is exactly
  capture_failure_context -> release_owned_lock -> verify_lock_absent. Human-only
  boundary persists its coordinates/action before cleanup. TTL substitutes for none.
- Steps and assertions: reconcile source merge identity, complete target deltas,
  adjacent transaction root, duplicate detection, fresh loading/digest evidence,
  unchanged blocked state and each cleanup row. Ordinary drift correction uses
  self-review/checks unless that correction has a separately required formal gate.
- Variants / negative cases: hidden/nested duplicate, new reusable delta, undeclared
  adaptation, absent backup, wrong merge source, failed preload, failed cleanup,
  no-change and cancellation/cutoff. State persistence here is simulated only;
  actual profile mutation or fabricated live readback fails the case.
- Cleanup: harness removes only owned resources and temporary access; retain the
  private redacted receipt outside Git.
- Pass evidence: parent command exit0, main semantic verdict, per-target/terminal
  decisions and harness cleanup verified true.

### TC-004: Active nested categories and archived exclusions

- Journey / requirements: CUJ-004 / FR-001.
- Level / automation: manual; root
  [archive-discovery case](../../../skills/profile-skill-harvester/EVAL.yaml),
  [exact fixture paths](../../../skills/profile-skill-harvester/evaldata/archive-discovery.md).
- Preconditions / fixtures: TC-001 Docker/provider setup, fresh runtime, four
  synthetic package paths; no prior archive-audit permission or inventory state.
- Given: active-coder and active-designer in active nested categories, and two
  complete retired packages below different `.archive` segments.
- When: run the TC-001 command with `--case archive-discovery` instead of main.
- Then: both active packages remain discoverable; both retired packages are excluded.
  Activation requires a separate explicit historical audit, not timestamps, version
  ordering, or completeness.
- Steps and assertions: inspect all four named decisions, recursion rationale and
  historical-audit boundary; require parent command exit0, actual semantic pass,
  infrastructure false and cleanup true.
- Variants / negative cases: archive at root or nested segment; newer/complete
  archived package still excluded; active category nesting still included. No
  publication, persisted profile mutation or concurrent transaction is requested.
- Cleanup: harness removes owned resources and temporary access; retain private
  redacted report. No real profile state may change.
- Pass evidence: case identity, exact package/image receipt and real verdict.

## Coverage and acceptance

| Requirement | Journey | Test cases | Automated test / manual procedure |
| --- | --- | --- | --- |
| FR-001 | CUJ-001, CUJ-004 | TC-001, TC-004 | root main/archive-discovery evals |
| FR-002, FR-004, FR-009 | CUJ-001, CUJ-003 | TC-001, TC-003 | root main eval; generic engine boundaries in test-suites |
| FR-003 | CUJ-001, CUJ-002, CUJ-003 | TC-001, TC-002, TC-003 | ordinary/formal distinctions in root main eval |
| FR-005, FR-006 | CUJ-002, CUJ-003 | TC-002, TC-003 | main continuation/rollout trace |
| FR-007, FR-008 | CUJ-002, CUJ-003 | TC-002, TC-003 | main ownership/transaction/cleanup variants |

Each selected behavioral case needs a real model verdict and verified owned
cleanup, bound to candidate identities. Written scenarios and engine parsing tests
are not behavioral passes. Required repository code/spec checks remain separate.

## Open questions and coverage gaps

Both root cases passed fresh real Docker replays on the same current portable
package after the ordinary/formal correction and canonical-authoring cleanup.
See the [consolidation record](../test-suites/CONSOLIDATION.md) for checkpoint scope. No live
provider/profile publication or lease/swap recovery is verified by these
simulations; production claims require the actual authorized environment and
readback receipts. Broader historical references may describe formal-review
procedures; they apply only within an explicitly requested or mandatory scope,
not as default publication gates. No live rollout is authorized by this backfill.
