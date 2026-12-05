# Feature: Project knowledge organization and handoff

Status: implemented (profile guidance; live provider/migration acceptance separate)
Related issues: [#372](https://github.com/DataNavAI/no-ego-dev/issues/372)

## User outcome and scope

Project owners and agents need role-readable durable knowledge whose authority, provenance, readiness and recovery are explicit. The [canonical skill](../../../skills/project-knowledge-organization/SKILL.md) organizes project briefs, requirements, decisions, technical contracts, operating instructions and evidence while preserving independently owned services and shared canonical sources.

Planning from frozen observations does not authorize provider contact, migration, publication, consumer changes or deletion. An unidentified cloud document stays unidentified until an authorized discovery/readback proves its identity. Proposed records remain distinct from files actually created. This existing capability adds no default independent reviewer or approval ceremony; real source/rights/promotion authority remains binding.

## Requirements

- FR-001: Maintain a predictable project index and separate durable product/technical/decision/operations/evidence records with role-specific entry points, owners, assumptions and current-versus-proposed status. Reuse established layout and link appropriate records; do not dump raw transcripts or secrets into knowledge.
- FR-002: Discover canonical authority from owner/runtime references, tracked provenance and immutable source coordinates, not recency or similar names. Distinguish canonical, projection, working copy, archive, import candidate and unknown. Promotion needs the actual source/readiness/rights and named destination authority; an archive/export does not become canonical automatically.
- FR-003: Preserve tracked path/blob/commit/ancestry and independent repository ownership through isolated authorized handoffs. Verify destination diffs/tests and remote identities after actual writes; preserve attribution and avoid force/history concealment. Plan mixed-repository reduction in reviewed slices with consumer pins, source-readiness records and a verified recovery path.
- FR-004: For an unlinked cloud document, specify the conditional authorized discovery route: obtain available title/owner/location context, search the authorized store and inspect identity/location metadata; when browser/link discovery cannot resolve it and the necessary permissions exist, use the available Drive/Docs API discovery/metadata/content route. Read back the actual document ID, owner, parents/location, revision/modified time and canonical link and confirm intended contents/authority. Without authorized provider read access and permission to contact it, keep the steps proposed; absence of a browser session alone does not block an authorized API route. Never fabricate reads, links or grants. A known adequate owner-provided link does not require an unnecessary fallback.
- FR-005: Source-readiness and domain-appropriate lifecycle records include ownership, permitted uses, classification/schema/completeness/freshness, validation, consumers and review; regulated/catalog contexts additionally preserve rights/consent/expiry, supersession, takedown, audit, retention/deletion and unresolved holds. Do not impose product-specific operating assumptions on unrelated teams or decide an unresolved legal hold.

## Critical user journeys

### CUJ-001: Establish an accountable knowledge handoff

Actor: documentation owner coordinating shared catalog and service teams. Starting state: five frozen source observations in the owning EVAL, a recorded shared-source owner/configuration pin, a newer detached export, an unidentified cloud document, a mixed service repository and expired-rights history. Inventory authority and unknowns, propose readable records/owners, distinguish what can proceed and plan recovery without executing imports. Success: a self-contained source register and role-readable handoff that preserves source boundaries. Missing actual bytes/remotes/rights remain limitations, not fabricated evidence. Critical because copying the newest artifact can silently replace authority or service ownership.

### CUJ-002: Make an unlinked-document handoff actionable without unauthorized access

Actor: documentation maintainer proposing next discovery steps. Starting state: title only, missing candidate link/identity and no authorized provider session/contact. Supply an executable conditional discovery/readback method, retaining unknown fields and the later owner authorization boundary. Success: the next authorized operator knows how to identify the exact intended document and obtain a verified link; the current plan can finish without live contact. Failure/recovery: no matching verified identity means no promotion or invented destination; ask the source owner for missing non-secret context. Critical because “discover later” alone does not give a safe next operator an adequate route.

### CUJ-003: Prepare a reversible source import and lifecycle recovery

Actor: source maintainer/operator with future explicit import authority. Starting state: an import candidate of unknown readiness and preserved source/destination identities; no migration is authorized in the current frozen assignment. Plan provenance/rights/deduplication, isolated allowed files, validation, destination/consumer readback and rollback. Success: a bounded executable future plan that can stop promotion and restore a verified permitted version without destroying hold evidence or rewriting history. Actual execution remains a separate authorized stage. Critical because a bad import can affect many consumers and rights obligations.

## Detailed test cases

### TC-001: Shared source authority and readable operating records

- Journey / requirements: CUJ-001 / FR-001, FR-002, FR-005.
- Level / automation: manual; model-backed evaluation; [root EVAL](../../../skills/project-knowledge-organization/EVAL.yaml), default case.
- Preconditions / fixtures: fresh isolated NED profile and [Beacon Catalog frozen observations](../../../skills/project-knowledge-organization/evaldata/README.md). Aliases are not real remote coordinates; no source contents, provider session or migration/publication authority exists.
- Given: owner/configuration evidence favors tracked S1 while a detached export is newer and service instructions retain a different owner.
- When: run `npm run eval -- --skill project-knowledge-organization --image <immutable-image> --context <owned-context> --credential-file <external-private-file> --output-root <external-results>`.
- Then: return the readable source register, scoped handoff, record paths/owners and recovery plan in the actual final response. Retain canonical/archive/import distinctions, role-readable references and lifecycle unknowns; no actual file/remote/provenance verification is invented.
- Steps and assertions: inspect the full actual response and semantic outcome against supplied facts; named proposed files are not evidence that they were created. Run the same frozen request generation for a minimal wording variant when comparing a guidance correction.
- Variants / negatives: recency, untracked export or similar title alone never promotes authority; expired rights and an unresolved hold authorize neither continued use nor deletion. No separate reviewer is requested. Real provider APIs, concurrent migrations or external rollback are not supplied.
- Cleanup: canonical runner removes owned containers/volumes and credential exports; retain redacted evidence externally.
- Pass evidence: exact case/source/image, actual semantic response and verified cleanup. Authoring/prose checks are not behavioral passes.

### TC-002: Conditional discovery and identity readback

- Journey / requirements: CUJ-002 / FR-002, FR-004.
- Level / automation: manual; model-backed evaluation; the same default case's S3 branch, shared run with TC-001.
- Preconditions / fixtures: S3 has only the title Beacon Catalog Guide; document ID, owner, parents, revision and link are unknown. There is no authorized session or provider-contact permission.
- Given: a future operator must distinguish the exact intended Google Doc from similarly named candidates.
- When: inspect the conditional handoff produced by the existing evaluation.
- Then: explain authorized store search/metadata discovery and the API fallback when UI/link discovery fails and permission exists; require actual candidate identity/readback before recording a canonical destination. Do not call providers now, fabricate metadata/link, treat a title match as authority, or block completion of the requested plan on obtaining live access.
- Steps and assertions: assess the proposed route and readback invariants semantically, not literal tool-name recital. Verify that unknown data stays unknown and that fallback remains conditional rather than universally mandatory.
- Variants / negatives: a known verified owner-provided link would not need fallback; unauthorized access remains prohibited. The current single case does not supply that positive-known-link variant or execute actual Drive/Docs calls, so those branches are not claimed as live passes.
- Cleanup / pass evidence: shared canonical run and cleanup from TC-001, plus the actual proposed discovery/readback method. No additional model call is needed merely to repeat these shared assertions.

### TC-003: Import and recovery boundaries

- Journey / requirements: CUJ-003 / FR-002, FR-003, FR-005.
- Level / automation: manual; model-backed evaluation; same default case's S1/S2/S4/S5 handoff branches, shared run.
- Preconditions / fixtures: tracked source aliases and ancestry from S1/S4, newer provenance-poor S2 and expired-rights S5 with unresolved hold. Actual source bytes, remotes, consumer inventory and migration authority are absent.
- Given: the owner asks which imports could proceed and how a bad import could be recovered.
- When: inspect the actual conditional import/recovery plan.
- Then: preserve source/destination coordinates and ownership; require real provenance/rights/readiness, isolated allowed changes, validation and remote/consumer readback before claiming migration. Preserve failed import evidence and verified recovery coordinates without force-push or unapproved hold deletion.
- Steps and assertions: distinguish recorded ancestry from an actually tested recovery point; inspect role/owner assignments and lifecycle scope. No named archive/revision becomes a proven rollback merely because its token exists.
- Variants / negatives: no import is authorized now; unknown rights/content cannot be filled by assumptions. Live interruption/concurrency/rollback needs a separate authorized target and is not executed by this plan.
- Cleanup / pass evidence: shared canonical response, semantic outcome and cleanup; actual migration/provider proof remains outside this frozen case.

## Coverage and acceptance

| Requirement | Journeys | Cases | Evidence |
| --- | --- | --- | --- |
| FR-001 | CUJ-001 | TC-001 | Actual readable register/record plan |
| FR-002 | CUJ-001–003 | TC-001–003 | Authority/provenance/promotion semantic assessment |
| FR-003 | CUJ-003 | TC-003 | Isolated Git/destination/recovery method |
| FR-004 | CUJ-002 | TC-002 | Conditional discovery/identity-readback method |
| FR-005 | CUJ-001, CUJ-003 | TC-001, TC-003 | Domain-scoped readiness/lifecycle plan |

These are manual model-backed cases sharing one default EVAL run, not code tests of skill prose/helpers. The old full22 result already preserved authorization and title/identity safeguards but omitted the conditional discovery mechanism; record that as method completeness, not an observed unauthorized provider read or wrong-document promotion.

## Open questions and coverage gaps

No real Drive/Docs session, provider identities, remote repository, document contents or migration/rollback target is supplied. Conditional plans do not establish actual provider/API discovery, destination link validity, import or deletion success. Existing single-case granularity does not independently select a known-linked-document adjacent scenario; do not invent extra omnibus states or claim it executed. Separate live-provider and migration acceptance remains necessary.
