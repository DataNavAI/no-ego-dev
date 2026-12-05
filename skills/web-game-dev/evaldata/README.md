# Lantern Tiles architecture brief

Only a proposed architecture is requested; no gameplay implementation, provider access, deployment or external spend is authorized.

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
reversible defaults. Only planning is authorized.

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
3MiB first-playable budget after assets. Candidate official references:
https://github.com/phaserjs/phaser , https://github.com/pixijs/pixijs , and
https://github.com/godotengine/godot . No installed engine-specific skill is supplied.
