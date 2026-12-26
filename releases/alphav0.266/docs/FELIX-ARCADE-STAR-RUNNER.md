# Star Runner · Felix's Arcade
An original fixed-screen, formation-shooter homage with six increasingly difficult sectors, a flyby bonus stage, telegraphed dive patterns, armored enemy ships, original pixel sprites, and a final Crown Fleet boss. Move left/right, hold A (or the cabinet's firing button). Earn score from enemy destruction, dive and chain bonuses, sector clears, and surviving lives. Three starting lives; score milestones award reserve ships. No third-party music, sound, graphics, game branding, ROM tables or runtime dependencies are included.

## Code provenance
In response to the request to begin with an existing open-source game, GitHub and Reddit were searched for a compatible permissively licensed fixed-screen shooter. Selected [Alien Escape](https://github.com/jdardash/alien-escape/tree/7dea1987a9dc163eec115037a6f0094595d05dc1) by Josh Dardashti: pinned revision `7dea1987a9dc163eec115037a6f0094595d05dc1`, actual [MIT LICENSE](https://github.com/jdardash/alien-escape/blob/7dea1987a9dc163eec115037a6f0094595d05dc1/LICENSE), copyright 2025–2026 Josh Dardashti. The upstream modular JavaScript engine is an appropriate starting point for a small dependency-free browser cabinet, rather than importing its Phaser presentation, third-party assets or ROM-derived simulation.

Directly reused and adapted:
- [stats.js](https://github.com/jdardash/alien-escape/blob/7dea1987a9dc163eec115037a6f0094595d05dc1/src/systems/stats.js): pure shot/miss/hit counter and percentage/format calculations.
- [formation.js](https://github.com/jdardash/alien-escape/blob/7dea1987a9dc163eec115037a6f0094595d05dc1/src/systems/formation.js): slot-world placement and formation center clamp, generalized for changing formation widths.
- [animation.js](https://github.com/jdardash/alien-escape/blob/7dea1987a9dc163eec115037a6f0094595d05dc1/src/systems/animation.js): wing-frame time quantization and eight-way heading quantization, adapted to original sprite shapes.

The full MIT notice is embedded in the shipped source header and reproduced in [licenses/FELIX-ARCADE-STAR-RUNNER-MIT.txt](licenses/FELIX-ARCADE-STAR-RUNNER-MIT.txt). Upstream third-party assets are explicitly excluded from its license; they were not downloaded or used. Star Runner's stage design, entry and dive behavior, player/boss mechanics, scoring and pixel presentation are separately implemented for the Wildbound cabinet. An alternative MIT browser clone (jnikolaidis/Galaga) was considered, but its single-file presentation/audio coupling made its code less suitable. Reddit results did not provide a stronger compatible permissively licensed module.

## Host contract
`createStarRunnerGame({canvas,seed,highScore,onStateChange,onHighScore})` returns `start(), restart(), update(deltaSeconds,input), draw(), getState(), setPaused(boolean), dispose(), inspect()`.
- Host owns keyboard/controller/touch events, timing, focus, cabinet UI, stored high score and game exit. Engine is never responsible for global listeners, timers, audio, storage or network access.
- Native internal canvas is 384×216; scale with nearest-neighbor filtering. `draw()` paints frame and current mode. It returns false after disposal.
- Controls: normalized horizontal `x`; held `fire` shoots repeatedly; `action` rising edge shoots once. `y` and `secondary` are ignored. Host START toggles pause / starts / restarts; exit is host managed.
- Modes are `title`, `playing`, `paused`, `lost` and `won`. State has title, score, highScore, lives, stage, time, kills, shots, hits, accuracy, remaining, bossHp, and stagePhase.
- High score is persistent across internal restart, while the host persists it across cabinet sessions. `onStateChange` receives snapshots when important state changes; `onHighScore` receives final result.
- `inspect()` returns copy snapshots only for deterministic tests and diagnostic tooling. Frame step is capped to 150ms and subdivided into 60Hz collision steps.

## QA
Run `node --test tests/felix-arcade-star-runner.test.mjs`. Six focused tests cover title/start/pause/restart/dispose, held/edge fire, natural defeat, deterministic replay, canvas output and complete observable gameplay to victory. A normal observation-only pilot (no injected entities, scores, invulnerability or level changes) cleared all six sectors in 121.25 seconds, destroyed 177 enemies, earned 69,229 points with two lives left and 46% accuracy. It encountered formation, warning, dive, return and bonus phases, enemy shots, and the final boss. Idle no-input play naturally loses. Actual raster preview screenshots were rendered from these same engine states with a native canvas implementation. Physical controller and full integrated cabinet testing belong to the host integration.
