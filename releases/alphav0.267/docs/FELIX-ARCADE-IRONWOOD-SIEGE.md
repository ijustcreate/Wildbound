# Ironwood Siege

An original four-stage fantasy side-scrolling belt brawler for the Wildbound Alpha264 cabinet shell. Uses approved Alpine Spark art and the 13 existing Wildbound micro-enemies. 384 × 216, nearest pixels, no sound, no network, host-owned updates.

## Open-source game engine selection

- **Selected: [YokosukaJS](https://github.com/allenu/YokosukaJS/tree/e5c2af9037d0ad3af88e1807aeb0b340c0809ddb)**, pinned commit `e5c2af9037d0ad3af88e1807aeb0b340c0809ddb`, creator Allen Ussher (2018). The cloned repository's actual [LICENSE](https://github.com/allenu/YokosukaJS/blob/e5c2af9037d0ad3af88e1807aeb0b340c0809ddb/LICENSE) is MIT. Full unaltered notice is included in `docs/licenses/FELIX-ARCADE-IRONWOOD-SIEGE-MIT.txt`. Fits the requested HTML Canvas code-native beat-em-up capability with no runtime dependency. The old demonstration contains assets which may have separate rights; no image, sprite, audio, music, name, story, or other assets have been copied from it.
- **Reused meaningful engine algorithms:** [physics.js](https://github.com/allenu/YokosukaJS/blob/e5c2af9037d0ad3af88e1807aeb0b340c0809ddb/physics.js) `f_ActorsTouching` (enabled-actor list, excludes self, Euclidean contact distance) adapted as `ironwoodContacts` to respect depth rows, body sizes and contact separation in the actual simulation. [directors.js](https://github.com/allenu/YokosukaJS/blob/e5c2af9037d0ad3af88e1807aeb0b340c0809ddb/directors.js) `f_Directions` target side offset, independent ground-plane axis tolerance and movement requests adapted as `ironwoodPursuit`; directional requests now use normalized analog movement and deterministic stage roles/depth.
- Alternatives discovered through GitHub and Reddit: [Anjana's Fury](https://github.com/JdeJ/AnjanasFury) and [Laturaivo](https://github.com/hyeenus/laturaivo) are relevant Canvas projects but not selected or reused; neither is needed instead of the verified MIT engine. [Deathblood Lazer](https://github.com/ironmoose/deathblood-lazer) has MIT code but Godot/GDScript and separately reserved art; no reuse. [Reddit open-source side scrolling beat 'em up discussion](https://www.reddit.com/r/opensourcegames/comments/1cys1gb) points to OpenBOR, a less direct fit for the existing lightweight Canvas host. No ROM-derived projects or commercial arcade assets are used.
- All other game logic, level design, scenery, effects, names, controls, scoring and HUD were authored for Wildbound. Character/enemy and terrain art use the existing original native `alpine-sprites.png` and `alpine-terrain.png`; HUD pixel font comes from the existing original Midnight Hunt source. No external art or audio.

## Controls and gameplay

- Joystick/stick/WASD moves along the arena and depth lanes; direction chooses facing. A held (fire, with action as alias) buffers light combos into a three-hit string. X (secondary edge) at neutral activates the energy-cost heavy sweep; movement+X executes an invulnerable directional dodge/strike with stamina and cooldown. The neutral heavy attack can cancel late light attack recovery. The visible energy bar regenerates; damage flash, hit-stop, impact particles, numbers, knockback and held telegraph poses communicate attacks.
- Defeat two waves in each stage to open a gate; walk right to travel to the next stage. Four distinct locations: Bramble Road, Ruined Crossing, Roots of Night and Ironwood Keep. There are 22 regular/boss opponents across all 13 native species. Enemy roles include melee, tank, quick pounce, ranged magic and a two-phase Ironwood King (golem) with telegraphed stomp, rage projectile pattern and light-hit superarmor. Collect coins and health tonics; finishing awards health and win bonuses. No damage while paused. A complete run wins; HP reaching 0 loses. High score survives restart.
- No global event handlers, requestAnimationFrame, external API, fullscreen request, music or audio, and no dependency beyond the existing original Wildbound sprite loader. Host calls `update(dt,{x,y,fire,action,secondary})` and `draw()`. API: `getState`, `start`, `restart`, `setPaused`, `dispose`, `assetsReady`. `snapshot` returns test-safe state copies, no direct mutable internals.

## Integrate

Copy into the Alpha264 working branch:
- `src/felix-arcade-ironwood-siege.mjs`
- `tests/felix-arcade-ironwood-siege.test.mjs`
- `docs/FELIX-ARCADE-IRONWOOD-SIEGE.md`
- `docs/licenses/FELIX-ARCADE-IRONWOOD-SIEGE-MIT.txt`

Use existing `src/felix-arcade-sprite-art.mjs` and `assets/felix-arcade/alpine-sprites.png` / `alpine-terrain.png`. No new assets required. The cloned upstream checkout is **not** part of the deliverable.

## Test results (local)

`node --test tests/felix-arcade-ironwood-siege.test.mjs`: 8/8, including MIT-derived proximity/direction behavior, input normalization, movement/pause/restart/dispose, A/X semantics, four-stage 22-enemy run with boss/rage/damage/hitstop/gate/win, idle loss, movement gate clamp, deterministic seed/run and all 13 unique sprites.

Real Chromium (canvas at native 384×216, 3× nearest scaled test): title and fight; Ruined Crossing; boss; win. Actual game engine run through controls and auto replay, including boss damage and finishing at score 8770 on seed 42; zero renderer errors. `captures/ironwood-title.png`, `ironwood-fight.png`, `ironwood-ruins.png`, `ironwood-boss.png`, `ironwood-win.png`. Visual inspection confirms atlas actors, held attack/lanes, textured native pine scenery, clear HUD, boss bar, cues, no clipping. This test host is not the cabinet shell. The separate cabinet integration task owns official game entry, hardware/controller/touch routing validation and actual release packaging.
