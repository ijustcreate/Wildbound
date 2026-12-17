# Crowd path checks and Wilds visibility

BUG-00273, modified Wildbound_worlds 42689d83. Source only. No desktop package or shortcut change. Test 100 Enemies.cmd with Enter, or local Electron . --mute-audio --gameplay-fps-test --wilds-run. Disposable test profiles.

Profiled the mixed fight and southbound Wilds run. Body contact discarded long approach rays and failed routes repeated scans. Preserve short steering hints while keeping real movement checks live. Distant melee approach and ranged steering can sample sight. Do live shot checks before windup. Queued enemies can defer another shot check within their existing wait only while the group is still busy. Reuse station and structure lookups for small Wilds encounters and music scans. No changes to clock, health, enemy counts, artwork or game speed in this pass.

Muted Electron, same source snapshots and clock with four files changed. Verified final hashes match shared files. Local test-output/wind-*.json pairs. Canvas 1762x938, single camera. CPU load varied with other desktop tests.

- controlFight / finalFight focused. Mean 2.31 to 4.82 FPS, p95 595 to 438 ms, simulation 99.9% to 99.7%. All 100 inside camera and alive throughout, 25 each wolf, beetle, spider, archer. Earlier unfocused preliminary pair before last changes 6.95 to 6.57 FPS.
- controlRun / finalRun unfocused, failed focus acceptance. 6.51 to 6.83 FPS, p95 328 to 216 ms, simulation 98.7% to 100.4%. South from (5126,5020) using steering inputs. 1317 units forward, two detours and three pursuing slimes, zero stopped ticks on final run. Does not cover the streaming boundary.
- 245 regression checks plus one navigation test passed before the final refinement. 119 focused tests passed afterwards including new path reuse and live shot test. diff --check passed.

No reliable magnitude of improvement across hardware loads. Still far from 60 FPS. Renderer profile still shows expensive player outline painting, actor rendering, scenery and collision. Hardware input feel and longer streaming trips unverified.
