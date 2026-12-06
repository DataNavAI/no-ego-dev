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

## Specialist PRD judging (issue #377)

The initial five-case result above used the generic semantic judge. The follow-up
adds `parameters.judge_skill: prd-reviewer` to every write-prd case. It freezes the
canonical reviewer instructions before author execution, passes them only to the
separate judge with the actual captured PRD and original expectations, and records
the rubric SHA-256. It does not turn an ordinary writing request into a formal
review gate. The rename in #295 remains separate; no duplicate reviewer is added.

Engine regression evidence uses synthetic skill packages, including source
mutation after preflight, invalid/missing/symlinked/oversized rubrics, container
dependency delivery, and rejection when an older image omits rubric identity.
These establish engine behavior, not PRD quality. Live results for the four
PRD-aware cases are recorded with the implementation PR; the earlier generic
passes must not be counted as those new passes.

The original launchpad-core verifier exposed the assessment and file digests but
not the actual PRD text. Its first specialist run passed, but that result is not
counted as full document-quality acceptance. The enhanced verifier preserves that
assessment and adds bounded actual PRD text; this case alone declares a 65,536-byte
verifier output allowance. The global default remains 16,384 bytes. Interrupted
replays during this correction retain cleanup receipts and are excluded from
passes. The final actual-document rerun is reported separately.

### Final specialist evaluation outcome

All four unique write-prd cases passed with the specialist rubric and verified
cleanup. New-service (320.1s), existing-admin (246.8s) and offline-tool (245.9s)
used image `sha256:5004524efe820a826bd122bfe5f99ec6baa8c694c6c2220be486fd464298c234`.
The corrected full-document launchpad-core case passed in 812.6s on
`sha256:f66a9be9be4e6e18ab88a413e44a585daea0391517057cd40530754a2b13a3fb`.
All use the same canonical reviewer instruction digest
`e1ba0fa0a5807aca10414ab3679af557f18b608c8647f8089b9a174808c30fab`.
Reports undergo the engine's existing credential redaction; original artifact
hashes identify the verifier snapshot and are not hashes of redacted report text.

An additional existing-admin run on the final engine passed and verified the
structured reviewer receipt in both engine result and host container receipt.
It used image `sha256:e52f2ef9cb0030fd69f7d552d1baa41f0b47014f237ba310eefc1d12a52ea616`.
This is one additional end-to-end wiring check, not a fifth unique authoring case
or a statistical performance claim. Provider: openai-codex; model: gpt-6.1-sol.
Synthetic current engine coverage: 276 passed and 9 pre-existing environment skips;
commit gates separately verify the final candidate. Existing redaction processing
of long unbroken text is tracked separately in #379; no protections were weakened.

## Paired name migration (#393)
Historical runs above used the name and digest recorded at execution. The current
canonical reviewer is `write-prd-eval`, paired with `write-prd`; `prd-reviewer` is
its former name and the proposed `prd-eval` label is superseded. Only package
identity, related-skill metadata and active routing change; the rubric, scenarios
and neutral fixtures are retained. Fresh naming/discovery qualification is recorded
separately on #393 and must not be inferred from historical runs.

Rename qualification passed on the frozen candidate: the reviewer default case
completed in 117.0 seconds, with a matched actual skill_view request/result for
`write-prd-eval`. The writer existing-admin case passed with matching renamed
judge metadata/digest in both result and host receipt. Image:
`sha256:333ba46c7df09504de29ce8dc55f1a107cf49dcbee0062b50d2e4c3eba6afc76`; provider openai-codex, model gpt-6.1-sol.
Both accepted attempts verified cleanup. Initial reviewer and writer attempts
ended with gateway-disconnection infrastructure failures; they remain recorded
separately and are not passes. Each received one fresh isolated retry with the
same image, inputs and expectations. The pre-existing pnpm warning also appears
in older successful runs and was not treated as the cause or changed.

A disposable profile rehearsal verified fresh paired-name discovery/load and
source equality, both known aliases archived to private backups, unrelated skill
preservation, held-lock rejection, and rejection of custom/symlinked aliases
without moves. This is migration evidence, not a substitute for model behavior.
Actual merged-profile delivery remains recorded separately on #393.
