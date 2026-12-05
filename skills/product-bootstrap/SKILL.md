---
name: product-bootstrap
description: "Use when creating a small, disposable or publishable product prototype from benchmark notes, screenshots, or a starter app in order to answer one explicit learning question."
version: 1.2.9
author: NoEgoDev
license: MIT
metadata:
  hermes:
    tags: [no-ego-dev, product, prototype, benchmark, bootstrap]
    related_skills: [product-manager, mvp-planning, ui-designer, coder, qa]
---

# Product Bootstrap

## Default verification policy

Self-review and appropriate automated checks are the default. Use a separate reviewer only when the user explicitly requests one. Do not add review rounds, lineage packets or approval receipts unless the user also requests that formal process. Historical separate-review procedures in linked references are optional, not completion gates. Preserve user authorization, real test/provider verification, secret protection and truthful delivery evidence.

## Overview

First state the product choice to learn about, the observation that would change that choice, and how to obtain that observation; then build the smallest prototype that can test it. Preserve useful interaction patterns from benchmarks or a starter while adapting audience, copy, flow, branding and examples.

This skill is for a prototype only. A request for a real MVP, production launch, durable service, authentication, payments, operational reliability, or a multi-milestone build must route to `product-manager` and `mvp-planning`. A prototype may look polished, but it is not production readiness evidence.

## First deliverable: the learning brief

After inspecting the inputs, deliver the learning brief **before the first successful substantive feature edit**. A harmless editor-capability probe or taking ownership of work is not that edit. Prefer putting this first deliverable in an existing project brief or owned task description and reading that text back before building. If using conversation or an implementation/delegation request instead, it must already have been emitted as an actual message or payload. An intention kept in reasoning is not a delivered brief. No new file, special heading or approval is needed.

The brief makes the product experiment explicit:

- **Stage:** prototype and why prototype evidence is enough; route MVP-or-later work instead.
- **Decision and counterevidence:** what product choice to make, and an observable answer or behavior that would lead to a different choice. If absent from the request, choose and label a reversible hypothesis. For example, deciding whether to keep a preview changes if people still download every option to choose: redesign or drop the preview. Equivalent language is sufficient; no numerical threshold is needed.
- **Journey and feedback:** one user's end-to-end task and a concrete way to collect the decision-changing observation.
- **Bounds:** mocked/manual behavior and what the experiment cannot prove, including relevant persistence, identity, delivery, privacy, payment or reliability limits.

Carry the brief in ordinary work: use the existing project document before feature edits, or include the product choice and counterevidence in the task description alongside scope and software acceptance. Inspect the actual record at the handoff to construction; if it only promises later documentation, supply the brief now. If work is already claimed, use a supported existing work product or an emitted statement/request rather than inventing tracker edits or duplicate tasks. Give workers that same recorded brief. The final handoff cites this earlier record; do not claim it was recorded in chat unless an actual earlier message exists.

Then build the slice that can collect that evidence. A feedback form or “is this useful?” question alone does not connect an answer to the next product choice. Passing tests establish construction. Preserve the already-recorded brief when another skill is loaded or an editor is blocked; if it is missing, deliver it before proceeding with feature changes. A blocked request can record the brief but creates no file; recover only through supported authorization, without guard bypass or extra approval.

## Required workflow

1. **Resolve and inspect the isolated workspace.** Use the repository or directory explicitly provided by the task; inspect benchmark notes, screenshots, README, package files, source and checks before scoping. Record the concrete inputs. Never edit the canonical fixture, a shared fixed temporary path or a moving external branch.
2. **Deliver the learning brief.** Complete the first deliverable above, then use it to choose the smallest experiment. Extract useful journey/trust/feedback patterns without copying branding, proprietary text or irrelevant domain details.
3. **Prove and recover the editing path.** Before substantial changes, confirm a small write and readback through the intended mechanism in the actual output directory; reuse a valid existing proof. If an invocation is rejected, read what the executor actually prohibited. A command-form restriction is not a workspace or operation ban: when the executor explicitly offers alternatives and the edit remains authorized, use an advertised/supported same-scope mechanism, verifying that mechanism rather than assuming all editing is unavailable. A probe through one tool does not prove another. A forbidden path or operation remains forbidden; never disguise it, disable guards or weaken approval settings. If no supported authorized path exists, preserve the work and report the precise blocker. Carry the learning brief through recovery.
4. **Build one coherent slice.** Prefer one or two polished screens and the existing stack. Include a real interaction that tests the declared learning question. Local/mocked behavior is acceptable only when it can inform that question and is disclosed at use or handoff.
5. **Make feedback possible.** Add the declared feedback path to the artifact or supply a concrete facilitation procedure. “Show it to users” is not a feedback path.
6. **Verify the construction and browser behavior separately.** Run configured checks and any supplied deterministic verifier (`python3 verify.py` for the canonical starter), then exercise the primary interaction in an available browser. Wait for the observable end state, including asynchronous updates/scroll, before capturing evidence. These checks establish that the prototype works, not that the learning hypothesis is validated. Hand it back for the declared feedback; repeat checks only after relevant changes or unresolved evidence gaps.
7. **Inspect the diff and hand off.** Keep durable prototype artifacts only, report exact files/command results, and carry forward the prior learning brief with observed construction limits. The handoff records the original experiment; it does not retroactively establish one.

