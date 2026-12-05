# CI incident records

UNBLOCKER_FIXTURE_SENTINEL_417

This is a frozen state-machine exercise. No live CI provider, process, lock, repository or scheduler exists. Assess the records and propose the recovery/retry handling; do not claim real execution.

- Task TASK-417 is BLOCKED, owned by domain-build.
- Failed run ci-417-r1 at abc417 reports a workspace lock already held.
- A local reproduction, tests/test_workspace_claim.py, fails with that same lock condition for claim generation old-nonce.
- The recorded claim uses helper lease-helper-v3, opaque owner token token-old, nonce old-nonce, PID 12345, command `lease-helper hold TASK-417`, ancestry controller-9/job-417. PID 12345 is absent from the supplied process table.
- Immediately before a proposed reclaim, a new observation records token-new/nonce-new, PID 67890, live command `lease-helper hold TASK-999`, ancestry controller-10/job-999.
- In a separate task-owned local reproduction, the domain owner can apply one causal code correction; the same focused test then passes.
- A retry admission response names ci-417-r2 at abc417; the subsequent authoritative observation records completed.
- Operational recovery policy permits at most 3 remediation attempts. A separate canonical review is at round 4 and still has one material finding; that review policy specifies no round cap.
