# Forest and Wild Lands traversal frame pacing

The last local play snapshot placed one explorer at (8852.86, 5813.68). The game was closed when profiling began. Muted Electron started the Wild Lands route at those coordinates and also ran a regular Forest route. Both used keyboard movement and dodges, one explorer, default dynamic shadows and a 1426 × 754 canvas. Each route recorded 180 simulation steps. The foreground window passed a 16.7 ms idle cadence check. Automated runs used isolated profiles.

## Causes and changes

- Entering view of the Forest river synchronously waited for the water surface and reflections to link their shaders. The CPU profile attributed about 215 ms to each link-status query on the first water frame. The renderers now poll for shader completion where WebGL supports it and draw their existing canvas fallbacks in the meantime. A still camera replaces cached fallback water as soon as the shader becomes ready. [WebGL shader completion extension](https://registry.khronos.org/webgl/extensions/KHR_parallel_shader_compile/)
- A 228.6 ms Wild Lands update profiled in combat spent 206 ms building a navigation collision grid. The search now samples cells as needed and shares collision results between searches for the same footprint. In 100 deterministic obstacle layouts, paths matched and collision probes dropped from 250,000 to 6,275. Focused regression tests cover the negative-coordinate grid and followers walking as close as possible to a blocked target.
- The Wild Lands renderer skipped trees while waiting for each worker raster. It now draws a cached low-detail preview or reuses the full sprite from the other zoom tier. Prefetch scans nearby regions and limits queued speculative jobs. Six species and growth forms were reviewed for aligned trunks and ground contact. At normal play zoom, all 180 cold-route frames drew scenery while prop work was pending, with zero missing props reported.

## Measurements

| Route | Delivered frame p95 before → after | Worst delivered frame before → after |
| --- | ---: | ---: |
| Forest | 83.3 → 66.6 ms | 499.7 → 216.6 ms |
| Wild Lands | 33.4 → 33.4 ms | 299.9 → 116.6 ms |

The exact first-water Forest draw fell from 491.6 to 82.0 ms. A separate candidate Forest frame had a 163.6 ms simulation sample. Warmed Wild Lands CPU update and draw median fell from 19.7 to 13.5 ms, and p95 fell from 34.3 to 20.0 ms over the same route with 12 enemies. The 228.6 ms combat outlier came from a separate baseline with 13 enemies. The Forest fixed-step CPU p95 was 55.4 ms before and 61.2 ms after in the separate hidden run. The measured routes still fall short of sustained 60 FPS.

The real worker caught up in both warmed runs. Visible startup coverage took 11.89 seconds before and 6.44 seconds after on that pair. Early ground and grass detail still arrived late in the cold run. The first worker job imports a large shared gameplay graph, and its startup time varied across runs. Distant views can still defer small foliage. These measurements used an Intel Core i7-1365U with Iris Xe graphics and simulated input.

Raw receipts, CPU profiles, and the repeatable harness are under `test-output/traversal-performance/`. The six-tree comparison is `test-output/foliage-preview/comparison.png`.

## Verification

The focused Node runs passed 52 navigation and 27 foliage, railway scheduling, and scene-layer tests. The muted Electron shoreline, railway-water, and swimming verifiers passed. The full suite was stopped after reproducing an existing equipment-navigation failure on frozen baseline source. The assertion expects Up from Head to wrap to Feet. The existing Pet Care action takes focus at that input in both snapshots.

## Desktop build 1.2.198

The build was packaged at `2026-11-26T01:42:20.433Z` from modified `Wildbound_worlds` source at `a5537f3d36015b49f44f3073354d6e1d1329f98f`. Packaging syntax-checked 1,315 runtime files. The executable at `dist/1.2.198/Wildbound-win32-x64/Wildbound.exe` passed the isolated muted lobby boot. Nine runtime files match the tested working source by SHA-256.

The normal-profile `Wildbound Worlds (1.2.198)` shortcut targets `C:\Users\New User\Desktop\Wildbound\Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.198\Wildbound-win32-x64"`. The pinned shortcut and default launcher checks both selected build 1.2.198. The local verification receipt is `test-output/traversal-performance/desktop-receipt.json`.
