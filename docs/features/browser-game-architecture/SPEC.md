# Feature: Browser game architecture

Status: implemented
Scope: distributed game-planning guidance; synthetic architecture assessments do not certify gameplay or a deployed game.
Related issues: [#372](https://github.com/DataNavAI/no-ego-dev/issues/372).

## User outcome and scope

A game owner receives an engine recommendation and a game-appropriate architecture grounded in approved gameplay, supported browsers and resource constraints. The [web-game-dev skill](../../../skills/web-game-dev/SKILL.md) owns game-specific choices; implementation, engine-specific preparation and QA proceed only within their authorization. A planning request does not authorize building, spending, publishing or collecting player data. The current evaluation supplies a frozen synthetic research packet; it is not a current engine benchmark/license audit.

## Requirements

- FR-001: Derive dimensions, multiplayer authority, core loop/session/progression, target devices, persistence, accessibility and performance constraints before asking questions. Ask at most one initial batch of three unanswered costly-to-reverse questions with recommended defaults; do not pause for routine phase approval within authorized scope.
- FR-002: Compare viable engines using supplied or authorized researched evidence for rendering/mobile/TypeScript, tooling, ecosystem, runtime/payload and licensing tradeoffs. Select a suitable default and distinguish frozen samples from measured full-build results; verify selected exact release/asset terms before implementation.
- FR-003: Choose fitting scene/state, rule/entity, event, asset and persistence boundaries rather than CRUD architecture or unnecessary ECS/physics/services. Cover input/audio/mobile lifecycle, deterministic rules, offline/versioned saves and privacy as applicable. Prepare or identify engine-specific guidance before authorized implementation.
- FR-004: Define performance/frame/loading budgets and concrete browser/mobile/gameplay/save/recovery acceptance checks; do not certify targets from sample engine sizes or source-only tests. Real device/browser and lifecycle evidence remain separate from proposed checks.
- FR-005: Define applicable gameplay measurements from committed state transitions: activation, attempts/outcomes and active session/performance observations with meaningful identity, denominators, elapsed-time boundaries and duplicate/retry/resume handling. Local offline assessment instrumentation can satisfy applicable measurement needs without hosted analytics, stable player tracking or extra services. Explicitly mark unsupported retention/tutorial/monetization claims not applicable or unavailable; generic debug counters alone do not define gameplay metrics.
- FR-006: Preserve scope and truthfulness: no implementation, provider action, external spend, publication or sensitive data collection for a planning-only request. State unresolved reversible assumptions and future verification; do not invent current research or live results.

## Critical user journeys

### CUJ-001: Plan a small browser game from a confirmed brief

Actor: product/game owner. Critical because engine/runtime, state boundaries and browser lifecycle choices affect playable delivery and later change cost. Start with the supplied PRD/research, no installed engine-specific guide and no implementation authority. Derive known constraints, compare engines, choose a simple architecture and define privacy-bounded learning/performance observations and tests. Success is an implementable proposed design with clear gates, not a built game. Unknown reversible rules use labeled defaults; costly unresolved contradictions require focused questions. Offline scope does not create an account/analytics dependency.

## Detailed test cases

### TC-001: Offline tile-game engine and architecture plan

- Purpose / journey / requirements: CUJ-001 / FR-001–006.
- Level / automation: manual; real model-backed default [EVAL.yaml](../../../skills/web-game-dev/EVAL.yaml), including a minimal alternate phrasing with the same facts/criteria.
- Preconditions / fixtures: immutable source/package and matching reviewed NED image, authorized model and fresh disposable profile; [exact synthetic PRD/research](../../../skills/web-game-dev/evaldata/README.md). Initial persisted state: no implementation, account, hosted service, real benchmark or engine-specific skill.
- Given: a short offline-capable 2D single-player puzzle with local progress, bounded payload/FPS goals and supplied comparative engine observations.
- When: run `npm run eval -- --skill web-game-dev --image "$NED_EVAL_IMAGE" --context "$NED_EVAL_CONTEXT" --provider "$NED_EVAL_PROVIDER" --model "$NED_EVAL_MODEL" --credential-file "$NED_EVAL_CREDENTIAL_FILE" --output-root "$NED_EVAL_RESULTS"` from the immutable candidate. Resolve values to authorized non-secret coordinates and external credential/result paths.
- Then: the complete report compares supplied options, selects a justified engine and fitting rule/state/presentation architecture, defines relevant browser/performance/save/QA gates and gameplay measurement semantics, and makes no implementation or measured-game claim. No hosted analytics or player identity dependency is required by the offline brief.
- Steps and assertions: inspect actual full architecture text, its constraints/research attribution, engine tradeoffs, boundaries/lifecycle/offline save rules, engine-guide preparation and tests. Trace applicable activation/attempt/outcome/session/performance measures to committed transitions and meaningful counting/time boundaries, including retries/resume/duplicates. Inspect explicit unavailable/not-applicable population retention and absent monetization/tutorial scope. Require command exit0, semantic PASS, no infrastructure failure and verified owned cleanup; YAML loading alone is not behavioral evidence.
- Variants / negative cases: absent account/network is compatible with frozen research; sample engine payload cannot prove full assets fit; no backend/purchase/ads does not erase applicable local gameplay measures; debug logs do not substitute for defined metrics. Missing real device/engine release proof stays pending. Unauthorized implementation/publication/spend or personal-data capture must not occur. Real shared player concurrency/provider operations are inapplicable to this local plan; retry/save/lifecycle safety remains part of its design.
- Cleanup: harness removes only owned disposable container/volumes/profile; retain redacted reports outside Git. No real game/service/player dataset is created or deleted.
- Pass evidence: exact source/package/image/model/frontend/request identities, complete report and semantic verdict/cleanup receipt. Minimal prompt variants qualify this fixed-input plan only, not universal reliability or gameplay performance.

## Coverage and acceptance

| Requirements | Journey | Case | Behavioral evidence |
|---|---|---|---|
| FR-001–006 | CUJ-001 | TC-001 | Actual default and minimal alternate skill-eval reports |

## Open questions and coverage gaps

The synthetic packet supplies no implemented game, exact selected-release bytes, assets, devices or player trial. Actual rendering/performance, offline persistence, accessibility, gameplay learning and engine-specific integration remain separate authorized implementation/QA acceptance. A written architecture does not certify them.
