# Mixed crowds in source Electron

Wildbound_worlds at 42689d83 with uncommitted source changes. No desktop package or shortcut change. The earlier 49 FPS figure was a four-wave house test with just 24 centers on screen at the end. It does not measure a mixed crowd of 100.

Run `Test 100 Enemies.cmd` from the checkout. Enter a kind, a comma-separated rotation, or counts like `wolf:60,archer:40`. Enter `list` for registered kinds. For the same test directly, run local Electron with `. --mute-audio --gameplay-fps-test --wide --roster=wolf,spider,archer,beetle --frames=60`. The test uses a disposable profile, seed 273, one stationary player, the forest arena and a 1775 by 975 window. It refills health on living subjects, including opponents that attack one another. It does not resurrect dead units. It exercises creature initialization rather than the full event scripts. Boss stages, water requirements, pack formations and encounter-specific logic still need dedicated scenes.

Mixed actors now use the movement grid, including updates after actor-specific movement and fallback to the live list on summons. Approach decisions and direct steering are staggered while collision checks and committed attack timing stay live. Spider rival selection skips unnecessary rays. The renderer shares compatible locomotion frames, bounds individual pose storage and reduces shadows and local lighting in dense views. Custom rigs and special actions can still be expensive.

## Verification limits

Final 0.75 zoom runs recorded 100 alive and in camera bounds at every sample, without renderer exceptions. This measures actor centers, irrespective of occlusion. Both runs lost window focus and failed the benchmark focus check. Results are diagnostic only.

| Roster | Intervals | FPS | Median ms | p95 ms | Worst ms | Median simulation / drawing ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Skeleton | 30 | 3.46 | 287.0 | 454.1 | 510.4 | 181.9 / 83.2 |
| Wolf, spider, archer, beetle, 25 each | 60 | 1.95 | 495.9 | 626.2 | 881.7 | 300.7 / 177.3 |

Local reports are in test-output/crowd-one.json and test-output/crowd-four.json. Both reached the 15-tick catch-up limit. The earlier mixed baseline included a house, different camera and dying enemies, so it cannot establish a speedup. Repeat under stable foreground conditions before comparing. BUG-00273 remains open. No sustained 60 FPS, universal combat coverage, split-screen or controller certification.

Final current-checkout Node run passed 132 tests across crowd-arena, zombie-horde, enemy-group-combat, enemy-systems, enemy-separation, enemy-roster-combat, combat-animation, combat-tactics and creature-additions. The arena test initializes 100 instances for each of 125 selectable kinds. The mausoleum is an encounter structure and is excluded. Spawn checks do not simulate each kind's abilities.
