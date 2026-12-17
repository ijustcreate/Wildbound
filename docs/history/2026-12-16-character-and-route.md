# Wildbound desktop performance · 16 December 2026

**The 60 FPS requirement failed.** This report follows the [work ledger](../WILDBOUND-CHECKLIST.md), [earlier six routes](2026-12-16-project-and-desktop.md) and [13 sourced ideas](2026-12-16-paint-experiments.md).

See the [final .78 results](#final-numbered-build--alphav078) for the latest package.

## Where the slowdown comes from in .77

Both players started at (8200,7050). One left by the front door, ran south through forest and reached beach terrain. The other left via the backyard and turned east in the north maze corridor. The north route still classifies as house biome. The benchmark starts with the tutorial ward unlocked in a disposable expedition and stages one ordinary board slime per player. It drives movement, interaction and melee through inputs. Both targets lost 46 HP. Encounters began on ticks 384 and 339, ending on 454 and 414. The maximum separation reached about 2302 units. No player save or existing quest was needed.

| House run, equal frame counts | Early | Middle | Late |
|---|---:|---:|---:|
| FPS | 48.77 | 28.45 | 24.81 |
| Mean interval, ms | 20.50 | 35.15 | 40.31 |
| Draw, ms | 15.84 | 24.96 | 27.12 |
| Subjects within draw, ms | 9.90 | 12.79 | 17.30 |
| Ground, stations and track within draw, ms | 1.49 | 4.26 | 4.23 |
| Map and clock within draw, ms | 0.21 | 0.19 | 0.17 |
| Simulation, ms | 2.16 | 5.36 | 7.40 |
| Simulation ticks per interval | 1.22 | 2.10 | 2.43 |
| Cost per tick, ms | 1.77 | 2.55 | 3.05 |
| Outside measured update and draw, ms | 2.50 | 4.83 | 5.80 |
| Enemy array at end | 6 | 24 | 24 |
| Effects at end | 0 | 9 | 0 |
| Discovered cells at end | 43 | 92 | 122 |
| Map click targets at end | 1 | 1 | 1 |

The extra 19.81 ms consists of 11.28 ms drawing, 5.24 ms simulation and 3.30 ms elsewhere within rounding. The shared camera occupied 136 measured intervals and two cameras occupied 286. Mean drawing rose from 15.00 to 26.30 ms between these groups. More world work raised cost per tick. Slower frames also required more fixed updates to keep up. The game already retains discovered terrain in an incremental path and resets hit targets per frame. Map cost peaked at 1.6 ms in this route. It includes the clock and excludes asynchronous terrain preparation. No fog or markers were removed.

Enemy spawns run a proximity check about every 0.35 simulation seconds. Ambient enemies can remain active up to 1660 units from either player. A focused test alternated two players between jungle and ice 12 times. One wounded mob remained while the second player stayed, then slept and returned with its HP intact. At most 24 ambient enemies were live. Saved keys settled at 40 and remained there over the last eight trips. This isolates spawn bookkeeping. It does not measure retention in every quest, region or GPU cache.

The train slowed from 15.31 to 9.32 FPS with zero enemies in all three end snapshots. Its subjects stage rose from 38.26 to 80.90 ms. The map stayed under 0.32 ms on average in each third. The earlier .76 train recovered from a 5.26 FPS middle third to 10.46 FPS at the end. Train locations and streaming loads vary. At Reedwatch in .77, ready assets grew from 2.5 to 22.3 MiB and FPS rose from 13.81 to 14.69. A universal memory leak is unproven. Ready bytes exclude many JS objects and GPU resources.

## Desktop measurements

Intel Iris Xe, two players, 1762 × 938 game canvas, requested 1775 × 975 window, 1× zoom, dynamic shadows. Fresh muted profiles, no competing Wildbound instance at launch, no focus loss or reported renderer exceptions. The numbers measure intervals between completed draws in the actual game loop, excluding startup. The test uses scripted inputs. It does not count physical display presents.

| Scene | .74 FPS | .75 FPS | .76 FPS | .77 FPS | Median ms | p95 ms | Worst ms | Worst warmup draw ms | Late / measured | Max distance |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Reedwatch |11.36|6.04|8.49|14.20|69.4|85.5|130.0|893.9|360/360|188|
| Cemetery |30.31|14.28|24.30|29.45|32.6|48.8|71.4|543.6|120/120|154|
| Train, cars 0 and 4 |13.66|4.47|7.27|12.04|72.6|152.7|207.9|320.3|120/120|1270|
| Reedwatch distant |12.18|6.29|10.82|14.25|66.5|92.0|152.3|937.6|120/120|16219|
| Cemetery distant |30.07|15.19|16.94|30.99|30.0|45.7|60.9|561.9|120/120|18028|
| Opposite world edges |37.24|17.76|21.09|36.25|26.0|39.7|81.3|206.4|120/120|24683|
| House split combat |—|—|—|31.23|32.6|50.1|82.1|366.0|384/422|2302|

| Mean ms | Interval | Subjects | Ground and stations | Simulation | Gap | Map | Interval minus subjects |
|---|---:|---:|---:|---:|---:|---:|---:|
| Reedwatch |70.43|44.67|9.09|7.50|5.09|0.27|25.76|
| Cemetery |33.96|18.86|2.03|4.97|5.23|0.32|15.09|
| Train |83.08|55.36|13.45|4.03|5.10|0.28|27.72|
| Reedwatch distant |70.20|36.36|9.69|4.73|13.41|0.26|33.84|
| Cemetery distant |32.27|11.50|5.06|3.92|6.41|0.27|20.77|
| World edges |27.59|0.52|7.43|1.91|10.93|0.25|27.07|
| House |32.02|13.34|3.33|4.98|4.38|0.19|18.68|

Subjects include sorted scenery and effects as well as actors. The last column holds other costs fixed for a sensitivity check. Faster rendering can change simulation catch-up and scheduling. Even halving subjects would leave Reedwatch around 48 ms under this assumption. The world-edge case points to time outside measured update and draw. A trace of compositor and GPU scheduling is necessary before attributing it.

## Changes and reproducible checks

- Correctness first. One exact idle surface per visible Reedwatch resident, bounded at 12 per animator, with the group cleared after leaving the cast. Two independent unlit moving poses per scene retain live illumination. At .74 nine residents missed 441 of 441 idle queries with no recurring miss key. In the 18-frame cast comparison .74 to .77, 180 distinct idle surfaces became 10, there were 36 moving pose hits, and 129543 nontransparent pixel observations matched. Submission median fell from 32.9 to 22.4 ms in that comparison. This is an isolated test with readback.
- Fitted clothing works on two rows and shared columns. The .74 to .75 test matched 54513 ordered rectangles across 96 poses. Style assignments fell from 120740 to 15196. Elapsed median fell from 56.43 to 31.43 ms. The 15-frame instrumented cast reduced fill style writes from 172049 to 73125 and image copies from 8895 to 7740. The .75 to .76 effect state guard reduced native filter and shadow reads from 100152 to 9380. The original support calculation remains for changed state.
- Bank geometry stores all three rounded water motion variants. The union conservatively rejects ribbons and adjacent blocks outside the drawing surface, with fallbacks for unsafe transforms and effects. 4608 phase comparisons checked the old drawing commands.
- The continuous inland edge mask no longer computes coastal distance that it discards. Offshore, a segment farther from a cell center than the closest by more than the cell diagonal cannot be nearest inside. Each distance can change by at most half a diagonal. The 512-unit grid uses a conservative 725-unit margin, unchanged distance arithmetic and full search outside its bounds. Compared to .76, all 305440 checks passed. Over 61088 surface queries, hypot calls dropped from 2192342 to 241002, with packaged module median time 64.0 to 27.0 ms. Unit-level timing excludes drawing.
- For station cutaways only position and train status are needed. Other decor no longer transforms any players. In two separate CPU-profiled house trials the estimated self time in stationPoint fell from 145 to 1.8 ms and segmentDistance from 271.8 to 35.3 ms per run. The initial source trial got 26.52 FPS and the .77 profiled trial got 27.80. The northern endpoint changed slightly between trials, and packaging, profiler overhead and machine load can affect both. These are directional observations. The controlled terrain comparison above isolates the math.
- A near Reedwatch source CPU sample placed roughly 46% of measured time in outline layer stamping. The two Canvas copies dominated. A pattern-based alternative cut the lab copies from 423 to 191 but increased ten-actor median elapsed time from 27.2 to 68.8 ms. Explicit canvas read hints both measured 27.4 ms. None shipped. An earlier atlas changed pixels. Changing everything to software painting changed blur results. The earlier leg cache cost more time.
- Verification for .77 included 124 focused tests before packaging, then 13 spawn and retention tests, 1788 syntax checks, 7552 static imports and 13 matching source hashes. The .70 to .77 outline run matched all 80 cases. The 1522 × 754 cemetery image had zero differing pixels. The edge, silhouette and worker checks passed 8, 16 and 12 comparisons respectively. Hidden-window image checks are excluded from gameplay measurements.

## Adversarial review and three engineering briefs

1. **Rendering engineer.** Break down the 189.1 ms subjects stage in the worst train frame into actor assembly, sorted scenery, uploads and waits. Require exact moving RGBA comparisons across hats, speech, weapons, light, editor revisions and reflections. A smaller call count can still lose. This applies the workload-first approach of [Mike Acton's Insomniac GDC clinic](https://gdcvault.com/play/1020472/Code-Clinic-How-to-Write) and conservative rejection inspired by [Masked Software Occlusion Culling](https://fileadmin.cs.lth.se/graphics/research/papers/2016/culling/). The implementations differ.
2. **World and simulation engineer.** Replay the same junction with one and two cameras. Keep damage, projectiles, audio, quest and follower behavior intact. Compare worker deliveries, active versus sleeping mobs, tick costs and a full return journey. Prioritize measured spikes across sessions following [Ubisoft's GDC profiling talk](https://www.gdcvault.com/play/1028767/Engine-Optimization-Powered-by-Big).
3. **Release engineer.** Alternate old and new builds, trigger encounters at matching positions, archive invalid attempts separately, and attach the first failing frame to its route. The input-driven route follows the testing principle in [Ubisoft Reflections' client bot talk](https://gdcvault.com/play/1026382/Automated-Testing-Using-AI-Controlled). [EA SEED's exploration research](https://media.contentapi.ea.com/content/dam/eacom/en-us/images/2020/08/seed-augmenting-automated-game-testing-with-deep-reinforcement-learning.pdf) suggests coverage beyond fixed paths. These are scripted inputs with no trained policy.

The .75 cycle overlapped another game for some trials. Three affected cases were repeated. Two .76 cases were repeated after lost focus. A GPU command buffer warning appeared at .77 Reedwatch process exit despite the completed report. No crash was reported. The underlying GPU behavior remains unverified. No claim of world-first performance, universal quality equivalence, minimum 60 FPS or 100+ FPS follows from this evidence.

## Handoff

See [commands](../PROJECT.md#reproduce-the-six-scene-desktop-report). The local .77 reports are in test-output/runs/alphav0.77/six-a1A8nr and repeat-xYqyAm. Branch Wildbound_worlds, modified working tree at 42689d8388a133656f40f0ad339c00668e54dc6b. The allocator built normal-profile alphav0.75, .76 and .77 through scripts/package.cjs with focused checks. The full suite was not run. No commit, push, web release, save migration or preview launch. Verified .77 manifest, executable version, launcher check, and desktop shortcut Wildbound (alphav0.77).lnk calling Play Wildbound.cmd with -BuildDirectory "dist\alphav0.77\Wildbound-win32-x64" and assets/wildbound-icon.ico.

## Final numbered build · alphav0.78

The train pass now keeps a drawing surface for each stable idle actor identity in the same bounded group as residents. Pose changes still repaint, the cache holds at most 12 entries per animator, and the group clears when no eligible actors draw. The actor probe stops at the final measured draw. Per-frame rail travel makes location-dependent spikes inspectable.

| Two-player scene | FPS | Median ms | p95 ms | Worst ms | Warmup worst draw ms | Maximum distance | Late / total | Dominant stage at worst |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| Reedwatch |12.44|77.3|106.4|144.1|1017.1|185|360/360|Subjects 95.5|
| Cemetery |25.76|36.3|60.4|72.4|638.0|162|120/120|Subjects 46.6|
| Moving train |11.85|75.2|161.5|215.5|356.7|1271|120/120|Subjects 172.2|
| Reedwatch distant |11.55|84.0|110.3|143.7|574.7|16206|120/120|Subjects 87.1|
| Cemetery distant |23.13|42.0|57.2|70.8|759.0|18033|120/120|Subjects 29.2|
| World ends |19.00|46.8|82.6|187.9|328.5|24683|120/120|Terrain 136.5|
| House split combat |25.86|38.4|59.6|100.0|293.0|2302|346/350|Subjects 52.4|

The original seven reports are under test-output/runs/alphav0.78/six-hxWyyz and repeat-2mJiJJ. They missed 1306 of 1310 intervals. The separate world-edge repeat in repeat-Ws0UNN ran at 40.05 FPS, p95 32 ms, worst 46.3 ms, 119/120 late. The report beside the executable for that scene is now the repeat. In the first run, frame 81 spent 136.5 ms in terrain between 8.4 and 6.1 ms neighbors. No mobs or effects, one map target and no increase in ready bytes on that frame. Frame 108 had 52 ms outside draw and simulation. This warrants tracing GPU and worker waits.

The house route reproduced the same encounters, damage, travel and effects cleanup. Equal frame-count thirds measured 31.80, 25.62 and 21.98 FPS. Draw rose from 23.83 to 30.34 ms and simulation rose from 3.95 to 8.90 ms. Fixed updates per interval went from 1.89 to 2.74 and each tick from 2.09 to 3.25 ms. The map went from 0.24 to 0.18 ms, peaked at 0.9 ms and kept a single target while discovered cells grew from 18 to 122. The worst interval was tick 736, after combat with 24 enemies and zero remaining effects. The house run has one staged enemy per player in addition to ordinary spawns. The 24 cap only applies to the ambient population.

The train ran at 8.36, 16.64 and 13.64 FPS by thirds despite ready memory increasing. Its two worst frames occurred at travel offsets 4132.5 and 4273.5 including warmup. No mob or combat effect was present. The .77 and .78 full runs covered 4789.5 and 5950.5 units including warmup. Future comparisons should start the timed section at the same track marker and score through the next fixed marker. The CPU profile is sampled and cannot identify a GPU wait with certainty.

The isolated .77 to .78 onboard replay matched 18 frames including idle gestures, speech and two players. It used 12 distinct idle surfaces instead of 46. Median submission was 24.5 versus 24.9 ms. The instrumented train probes had 1 allocation for 120 idle misses versus 154 for 154 misses. Actor mix, scenery and capture boundaries differed. Source train FPS reached 14.30 but the packaged run fell from 12.04 to 11.85. Keep this as a bounded allocation improvement only. All seven first-pass rates fell relative to .77, including scenes without a rider. Variation in identical code paths is material. The 60 FPS gate stays open. A command buffer warning appeared again at Reedwatch and the end of the train probe.

Both 18-frame replays matched, as did all 80 outline cases and the 1522 × 754 cemetery reference. 137 focused tests passed before packaging. Syntax checked 1788 runtime files and 7552 imports. Verified 13 source hashes, manifest, file metadata, launcher and normal-profile shortcut Wildbound (alphav0.78).lnk targeting Play Wildbound.cmd with -BuildDirectory "dist\alphav0.78\Wildbound-win32-x64" and assets/wildbound-icon.ico. The build uses modified source at the same commit as .77. See the source-only slow-frames.cjs tool for individual spikes and profile self times. No full test suite, long GPU soak, physical controller, monitor presentation timing or exhaustive visual equivalence check.

