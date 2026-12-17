# Homestead zombie siege

Local source over 42689d8388a133656f40f0ad339c00668e54dc6b on Wildbound_worlds, with concurrent uncommitted world, rendering and zombie role changes. No package, commit, shortcut replacement or profile migration. No claim about alphav0.78.

## Playing and reproducing

Open Play Zombie Siege.cmd from the repository root. Choose 1 to 5 for 10, 25, 50, 75 or 100. This launches local Electron against source with a temporary keyboard profile and muted audio. In a running source game near the Wild Lands house, use Pause → Developer tools → Developer cheats → Events & party → Homestead zombies → Start zombie siege. This second route persists to the current expedition. The normal wild-4 draw still has three zombies. The 100 option releases 25 at a time every 15 simulation seconds or on an early clear. Wave state lives on the board quest. Surviving enemies carry forward.

Run node_modules/electron/dist/electron.exe from the root with the following arguments. All paths use the regular game loop, temporary profile and muted audio.

- . --mute-audio --gameplay-fps-test --play-siege=100 --check-siege
- . --mute-audio --gameplay-fps-test --horde=100 --mode=waves --frames=20
- . --mute-audio --gameplay-fps-test --horde=100 --wide --frames=20

The wave probe clicks the real developer controls, keeps the player alive and samples until the last wave starts. The stress probe releases all actors immediately and widens the camera. The optional --arena flag selects a separate test scene with skeletons and --mode=mixed varies the roster. The 200 and 500 stress sizes are for exploration and can overwhelm the renderer. Never use the personal profile for benchmarks.

## Findings

The CPU profile showed repeated contact scans, terrain queries and actor painting. Changes include ordered spatial queries, staggered distant sight and movement, a worker-generated shared field toward exterior entrances, reuse of native zombie poses and shadow geometry, conditional WebGL2 batches between depth boundaries, projectile filtering and a bounded pool for particle emitters. Customized, lit or injured actors can fall back to ordinary rendering. Final positions still use native movement collision. Earlier reviews found zombies stacking against walls and a hidden defeat label. The revised pass uses actual doorway approaches and an independent wave counter. The practice path initializes its own renderer and waits for the terrain before placing the first wave.

Focused Electron, one keyboard character, 1762 × 938, dynamic shadows on. Test-output JSON records app draw completion intervals, not monitor presentation. Other work and test processes were active, so these runs do not isolate the effect of a single change.

| Scene | Intervals | FPS | Median ms | p95 ms | Worst ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Four waves at 1× | 365 | 8.45 | 105.2 | 224.7 | 312.3 |
| 100 simultaneous at 0.46× | 20 | 1.78 | 565.4 | 639 | 648.5 |

The wave run reached 100 alive, 30 in frame at the end. The wide test had 100 live centers in the camera bounds throughout, irrespective of occlusion. Worker and instanced submissions were recorded. The final wide sample checked 586 separation pairs. Median simulation was 255 ms per rendered frame with 15 catch-up ticks. Median drawing cost was 284 ms, including 199 ms for subjects. Reports are local in test-output/gameplay-fps-house-100-waves.json and test-output/gameplay-fps-house-100-hunt-wide.json. Initial 1× CPU profile averaged 0.38 FPS with all 100 spawned at once and a different roster, camera coverage and system load. It is not a matched comparison.

The focused Node suite passed 102 tests across zombie-horde, creature-additions, enemy-separation, homestead-board, wild-board-deck, particles, particle-budget, ground-projectiles, projectile-water, flame-arrows, contact-shadow, realtime-shadows and structure-destruction. It includes a Wild Lands checkpoint round trip, both wave transitions, ordered collision comparisons and the first eligible spell hit.

## Follow-up after the unplayable siege report

Modified source on Wildbound_worlds at 42689d83, no new packaged build. Launch Play Zombie Siege.cmd from the repository root with option 5. It uses muted source Electron and a disposable character outside the normal and preview saves.

Native pose painting and shadow passes were expensive, even with a live cache. Twelve generated sheets under assets/siege cover the regular variants in eight directions. Rebuild with source Electron using --mute-audio --gameplay-fps-test --bake-siege after changing the rig or painting code. The generated src/siege-frames.mjs checks the motion data, outline and art revision. Incompatible or unusual poses fall back to the rig. The Bellkeeper still uses live attacks. Sheets preserve draw order using Canvas subrectangles. The siege trades animated grass, cloud, leaf and projected shadows for simpler ground contacts. Distant reflections and wakes are skipped below 0.75 zoom while nobody swims. Blocked distant enemies retry after a short stagger. Nearby movement and attacks bypass the delay.

Focused muted Electron, 1775 by 975 window, seed 273, player walking inside and health replenished. The normal four-wave run averaged 49.15 FPS over 2379 intervals, p95 34.8 ms. The final five simulation seconds averaged 49.87 FPS, 100 alive and 24 centers in view at the end. The final simultaneous wide run at 0.46 zoom averaged 14.18 FPS over 180 intervals, p95 110.4 ms, 100 centers in view throughout. Median draw was 42.4 ms including 32.6 ms for subjects. The prior run before dropping distant reflections averaged 14.91 FPS. Ground cost fell but total frame rate did not improve. Reports are test-output/gameplay-fps-house-100-waves.json and gameplay-fps-house-100-hunt-wide.json. Runs vary with load. The empty wide diagnostic lost focus. No stable 60 FPS, full combat clear, controller or split-screen verification.

Practice startup with --play-siege=100 --check-siege reached play with 25 alive and no renderer errors. All 63 tests passed in zombie-horde, enemy-separation, homestead-board, creature-additions, water-coverage, water-reflection-impacts, contact-shadow and realtime-shadows. BUG-00273 remains open.

All five presets spawned in Electron. The 10 and 50 runs lost focus and do not establish performance. Practice startup reached wave one with 25 live actors. The 60 FPS target remains open. Further work needs a stable isolated measurement of scene rendering and simulation catch-up, including cache misses during turns. No manual full clear, hardware controller, split-screen siege, 200 or 500 validation, mixed-arena comparison, whole-game suite or release verification.
