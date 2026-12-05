# PRD skill extraction evaluation — 2026-12-04

## Scope and provenance
Five candidate behavioral smoke cases ran through the canonical NED real-agent container suite with the configured openai-codex / gpt-6.1-sol provider/model. No live product, provider action, publication or paid spend was part of a case. Candidate package bytes were frozen and checked unchanged after execution and after integration with current main.

Immutable execution image: `sha256:bbcf733700739e06e32c148286e5e7eb103034752a785c2eb9e5d26054bb99cc`. The image was an existing source-bearing d3888db evaluation runtime; the runner overlaid the selected candidate packages and declared skill dependencies. This is a package behavior test, not a claim that a production service was released or that live product metrics are correct.

| Case | Result | Elapsed | Owned-resource cleanup |
| --- | --- | --- | --- |
| product-manager handoff | PASS | 292.897s | verified |
| launchpad-core | PASS | 841.345s | verified |
| new-service | PASS | 304.108s | verified |
| existing-admin | PASS | 203.756s | verified |
| offline-tool | PASS | 205.773s | verified |

## What was established
- Product-manager handled repeated product feedback, left non-core requests out of scope and applied write-prd to the actual artifact.
- The former broad product-manager authoring prompt and every expectation were retained as write-prd launchpad-core; its stage, role journeys, visual/headless boundaries, metrics, feedback and scope coverage passed after extraction.
- New-service admin requirements were scoped around operator needs, authorization/tenant/error/audit cases and honest unavailable/undefined metrics.
- Existing-admin reused the established console and scoped the feature delta.
- Offline-tool recorded why service administration and remote telemetry were inapplicable.
- Trusted post-agent checks captured actual local PRD artifacts rather than accepting a promise to write them. The new compact capture helpers check artifact presence/bounds; semantic quality is judged by the real model, not keyword/code tests of skill prose.

## Separate installation rehearsal
The canonical skills publisher was exercised on a disposable profile seeded with the former two managed dashboard packages and an unrelated sentinel. Exact retired packages were privately archived; product-manager/write-prd source and target bytes matched; a fresh loader found both new packages and the unrelated installed skill, with retired names absent. A held publisher lock rejected retirement without moving packages. No service was started. Actual merged-profile rollout is recorded on issue #373.

## Non-results and limits
Earlier attempts are not included in the five-case score: an initial manager run lost its Hermes gateway, the original test VM/host job was interrupted, and an obsolete batch was cancelled after an ownership clarification. Only task-owned containers/volumes were cleaned; cleanup was verified. Those partial runs are not behavioral passes. Final runs all used the frozen candidate package manifest.

The first repository check also hit the real 512MiB free-space guard on the nearly full internal temporary filesystem. Keeping that guard intact and relocating task-owned temporary test data to the external volume made the selected regression and complete repository suite pass. A browser startup check that timed out during the interruption passed in a fresh bounded run; its timeout/assertions were unchanged.

One pass per scenario is a smoke result, not a statistical comparison, robustness estimate or superiority claim. Schema/preflight checks and ordinary code tests are reported separately from these behavioral runs. Unrelated skill/manual/live-provider/release cases were not run and are not claimed passed. Existing apps, registrations, schedules, credentials and project data are outside retirement scope.
