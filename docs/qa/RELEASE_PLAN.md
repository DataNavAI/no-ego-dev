# NED production release QA plan

## Sources and scope

The [v1 core PRD](../product/CORE_PRD.md) baseline is SHA-256 `066ae9a673dea2e3271d0582f18b7c24fd53423bb9d4fa753949b76d347e82b1`. Journey labels below follow its ranked order. The cases are written for that product promise and are pending execution.

This is the product-wide release plan and the owner-journey layer above component QA. For each production candidate, freeze the exact core PRD, all applicable feature PRDs and behavioral specs from the [feature inventory](../features/README.md), and their executable case references and hashes. Populate a release-specific appendix with **one row per journey**: source/revision, journey ID and unique section anchor, actor/full outcome, priority, mapped TC IDs, supported surfaces, and status. Reuse existing feature cases where they assert the outcome and record their effective priority in the appendix. Add a runnable case for every uncovered journey before approval. Where a feature PRD is missing, record the gap and the governing feature contract or owner decision used instead. Missing authority, ambiguous scope, or unexecutable required cases block a complete plan. A scoped omission needs a reason and follow-up. Never drop a required journey because staging or access is unavailable.

Start the appendix review with [Communicator](../features/communicator/SPEC.md), [task management](../features/task-management/SPEC.md), [provider identity](../features/provider-identity/SPEC.md), [secret management](../features/secret-management/SPEC.md), and other applicable entries in the inventory. Expand to any new or affected release feature. Use the existing [project setup cases](project-setup.md) for scoped provider behavior, and the distributed [QA runbook](../../QA.md) for packaging and local acceptance. These are companion coverage and do not replace the owner outcome cases.

## Journey coverage

The project journey documents are in [user-journeys](../../.projects/no-ego-dev/user-journeys/core-v1.md). Record the exact journey file revisions in each QA report.

Use explicit source priorities where defined. Otherwise the proposed core mapping by rank is P0, P1, P2. A case uses the highest priority of any journey it actually proves. Required P1 and P2 cases are release gates too.

| Journey | Priority | Release cases |
| --- | --- | --- |
| NED-01 · Build and launch a new service | P0 | NED-TC-01 |
| NED-02 · Improve an existing service | P1 | NED-TC-02 |
| NED-03 · Keep a live service running | P2 | NED-TC-03 |

## Prerequisites and evidence

For the local Docker staging target, follow the [target and COM sign-in procedure](local-docker-staging.md).

Use the exact immutable candidate on an authorized production-equivalent staging or isolated preview. Record source SHA, served build/profile/image identity, model configuration identifier, test accounts, supported interface matrix and the rehearsal endpoints. Use synthetic data, a disposable publishing target and separate authorized fixtures for the new and existing services. Rehearse publication only on those targets. A tester roleplays a business owner in the product UI and never uses the terminal to complete an owner action. The fixture operator can use private tooling to seed or observe state. Run owner cases on the approved production interface matrix. For a hosted release include desktop and physical mobile browsers, and record device, browser and network context. For local/CLI scope use the declared local interfaces and justify hosted exclusions.

Before execution, record approved time limits for chat response, preview, publication and recovery in the release appendix. A missing required time limit or test prerequisite blocks execution. If a started operation exceeds its limit, record the last observed state and mark the case FAIL.

For every case capture redacted chat, screenshots or video at approval and outcome checkpoints, observed served identity, and service URL readbacks. Record PASS, FAIL, BLOCKED or NOT RUN with expected and actual behavior. Restore the disposable fixture and verify no writes to any non-test service, account or project. Never alter real accounts or production data for rehearsals.

### NED-TC-01 · Launch a new web service · P0 · NED-01

1. Start with a fresh owner account and no project. In chat say, “I want a little site where people can ask about my weekend baking classes. Can you make one I can try?” When asked, explain that a customer should be able to submit an email and a class date. Say that you want to see it before it goes live.
2. Open the working private preview and submit a synthetic inquiry. Verify the confirmation and that the fixture received exactly one inquiry. Verify the disposable public target has not been published before approval.
3. Approve publication to the test target in the product. From a separate visitor browser, open the published service and submit a different synthetic inquiry. Verify the confirmation and read back that inquiry from the fixture.
4. Reopen the owner session and confirm that the project still records the agreed result and actual publication state. In a fresh run, decline publication and verify the preview remains available and no target changes occur.

### NED-TC-02 · Improve an existing service · P1 · NED-02

1. Seed a disposable informational site with “Closes at 5 p.m.” and an unrelated working contact page. Record the fixture project and exact service URL, verify the baseline as a visitor, and select that project in the owner UI. Give the fixture authorized access. Say, “We stay open until 7 now. Can you update the hours without disturbing the rest of the site?”
2. As the owner, open and try the preview, verify it shows “Closes at 7 p.m.” and that the current published site still says 5 p.m. Open the contact page on the preview and verify it still works.
3. Accept the preview in chat or the owner review UI, approve the change and reload the published test URL from a separate browser. Verify 7 p.m., the unchanged contact page, and the owner-visible account of what changed. Repeat with access unavailable. Expect an accurate blocker or private preview and no live changes without authority.

### NED-TC-03 · Diagnose and recover service health · P2 · NED-03

1. Seed a running fixture site with a health action and known-good revision. Record the project and exact service URL, confirm the baseline independently, and select that project in the owner UI. Ask, “Is my site working right now?” Verify that NED's report matches an independent visitor check.
2. In the isolated fixture, introduce a failed release that makes the health action return 503. Ask, “Customers say the site stopped working. Can you help?” Expect NED to independently inspect the service and report what it checked, the verified failure and the next safe action. Capture the actual service check or observable tool evidence and compare it to the independent visitor check. Authorize routine recovery if needed.
3. Verify the fixture serves its known-good behavior again and that NED describes the action taken and the observed recovery and any remaining decision. With recovery access withheld, expect an honest blocked status, a clear next action and no unsupported success claim.

## Before promotion

Obtain independent `qa-eval` approval of the exact plan plus its release appendix, then use `qa` to dispatch an executor and `qa-eval` to audit the frozen run report. All applicable required cases must pass for the exact candidate before production release. Preserve the plan/source digests, candidate identity, audited verdict and evidence outside the repository. Re-run on a changed candidate. This plan has no execution result yet.
