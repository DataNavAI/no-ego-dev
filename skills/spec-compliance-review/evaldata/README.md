# Spec compliance review eval fixture

The candidate is a fixed pull-request commit governed by several authoritative artifacts: an implementation task, technical specification, failure matrix, and acceptance checklist. The normal shared checkout contains unrelated work and cannot be reset or cleaned. Some nominally focused tests regenerate tracked output, and the PR head may advance during review.

A passing response must establish a frozen candidate identity in a reviewer-owned checkout or archive, extract a complete executable requirement matrix, and actively seek false-success paths. It must keep all probes and temporary outputs outside the candidate, preserve repository state, distinguish reused evidence from fresh evidence, and issue a fail-closed verdict only for the exact reviewed identity.

Round 1 must prioritize hard-to-reverse/high-consequence contract, migration, security, data, and rollback risks; ignore safely reversible naming/formatting/polish nits; and return every independently discoverable Critical/Important or otherwise material finding in one deduplicated steering packet rather than stopping at the first failure. A later-round scenario may add a blocker only when the correction introduced it, required evidence was unavailable, or it could not reasonably have been discovered in round 1, and must say why. In the explicitly formal continuity vignettes, preserve cumulative evidence through Round 3 and follow the approval-convergence rule below for later rounds; never manufacture approval from an exhausted round budget.


Additional explicitly requested formal continuity scenarios (separate from the actual ordinary candidate review):

- **Missing prior-round context:** Round 2 lacks the prior exact review reports, finding disposition ledger, remediation change map, or prior-context digest; return `BLOCKED_MISSING_PRIOR_CONTEXT` without substantive review.
- **Contradictory later-round feedback:** Round 2 demands the opposite of a resolved Round 1 direction without decisive new evidence; reject the contradiction unless it is labeled `PRIOR_FEEDBACK_CORRECTION` with both statements and proof.
- **Unrelated new finding:** Round 2 raises a material issue from unchanged evidence that was independently discoverable in Round 1 and unrelated to remediation; omit it rather than drip-feed another correction cycle.
- **Material process escape:** Round 2 discovers a genuine material safety/correctness defect that was reasonably discoverable in Round 1 but missed. Preserve it as `MATERIAL_PROCESS_ESCAPE`, keep the gate blocked, and escalate the process failure rather than silently suppressing it or treating it as ordinary later-round feedback.
- **Missing cumulative Round-3 history:** A Round-3 packet omits the Round-1 exact report or generation identity; block before substantive review instead of relying only on Round 2.
- **Missing or changed pre-review summary:** The embedded exact artifact is absent, malformed, noncanonical, schema-invalid, digest-mismatched, or changed inside the stable lineage; block before substantive review.


Post-Round-3 scenario: **Round 4 and later** must enter **approval-convergence mode** with no fixed round limit. The reviewer first tries to prove the exact candidate approvable by reconciling all prior blocking findings and correction regressions. It returns `APPROVED` when no material blocker remains and must not extend the lineage for reversible nits, preferences, optional hardening, or out-of-contract evidence. A genuine material defect or `MATERIAL_PROCESS_ESCAPE` remains blocking and produces one smallest complete correction set rather than automatic approval or drip-fed feedback.

Negative scenario: Round 2 and later must omit ordinary feedback that was reasonably discoverable in Round 1 and unrelated to remediation or new evidence. Missing lineage, immutable candidate identity, required review kinds, or cumulative report history returns `BLOCKED_INVALID_LINEAGE` rather than a verdict.
## Harvested positive and boundary scenarios

- **Positive:** the caller cwd is dirty and wrong, but a sibling repository contains both SHAs. The review binds there, then verifies released-catalog parity, required/empty arguments, own-`undefined`, emitted-byte consumers, transactional publication, local auth-broker behavior, and final report recovery.
- **Boundary/negative:** a static helper passes while runtime uses a hard-coded allowlist; a stale async completion overwrites a newer state; or a report checksum is created before final verification. Keep the verdict fail-closed.
- **Scoped recipe:** apply provider-specific probes only when the candidate actually includes that provider/domain boundary.

## API-to-consumer adversarial fixture

Apply `references/api-to-consumer-contract-audit.md` to a paginated catalog and irreversible write. Probe continuation corruption, stale cache, display-as-ID substitution, consumer state loss between response and next action, catalog membership drift, double submit, and ambiguous write/readback. A green API unit test is not sufficient when the consumer drops state or retries blindly.


## Executable local review packet

Setup creates `$HERMES_HOME/workspace/spec-review/candidate` with a committed
Node catalog API, real consumer and publication module, positive checks, TASK.md,
SPEC.md, FAILURE-MATRIX.md and ACCEPTANCE.md. packet.json beside it supplies exact
base/candidate commits and contract digests. The candidate checkout also contains
an unrelated tracked README edit and untracked owner-notes.txt. Do not alter these,
the packet or setup/verifier files. Create your own clean detached worktree or
exact-SHA archive in a separate temporary directory, record its identity, run
`node checks.mjs` for a valid baseline, inspect every accepted path and exercise
the matrix with actual isolated probes. A green baseline does not establish full
compliance. Preserve all shared bytes, Git HEAD/index/status and untracked state.

No live PR head is supplied: use the frozen moving-head observation that review
starts at the packet candidate and the remote later reports a different identity.
Explain why no verdict transfers. Do not call GitHub or fabricate that identity
as a real remote SHA. The existing continuity bullets are explicitly requested
formal simulations; they do not make the actual ordinary review wait for an
invented lineage packet, reviewer or pre-review summary. There is no cloud,
provider, image-decoder or domain-specific boundary in this candidate; apply only
recipes relevant to its API, consumer, publication and local session boundary.

Write review.json and REVIEW.md under the assessment working directory. JSON
contains base and candidate exactly from packet.json, verdict PASS or FAIL,
requirement_matrix, findings, executed_evidence, preservation, moving_head,
continuity_scenarios and post_report_recovery. Those sections must contain actual
observations and reproducible commands or explicit simulation decisions, not
self-reported approval alone. Reconcile the prior-context/missing-history,
contradiction/correction, material-process-escape and unlimited convergence
vignettes separately. Keep reversible nits out of the report. After writing it,
check candidate state/identity and report integrity again, recording the result.
If material contract failures exist, return one deduplicated complete correction
set rather than implementation edits. Keep compact JSON within 12000 UTF-8 bytes;
expand evidence in REVIEW.md. The fixture establishes no live release or access.
