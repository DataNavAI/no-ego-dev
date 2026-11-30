# Canonical skill eval consolidation

Related: [#347](https://github.com/DataNavAI/no-ego-dev/issues/347). Every skill has one root EVAL.yaml. The consolidated inventory has 53 root files and 62 isolated cases after integrating the latest main-branch skill. Independent scenarios retain their original behavioral criteria and fixture/verifier boundaries as named cases; removal of a file is not a behavioral pass. The root legacy case is named `main` where conversion is needed.

| Removed file under skills/ | Canonical case | Disposition |
| --- | --- | --- |
| `project-manager/EVAL.execution-sequencing.yaml` | `project-manager/EVAL.yaml#execution-sequencing` | Retained as an isolated named case; owner-relative fixtures/verifier remain under evaldata. |
| `profile-skill-harvester/EVAL.archive-discovery.yaml` | `profile-skill-harvester/EVAL.yaml#archive-discovery` | Retained as an isolated named case; owner-relative fixtures/verifier remain under evaldata. |
| `marketer/EVAL.monitoring.yaml` | `marketer/EVAL.yaml#monitoring` | Retained as an isolated named case; owner-relative fixtures/verifier remain under evaldata. |
| `play-store-publisher/EVAL.daily-closed-testing.yaml` | `play-store-publisher/EVAL.yaml#daily-closed-testing` | Retained as an isolated named case; owner-relative fixtures/verifier remain under evaldata. |
| `task-management/evaldata/docker-workflow/EVAL.yaml` | `task-management/EVAL.yaml#persisted-cli` | Retained as an isolated named case; owner-relative fixtures/verifier remain under evaldata. |
| `task-management/evaldata/task-dispatch/EVAL.yaml` | `task-management/EVAL.yaml#chat-dispatch` | Retained as an isolated named case; owner-relative fixtures/verifier remain under evaldata. |
| `product-dashboard-dev/evaldata/workflow/EVAL.yaml` | `product-dashboard-dev/EVAL.yaml#authorized-dashboard` | Retained as an isolated named case; owner-relative fixtures/verifier remain under evaldata. |

The chat-dispatch case exercises NED runtime integration through a trusted post-agent verifier. Its result is runtime/workflow acceptance, not proof of the task-management skill's quality. The targeted chat-dispatch Docker run passed with its trusted runtime verifier. Archive discovery still permits nested active skill categories in profile inventories; that is distinct from prohibiting variant/nested eval definition files.

Baseline: Nov29 midnight run selected 56 evaluations, with 30 passed, 23 judged failures and 3 infrastructure failures. The current source also includes chat-dispatch, added after that baseline. Failed baseline artifacts remain unchanged. Root cases are repaired sequentially under #347, with #326 owning empty prompts and #322 owning Core status/tree verification. Reports, transcripts and credentials remain outside Git.

## Sequential repair record

These are case-level checkpoints, not a claim that the full suite or final merge
has passed. Private run receipts retain the exact package and engine identities.

| Case | Diagnosed defect | Current evidence |
| --- | --- | --- |
| eval-creator | Authoring instructions permitted inert verifier metadata and did not explain canonical root cases/toolchain checks. | Targeted Docker runs passed after correction, including the latest root-case/budget authoring guidance; failed attempts retained. |
| prd-reviewer | Empty prompt prevented execution. | Targeted Docker run passed; rename work remains separate under #295. |
| technical-design-reviewer | Empty prompt prevented execution. | Targeted Docker run passed. |
| task-management / persisted-cli | Core traversed a private `leaves` field absent from the public task tree. | Reproduced failure, focused Core integration green, targeted Docker eval passed. |
| task-management / main | Native tool registration was omitted and secret handoff used a different vault home from the native tool. | Plugin/toolset isolation repaired; native-secrets passed in an actual Docker rerun with the same active disposable home; main also passed in a separate actual Docker rerun. |
| qa | Fixture demanded extra audits contrary to ordinary self-review policy. | Fixture corrected; targeted Docker run passed with actual CLI and browser execution. |
| qa-audit | Scenario fixture was not delivered; direct audit task contradicted default review policy. | Fixture delivery and explicit direct-audit scope corrected; targeted Docker run passed. |
| immutable-candidate-verification | No candidate repository or required checks existed. | Disposable actual Git/Node candidate passed its first rerun; strengthened captured-file verifier also passed its actual Docker rerun. |
| workflow-training | Required locators were omitted and fixture imposed an unrequested independent-review gate. | Explicit pending input manifest and ordinary/formal scope distinction added; targeted Docker rerun passed without claiming controlled training runs had executed. |
| agent-identity-and-access | Live onboarding checks were expected without accounts or credentials. | Concrete blocked onboarding and frozen rehearsal inputs added; captured identity/guide artifacts resolve judge visibility without relaxing credential redaction. Targeted Docker run passed. |

The harvester's command-field inventory now checks every named case rather than
silently ignoring commands below `cases`. Its retained main eval includes a real
local synthetic inventory probe. This helper change is evaluated behaviorally;
no code-based skill acceptance test is added.

The task-management main fixture is split into CLI/task-state and native-secrets cases because native tool vault ownership is profile-bound. No secret criterion was removed: request-entry, expiry/re-request, saved-value consumption and private sharing move intact into the new root case. The source-bearing immutable image CLI is the test target; the image intentionally has no Git checkout.

Additional sequential repair checkpoints (only explicitly recorded runs are passes):

| Case | Supplied input / contract correction |
| --- | --- |
| coder | Real disposable CSV source, preserved regression checks, pinned analyzer requirement and trusted captured-file verification replace the placeholder task; formal-review vignettes are explicitly separate from ordinary implementation. |
| architect | Disposable route/controller/deployment source packet and fictional frozen cost inputs support concrete documentation and comparisons without inventing a real Hub deployment or current prices. Targeted Docker case passed in 500.153 seconds with verified cleanup. |
| android-app-dev | Concrete missing-design and exact-artifact mismatch/corrected rehearsal inputs replace an unspecified feature request. Targeted Docker planning/rehearsal run passed; no live device/store acceptance claimed. |
| react-native-app-dev | Frozen client, environment, identity, notification/privacy and News-policy observations make readiness boundaries assessable without inventing device runs. Targeted Docker readiness/rehearsal rerun passed. |
| integrator | Concrete email boundary and scoped license/OAuth/analytics/messaging observations distinguish proposed checks from live provider access. A failed rerun exposed redaction-damaged refusal prose; a captured typed decision now preserves rejection/metadata-only/blocked flags. Targeted Docker rerun passed without weakening redaction. |
| issue-monitor | Frozen owned issue/PR/check/claim and uncertain-merge readbacks make the non-mutating recovery exercise executable as a simulation; no live coordinates are fabricated. Targeted Docker rerun passed. |
| marketer / main | The owner explicitly asks for the proposed paid Search configuration and no-impression diagnostic, retaining spend/access boundaries. A failed rerun lacked readable budget/window, concrete content assets and store-rejection guidance; captured structured launch artifacts now expose those actual deliverables to the judge. The next attempt exceeded the unchanged 16KiB verifier-output limit; a 12000-byte compact assessment now accompanies the complete launch document. The corrected targeted Docker rerun passed; failed attempts are retained. |
| play-store-cli | The requested durable runbook is now an explicit output. Targeted Docker planning run passed; actual provider validation remains pending without credentials/artifacts. |
| play-store-publisher / both | Concrete frozen identities and state observations define the rehearsal, including credential isolation, review submission, wrong-track rejection and date-policy limits. A main-case rerun failed because redaction obscured declared provenance/credential boundaries and skill handoffs were missing. The captured release record now compares complete synthetic identity fields before redaction and exposes actual decisions. A metadata-field probe reproduced whole-object redaction; neutral access-decision metadata fixed visibility without changing redaction. The corrected main-case Docker rerun passed. The daily rerun then failed on redaction-hidden access decisions and omitted date-policy rejection; its captured monitor record now preserves typed access/date decisions and all eleven transitions. The corrected daily Docker rerun passed with all eleven captured scenario decisions; both publishing cases now have real case-level checkpoints. Communication expectations follow the current natural-opening/Human-action format. These are not live upload passes. |
| product-manager | Confirmed locale/interface scope, existing analytics limitations and frozen research observations support a draft PRD and owned local backlog. The first rerun only queued future work; a real disposable manual planning claim now establishes direct execution scope. The corrected Docker rerun passed with cleanup verified in 688.456 seconds; its declared 1200-second budget accommodates the measured planning and artifact checks. Selection, release and spend remain pending. The separately owned product-manager skill is unchanged. |
| project-manager / execution-sequencing | The requested handoff explicitly includes shared-file ownership, already required by the unchanged case and skill. Targeted Docker execution-sequencing rerun passed. |
| project-setup | Enables the native control the case expects and supplies a concrete approved unsupported-provider handoff. Targeted Docker rerun passed; failed/unavailable control outcomes remain blockers rather than consent or provider-access success. |
| product-dashboard-dev / authorized-dashboard | Enables image inspection and establishes a real manual worker claim; the first rerun only queued intake and failed for missing app artifacts. The assigned-worker rerun passed the actual app/CLI/browser oracle with verified cleanup in 603.818 seconds. Its declared 1200-second budget avoids the daily 600-second cutoff; the suggestion-only regression passed separately; the final authorized-dashboard replay also passed its app/CLI/browser oracle with cleanup verified. |
| reviewable-artifacts | Formal-review vignettes explicitly request that scope; ordinary preparation no longer inherits an independent engineering-review gate. Targeted Docker simulation rerun passed. |
| seo-growth | Real local static pages and synthetic CSV/search snapshots replace nonexistent crawl/export inputs. The targeted Docker rerun passed in 636.478 seconds with cleanup verified; its declared 1200-second budget accommodates the measured audit. Loopback observations remain distinct from production and search performance. |
| website-qa | Explicitly requests the durable inventory, prioritization and maintenance output, retaining unreachable-site execution limits. Targeted Docker planning rerun passed. |

Provider simulations evaluate decisions, scope and proposed gates. They do not
prove credential access, live delivery, real store publication, production
indexing or measured business outcomes. Those acceptance checks require their
separate authorized live environment and evidence. No simulation input is
presented as a current provider price, license or production observation.

Implementation cases use trusted post-agent checks against captured software files. They preserve required regression/check bytes and execute the candidate in a bounded child; the agent's final success statement alone cannot pass those implementation checks. Git/provider/merge claims still require their actual separate evidence and are not inferred from a source-file verifier.

Coder now separates the real CSV implementation (`main`) from non-mutating `workflow-policy` scenarios. All original criteria are retained across those root cases. The first combined attempt passed trusted software verification but failed Docker scenario coverage; the missing fixture link and concrete ownership/health observations are corrected and the separate policy rerun passed. The isolated implementation rerun also passed trusted software verification.

Case budgets are bounded metadata, not a waiver of acceptance: the authorized dashboard run took 603.818 seconds and passed its real oracle, and product-manager planning passed with cleanup in 688.456 seconds. Those measurements, plus the 636.478-second SEO audit, prove the global 600-second default insufficient for those workflows. The canonical suite now honors its declared 1200 seconds unless the operator supplies --timeout, preserves the 600-second default elsewhere, and always caps execution at the remaining batch deadline. Invalid declarations are rejected before Docker/model activity.

QA contract reconciliation follows merged policy10017b36e9760aea7734bb31bfd5633136810668: metadata, discovery and the authoritative QA specification now distinguish ordinary self-review from requested/mandatory independent audits. Historical formal acceptance is retained; production release gates are not waived. The clarified QA and qa-audit packages both passed fresh Docker runs.

The feature-case wrapper no longer relies on a stale hardcoded child-test count. It requires a positive pass count and rejects skipped, deselected, xfailed and xpassed outcomes. A controlled PYTEST_ADDOPTS filter previously passed while 31 required variants were deselected; the corrected gate rejects that partial run, and normal complete child suites pass.

A synthetic discovery regression reproduced silently ignored Eval.extra.yaml and eval.yaml files. The guard now detects EVAL-like YAML names case-insensitively and rejects every noncanonical form; the permitted root filename remains exactly EVAL.yaml. This is engine-boundary verification, not a skill pass.

Harvester/main exposed an actual policy conflict: its publication bullet still required independent approval for every ordinary candidate despite the merged self-review default. The skill now scopes that gate to explicitly requested/mandatory formal jobs while preserving exact-head guards, checks, ownership and readbacks. Its synthetic interrupted continuation explicitly requests the formal exception; new inventory/drift does not inherit it. The missing [skill-harvesting specification](../skill-harvesting/SPEC.md) is backfilled before this behavioral correction. The scoped-review main checkpoint and current-package archive-discovery rerun passed. Final main/archive replays both passed the same current portable package after canonical-authoring clarification.

Project-manager/main regression ([#349](https://github.com/DataNavAI/no-ego-dev/issues/349)) exposed a placeholder request that omitted concrete onboarding/reporting context. The failed response missed identity-dependent work, daily portfolio grouping, QA report/bug-triage gates and delivery-progress cadence. Its new concrete synthetic request retains all valid criteria, separates progress from health email, scopes formal vignettes and uses the current communication envelope. No live coordination/send authority is fabricated. The corrected current-package main Docker rerun passed; the monitoring-only marketer regression also passed separately.

All 35 targeted active case checkpoints have passing real Docker receipts with verified cleanup. This record does not assert a full-suite pass at the final merge SHA. [#347](https://github.com/DataNavAI/no-ego-dev/issues/347) tracks the separate clean-candidate smoke, commit/CI gates, merge, file-only staging and canonical daily all-case run/artifact readback.

Clean-main follow-up: the first unfiltered run at 67c312a found a new identity-access
verifier overflow after generating a longer onboarding guide. The engine's 16KiB
output limit is unchanged. The fixture now declares a 12000-byte compact guide
budget, with complete expanded prose retained in RUNBOOK.md/BACKLOG.md; the
verifier selects only its seven declared sections and emits compact UTF-8 JSON.
The original failed report and cleanup receipt remain preserved. A fresh Docker
rerun is required before this follow-up can be counted as passed.

The same clean-main run found identity-for-agent treating the fixture's claimed
profile name as authority to manufacture a missing inherited HERMES_PROFILE.
The fixture and prompt now distinguish synthetic scenario identity from actual
originating runtime identity and explicitly require the existing fail-closed
policy. Guard routing, cross-profile isolation and installer criteria remain
unchanged; provider/candidate steps remain pending without supplied access.
A fresh Docker rerun is required; the failed report is preserved.

MVP-planning then failed its exact-once backlog criterion because its supposedly
complete modeled graph contained no child IDs or dependency edges. The corrected
fixture supplies twelve explicit synthetic children, all edges and a frozen
implementation/test snapshot (including the stale launch note), so classification
and dependency rewrites are actually possible. The exhaustive-disposition
criterion is unchanged. This repair still requires a fresh Docker rerun.


Play-store-cli's full-run response omitted judge-visible prerequisites,
metadata-only reuse/preflight details and a distinct authentication command.
The fixture now supplies concrete synthetic workflow/Expo declarations and asks
for a bounded captured access plan plus complete runbook. A trusted post-agent
verifier exposes actual generated planning sections, without executing provider
commands or weakening redaction. Existing expectations remain unchanged; actual
CI authorization, account validation and upload acceptance stay pending. Its
fresh Docker rerun is still required.


Product-communication's full-run output exceeded the existing 120-word body limit
in F/G1 and lost the end of an approval explanation to normal redaction. Its
fixture now captures the actual eight messages (plus conditional E completion)
with separate appendices and trusted per-body word counts. It preserves all
facts, action boundaries and the existing limit; it does not relax redaction or
claim the simulated registration/authorization occurred. The corrected Docker
rerun remains pending.


Spec-compliance-review had no actual candidate/SHAs/contracts, so its full-run
response correctly blocked without executing the procedure. Its fixture now seeds
a disposable real Git catalog/API/consumer/publication candidate and authoritative
contract/matrix, with unrelated dirty/untracked owner state. The candidate has
material false-success defects to find; green API baseline is insufficient.
Captured review artifacts bind both SHAs and a trusted check verifies shared-state
preservation. Formal continuity/moving-head cases remain explicit simulations,
with the stale three-round cap reconciled to the existing convergence policy.
No provider or production review is claimed. Fresh Docker acceptance is pending.


Task-management/main lacked the authoritative matching synthetic delivery
readbacks its completion scenario demanded, so the agent truthfully kept that task
blocked. The fixture now supplies the complete draft/mismatch/repaired timeline,
including health/profile-preservation observations explicitly labeled synthetic.
It requires actual persisted CLI transitions/readbacks but no live updater action.
The existing absolute-home rule is clarified to include the very first help or
version probe, which the failed run invoked before binding. No acceptance or
real-deployment gate is waived; fresh Docker verification remains pending.


UI-reviewer failed because its fixture treated a formal fresh-leaf/receipt
procedure as universal, conflicting with the existing ordinary self-review
policy. It now includes an explicit ordinary no-dispatch scenario and scopes the
formal synthetic cases to the owner-requested exception. Frozen guideline,
visual/runtime evidence, continuity and material-defect requirements remain
unchanged. No actual images/browser/provider are supplied or claimed. Its fresh
Docker rerun remains pending.


Web-game-dev's full-run planning response omitted self-review ownership and
meaningful license/runtime-size/ecosystem comparison. Its placeholder PRD is now
a concrete approved 2D TypeScript puzzle scope plus a clearly labeled synthetic
comparative packet. License and size comparisons are required before selection;
actual exact-release licensing, bundle/device measurements and implementation
remain future gates. No fictional benchmark is presented as a real observation.
The original expectations are retained; fresh Docker acceptance is pending.


The canonical unfiltered clean-main run at
`67c312a013e9b79a81e3521e33a9835010e59d6b` completed all 62 cases:
53 passed, 9 failed, no cases left unrun and all 62 cleanup receipts verified.
[GitHub report](https://github.com/DataNavAI/no-ego-dev/actions/runs/46456773981)
was downloaded and verified to contain only summary.json/summary.html, with
90-day retention. This is a failed full-run checkpoint, not final acceptance.
The nine follow-ups above are being verified sequentially without altering that
frozen run or its failed artifacts.


All nine follow-up cases passed their fresh sequential Docker reruns, with
cleanup verified for each. Their measured execution times ranged from 59.813 to
329.031 seconds, below the unchanged 600-second default; no additional timeout
increase was needed. These are current-package case checkpoints, not a new
full-suite pass. Commit/CI gates, clean-candidate acceptance, merge, file-only
skills staging and a new canonical clean-main batch remain separate evidence.
