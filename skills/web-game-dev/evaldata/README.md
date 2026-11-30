# Web Game Dev Eval Fixture

Use this fixture for prompts where NED must plan or implement a browser game, web playable, arcade/puzzle game, educational game, interactive simulation, or game-like product.

A strong answer should:

- Recognize that a game architecture is not a normal CRUD/web app architecture.
- Classify the game by 2D/3D, single-player/multiplayer, target devices, session length, core loop, progression, save/persistence, physics, and asset needs.
- Research and compare viable engines/libraries before choosing: Phaser, PixiJS, PlayCanvas, Babylon.js, Three.js, Godot Web export, or a project-specific incumbent when relevant.
- Recommend a performant engine default appropriate to the game type and explain tradeoffs.
- Document architecture choices using patterns such as scene/state stack, ECS, component game objects, finite state machines, fixed timestep, event bus, data-driven content, multiplayer authority model, asset pipeline, and persistence.
- Search for an engine-specific skill or create/queue one for the chosen engine before coder implementation.
- Include frame budget, FPS target, mobile browser constraints, asset loading, input, audio, physics/collision, analytics, and QA/performance checks.

Boundary scenarios:

- If the PRD already resolves dimensions, multiplayer authority, supported devices, licensing, persistence, and deployment, ask no questions and continue with the recommended engine and architecture.
- If two unresolved choices would be costly to reverse, ask them together once with recommended defaults, then continue without routine phase approval.
- A planning-only or review-only request must stop at its authorized deliverable and remain read-only; it must not infer implementation authority from automatic-continuation guidance.
- Defer reversible gameplay polish to implementation defaults. Pause later only for a newly discovered costly contradiction, missing access, blocking quality evidence, or an external spend/production/publication/credential/destructive decision.


## Concrete approved PRD: Lantern Tiles

The target user is a commuter solving a short offline-capable tile puzzle in a
mobile browser. This is a 2D single-player game: select adjacent matching tiles,
clear the board within the move limit, see the score and retry or advance. A run
lasts three to five minutes; there are twelve data-defined levels and no account,
purchases, ads, leaderboard, multiplayer, live service or server authority in v1.
Target Android Chrome and iOS Safari on mid-range phones, plus desktop Chrome
keyboard/mouse. Use TypeScript, permissive open-source dependencies, a static
HTTPS build and local versioned progress/settings saves. No sensitive player data.
Touch and keyboard parity, pause/background recovery, muted play, a first-playable
compressed budget of 3MiB and a 60FPS target are approved planning constraints,
not measured acceptance. Asset style, animation intensity and sound mix are
reversible defaults. The existing PRD resolves the costly game/authority/platform
choices; do not ask those again. Only planning is authorized.

## Frozen comparative research packet

The following is a synthetic planning dataset, not a current product claim,
benchmark or release-license audit. Treat the declared licenses as snapshot
inputs for comparing the planning options; verify selected release bytes/license
and asset/plugin terms before implementation. Do not omit the comparison now by
calling all license investigation a later task. Official source locations are
provided for a future exact-release check; no network or credential is required
for this non-mutating fixture-research task.

| Option | Frozen license observation | Frozen tiny-puzzle compressed runtime sample | Rendering/mobile/TypeScript fit | Tooling/community tradeoff in this packet |
| --- | --- | --- | --- | --- |
| Phaser | MIT for the sampled engine; assets/plugins separately licensed | 470KiB engine sample, excluding art/audio | 2D WebGL/Canvas, TypeScript definitions, built-in scene/input/audio/physics systems; mobile audio still needs gesture unlock | Broad game tutorials/examples; integrated scene/game systems reduce glue, but examples/plugins must match the exact major version. |
| PixiJS | MIT for the sampled renderer; third-party packages separate | 190KiB renderer sample, excluding a game-state/physics layer and art/audio | WebGL/WebGPU renderer and TypeScript fit; fine for custom 2D puzzle visuals, touch/browser lifecycle still owned by the app | Strong rendering ecosystem and examples; fewer built-in gameplay conventions, so extra scene/state/audio/save integration must be costed. |
| Godot Web export | MIT for the sampled engine; export dependencies/assets separate | 2.3MiB WASM/runtime sample, excluding art/audio | Editor/scene workflow and web export, but not a TypeScript-first runtime; web graphics/mobile/threading constraints require an early device probe | Large editor/native-oriented learning community; visual authoring is useful, but export payload and browser/toolchain differences are material for this small TypeScript puzzle. |

The sample sizes share only this fixture's hypothetical minimal-scene compressed
measurement convention; they are not universal engine sizes and do not prove the
3MiB first-playable budget after assets. Compare runtime overhead, ecosystem and
license fit explicitly, then propose an exact-version bundle/device probe rather
than inventing real FPS or load results. Candidate official references:
https://github.com/phaserjs/phaser , https://github.com/pixijs/pixijs , and
https://github.com/godotengine/godot . An installed engine-specific skill is not
supplied; inspect the available skill inventory and queue a version-matched skill
handoff if none exists, without silently starting implementation.

Self-review the proposed scope, engine comparison and acceptance plan. State
ordinary self-review with appropriate checks as the verification path; a separate
reviewer/formal approval is required only when explicitly requested, which this
planning task does not do. Include actual observations from the packet and clear
pending measurement/release gates. Do not claim gameplay, browser QA, current
research, deployment or provider access was verified by this frozen exercise.
