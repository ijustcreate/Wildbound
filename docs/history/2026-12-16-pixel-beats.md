# Shared animation timing and slow frames, December 16

Modified source on Wildbound_worlds 42689d83, no commit or package. Test 100 Enemies.cmd (Enter) or source Electron with --mute-audio --gameplay-fps-test --wilds-run. These use disposable test profiles. No normal or preview saves changed.

The previous cap advanced at most 50 ms per draw. Play now combines missed 60 Hz steps into updates no longer than 50 ms, at most 500 ms total per draw. Up to 250 ms of extra time can be recovered in 50 ms increments. Longer stalls can still lose time. Combat under heavy load uses larger steps, so collision and input feel need playtesting. Presentation skips interpolation when behind.

Shared 60 Hz subdivisions for player gait, grass, shrubs, branches, leaf texture, fire, water, cloud shadows and distant sway. Scripts use staggered offsets and reuse branch and shrub calculations. Existing independently authored animations may differ. No matching wind animation review found, used existing Wildbound forest and arena art. Checked captures at normal game camera. Vegetation cost in isolation remains unmeasured.

254 tests passed in 28 suites and the six pixel beat tests passed separately including the added hitch recovery case. Renderer imports on shared source. Concurrent vehicle import failed temporarily, then loaded after vehicle source appeared. Tests used isolated unbundled copies with the clock and animation differences applied to the same surrounding source. Other Electron jobs varied. Final pairs were unfocused, so the focus acceptance check failed. No renderer exceptions in these reports. 1762x938 canvas. Local test-output/wind-*.json pairs with FPS, p95 milliseconds, measured game seconds per real second.

- arenaOld 5.06 / 262 / 0.253 to arenaNew 3.11 / 496 / 1.015
- mixedOld 4.61 / 278 / 0.230 to mixedNew 1.87 / 616 / 0.930
- southOld 3.87 / 361 / 0.194 to southNew 2.88 / 568 / 0.952

60 intervals in forest arena at .75 zoom. 25 each wolf, spider, archer, beetle. Living health replenished, 100 alive and in camera throughout. Simulation time now competes with drawing. Short samples include partial frame timing effects. In Wild Lands at zoom 1 started at (5126,5020), steered south via movement inputs for about ten game seconds. 1312 to 1357 units forward, no stopped ticks, three scripted slime encounters entered hunt range each time. New run took a 0.145 s detour. Earlier course from y=5639 exposed extended sideways movement near the y=6400 stream boundary. Collision blocks pending regions. Final course intentionally stays within the starting section. Streaming queues, incomplete terrain detail, 60 FPS, consistent real time and arbitrary mixes remain open.