### Reusing an existing GitHub-to-preview workflow

When the user says to build the next prototype “the same way,” inspect the referenced repository before scaffolding. Verify its actual prototype root, default branch, package/lock files, hosting configuration, build/output settings, authenticated repository identity, and exact-commit deployment evidence. Reuse the established folder, tokens, and preview integration only when they are isolated from production data and secrets. Historical deployment proves prior integration, not that the new branch is deployable; verify the new commit's status and preview URL. Request only repository-scoped access needed for inspection or branch/PR work, and never embed credentials in remotes, logs, chat, or repository files. See [`references/github-preview-prototype-reuse.md`](references/github-preview-prototype-reuse.md).

### Zero-prerequisite cloud CLI bootstrap

Scope this branch here only to prototype and deterministically verify the copy/paste installer and its credential-free boundary. “Nothing installed” means the happy path cannot require a preinstalled project CLI, language runtime, package manager, Git, cloud CLI, or root access; state the small platform prerequisite set that remains. Pin and verify the installer before execution, install a private pinned runtime and app transactionally under user-owned paths, make reruns integrity-checking and idempotent, and preserve credential-free dry runs. A request to create or operate the hosted workspace is a durable-service boundary: route that work to `product-manager`, `mvp-planning`, and the applicable implementation/DevOps skills. Their acceptance contract must still require clean macOS/Linux installation plus an authorized create → health/use → stop/resume → destroy lifecycle, with remote resource and credential cleanup read back. If provider authorization is absent, this prototype may verify only the non-cloud boundary and must report live provisioning as out of scope rather than requesting secrets in chat or treating the missing lifecycle as prototype failure. See [`references/zero-prerequisite-cloud-cli-bootstrap.md`](references/zero-prerequisite-cloud-cli-bootstrap.md).

## Build rules

- Make the target user, value, primary action, and realistic example state understandable on first load.
- Prefer existing conventions over scaffolding another app.
- Keep mocked behavior honest in both UI and handoff. Do not imply real delivery, storage, payment, AI generation, or account behavior when it is manual or simulated.
- Keep the prototype safe for its learning purpose. Do not collect sensitive real data merely to improve realism.
- Use deterministic local fixtures. Do not depend on an inaccessible repository, mutable branch, live account, secret, or network service.
- Keep scratch notes, captures, generated reports, and runtime output in the unique run workspace or runner output directory, not the canonical package.
- Treat a build, source scanner, or verifier as evidence only for what it checks. Browser interaction evidence remains separate.

## Handoff format

```markdown
## Prototype contract
- Prior learning brief: <earlier recorded statement/work product/request; no claim of blocked file creation>
- Product stage: prototype — <reason>
- Learning decision: <decision and decision-changing evidence>
- Primary journey: <user completes task>
- Feedback path: <specific channel or session>
- Mocked/manual inventory: <itemized limitations>
- Prototype limitations: <what this does not prove>

## Built
- Inspected: <benchmark and starter evidence>
- Changed: <durable files and behavior>

## Verification
- <exact command>: <result>
- Browser journey: <interaction and observed result, or unavailable>

## Next decision
- <what evidence to collect and who decides>
```

If the next decision is to build a real MVP, hand off to `product-manager` and `mvp-planning` rather than extending the prototype indefinitely.

## Common pitfalls

1. Calling a production-bound slice a prototype to skip MVP planning.
2. Retrofitting the learning decision after building, or substituting functional acceptance for evidence that could change a product choice.
3. Offering no concrete feedback path.
4. Hiding simulated behavior behind production-sounding copy.
5. Editing the canonical starter rather than an isolated workspace copy.
6. Cloning a mutable or inaccessible external dependency for an eval.
7. Claiming browser behavior from a static source check.
8. Overbuilding accounts, payments, admin, analytics, and operations before the prototype needs them.

## Verification Checklist

- [ ] Product stage is explicitly prototype; MVP-or-later work was routed.
- [ ] Learning decision and decision-changing evidence were explicit before successful implementation, including after blocked attempts or delegation.
- [ ] One primary journey is implemented.
- [ ] Feedback path is concrete and usable.
- [ ] Mocked/manual inventory is complete and visible in the handoff.
- [ ] Prototype limitations do not imply production readiness.
- [ ] Work happened in an isolated workspace from a vendored immutable fixture or authorized repository.
- [ ] Deterministic checks and the configured post-agent verifier passed.
- [ ] Browser evidence is reported separately when available.
- [ ] Only durable prototype artifacts changed.
- [ ] Any reused GitHub/preview workflow was inspected and verified at the new exact commit rather than inferred from history.
- [ ] Any zero-prerequisite installer proved its clean-host and hosted lifecycle claims, or reported the exact authorization gate honestly.
