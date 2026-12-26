# Integrated Midnight Hunt balance and verification

Alpha274 staged source, no package or deployment. Final validation follows the new terrain, enemy behaviors/telegraphs, equipment, Flame Path and cabinet continuation work. No enemy stats, spawn cadence, damage, player HP or production rules were changed for balance validation.

## Real playthroughs

Prior simplistic joystick bot (terrain-aware, no dash, old card priorities) lost during wave 13 at 489.28 seconds, with 2,377 kills and 22.75 mean late-visible enemies. Earlier terrain-only baseline died wave 12 at 456.58s. These are not wins and remain data points for challenge.

Added observation-only test controller `tests/felix-arcade-survivor-skilled-pilot.mjs`: predicts visible projectile motion, respects collision footprints/houses, avoids enemy contact and ground effect warning circles, prioritizes accessible health/keys/gems, and uses the actual dash button when threatened and travel is clear. It reads public diagnostic player/enemy/terrain data and actual offered upgrade choices. No hidden mutation, save editing, time scaling, modified rules, free weapons or debug invulnerability. CLI `tests/run-midnight-hunt-skilled.mjs` reproduces runs.

- Default seed: WON 497.35s, score 112,691, 2,541 kills, level40, 46 successful dash inputs, HP 154/154. Five earned max-level weapons (Wand/Sword/Bow/Moon/Charms), all 13 waves and 14 enemy types.
- Seed4321, different ordinary build: WON 517.28s, score 117,652, 2,613 kills, 55 dash inputs, HP 131/136, level42. Five max-level weapons (Wand/Sword/Comet/Charms/Bow).
- Seed4321, preference for the new Flame Path whenever legitimately offered: WON 493.53s, score 111,559, 2,463 kills, 60 dash inputs, HP 172/172, level45, five max-level weapons (Wand/Comet/Charms/Bow/Flame Path). Actual earned Flame Path evolved to level5. Midgame visible peak56, late peak109, late visible average47.455. This is the primary full-win regression with the original >=24 mid peak, >=50 late peak, and >=25 mean thresholds unchanged. Encounter-order assertions include the early archer while preserving all 13 regular wave introductions. Idle pilot still loses.
- Independent ordinary utility/defense build stress (same production rules and actual joystick): wave13, 706 kills, mid peak165, late peak164, late-visible mean106.70, peak live enemies 176 (exact existing cap, never exceeded); no game modification to create or sustain the horde. Keeps original density thresholds independently; explicitly not a claimed victory.

## Integrated native checks

All four isolated muted Electron scripts exited 0 and reported no renderer errors: `verify-midnight-hunt-native.cjs` (13 restored pending upgrade, continuation, portrait/touch and save checks); `verify-midnight-hunt-world-native.cjs` (13 forest/snow/sand, transitions, inside/outside, shallow/deep and hero/enemy canopy, portrait captures); `verify-midnight-hunt-effects-native.cjs` (3 moving flame, real damage, frost/meteor hostile AOE, 48 patch cap, 100 foe synthetic draw and portrait checks); `verify-midnight-hunt-bosses-native.cjs` (3 windup/archer/imp/death/chest/key scenarios). Terrain script initially reported QA module not defined: corrected test harness to explicitly wait for actual module initialization; no production change, then passed. Representative native screenshots inspected. Effects stress timing 23.28 ms with 48 patches versus 25.06 ms without; synthetic draw timing only, no physical hardware FPS claim. See respective report.json files in test-output.

Full targeted source unit suite: normal survivor, world, effects, enemy actions, cabinet, sprite atlas, persistence tests. Primary winner and utility stress are separate real playthroughs; preserve original assertions, no weakened thresholds.
