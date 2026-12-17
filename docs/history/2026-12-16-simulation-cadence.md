# Mixed crowd timing, 2026-12-16

Modified source on Wildbound_worlds 42689d83. No package or shortcut changes. Run Test 100 Enemies.cmd from the root and press Enter for muted local Electron with a temporary test profile. No normal or preview save needed.

A slow draw previously allowed 15 fixed simulation ticks before the next draw. FixedClock now drops whole overdue ticks beyond three and keeps fractional time. Normal player and combat steps remain 1/60 simulation second. Staggered movement and decisions apply to common crowded pursuit paths. Special actions and close combat can still run each tick. Reuse routes, batch ambient updates, lower optional visual work under pressure and restore it after recovery. Interpolation affects presentation only. Benchmark reports simulation speed and peak ticks. --legacy-clock is a benchmark-only control on current code.

174 tests passed across 15 suites including cadence, combat, environment, movement and siege. Checked the arena capture. Measured 60 intervals after warmup, 1762x938, 0.75 zoom, 25 each wolf/spider/archer/beetle, stationary player and health replenishment. All 100 alive and inside camera bounds throughout, overlap possible. No renderer exceptions. Local test-output/clock-*.json results (FPS, p95 ms, simulation rate, focus)

- base before edits 2.45, 553, 61%, unfocused
- cap only 4.79, 317, 24%, focused
- post full 5.30, 247, 27%, focused
- repeat and final full 6.62 / 5.53, 214 / 238, 33 / 28%, unfocused
- control current code with old clock 2.68, 510, 67%, unfocused
- control2 current code with old clock 8.30, 264, 97%, focused

Unfocused runs fail the harness focus check. Machine load and combat progression varied. No reliable overall FPS gain established. Three ticks limit game speed below 20 FPS. In post the median draw alone took 106 ms and simulation took 67 ms per frame. Profile both under stable load before claiming a win. 60 FPS, full-speed gameplay, hardware input feel and arbitrary rosters remain unverified.
