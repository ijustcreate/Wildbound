# Rendering performance review and changes for BUG-00278 through BUG-00283

The original CPU profiles showed repeated clothing and helmet pixel reads in the crowded house, repeated rider mask geometry on the train, and per-pixel work in forest effects and fog. The desktop launcher identified alphav0.51 at the start. These are source changes on a modified e8e9ed35 checkout, without a new desktop package, save changes, or quality-setting changes.

## Scope by original recommendation

- 1–5. Use readback-friendly scratch contexts, bounded pools and separate equipment and limb caches. Match recorded raster commands exactly across helmets, retain frequently used entries, and skip repeated recording of fixed boots and gloves. Rotations and placement stay in the existing drawing path.
- 6–8. Cache opaque subgroups by membership and per-car part transforms by frame. **7 uses a narrower optimization.** Cropping before occlusion changed 138 train comparisons. The final code preserves all foreground geometry and limits the final copy to the visible viewport where the transform permits it. The original exact pre-mask crop was rejected.
- 9–16. Check repeated light-field inputs without rebuilding signatures on every hit. Reuse fog lattice values, exact double-precision ray products, elevation, footprint selection, actor distances and typed pixel views. Only upload changed shadow rows on the private retained canvas.
- 17–22. Retain drop definitions, puddle geometry and portal coordinates. Calculate reflection and wind terms by row or column, and reuse interpolation weights for both fog velocity components.
- 23–26. Replay ordered cave shading commands, reuse tree displacement patches, clip glow iteration to the buffer, and reuse deterministic leaf parameters.
- 27–30. Share loot selection with prompts for one view, cache label measurements, skip follower deduplication storage when empty and resolve controlled units once per actor queue.

## Checks

336 tests across 55 targeted files plus three new reuse regressions passed. 188 muted Electron train-layer probes passed. 805 muted Electron pixel/cache checks passed against the source snapshot, including 280 train cases, 64 equipment cases, 30 fog frames, 40 shadow cases, 30 cave cases and 144 effects comparisons. The existing cached-car tests retain their one-channel tolerance. The new comparisons require exact results. Four initial water tile checks differed during asynchronous shader initialization. The test now waits for both shader modes to match. Game water code is unchanged.

## Measurement

The snapshots differ in the 14 intended runtime modules. The control includes unrelated work already present when this assignment began. The paired Electron harness uses independent muted test windows and profiles, seeded scenes at 1426 × 754, 60 warm steps, then 12 alternating blocks of five measured steps per implementation. Each update advances 1/60 second. Loop time includes the task yield. It is not presentation FPS. Other workloads were active, so small changes are inconclusive. Hardware playtesting and the complete suite are unverified.

The first paired run stalled during railway loading. A second renderer crashed while switching to trains after the first six measurements. Fresh Electron runs for each train scene completed. The harness now starts railway comparisons in separate processes by default. Local reports are in `test-output/performance-audit/{final283,train-interior-283,railway-split-283}/report.json`. Pixel and cache results are in `test-output/performance-audit/pixel-accuracy/report.json`.

The last measured frame matched exactly in each scene, as did sampled player and enemy positions, time, health and state. Earlier runs saw differences in close forest and train snapshots that did not reproduce in these final measurements. This does not prove every frame matches.

All times below are milliseconds, control to candidate.

| Scene | Draw median | Draw p95 | Update median | Loop median | Loop p95 | Worst loop |
|---|---:|---:|---:|---:|---:|---:|
| forest-close | 42.1 to 43.2 | 58.1 to 57.9 | 4.4 to 4.4 | 49.1 to 49.9 | 89.1 to 103.4 | 146.8 to 107.3 |
| forest-rain | 64.9 to 60.8 | 90.1 to 87.3 | 5.9 to 5.2 | 76.2 to 67.1 | 100.9 to 94.1 | 173.1 to 129.1 |
| house-combat | 335.6 to 213.0 | 461.2 to 242.5 | 52.6 to 53.3 | 392.2 to 269.3 | 518.9 to 320.7 | 696.7 to 365.9 |
| shadow | 79.3 to 77.1 | 102.5 to 87.3 | 7.2 to 7.5 | 87.3 to 85.2 | 113.5 to 97.3 | 479.6 to 451.6 |
| caverns | 26.5 to 25.3 | 39.0 to 36.4 | 3.2 to 3.2 | 38.7 to 35.8 | 94.3 to 97.3 | 105.9 to 111.9 |
| tv-arena | 22.4 to 22.9 | 25.8 to 29.8 | 0.4 to 0.4 | 25.4 to 26.3 | 82.4 to 82.6 | 104.0 to 92.4 |
| train-interior | 64.1 to 57.1 | 142.7 to 118.4 | 2.9 to 2.7 | 70.2 to 66.6 | 176.9 to 206.1 | 231.1 to 233.6 |
| railway-split | 58.6 to 58.4 | 77.6 to 78.2 | 4.2 to 4.1 | 65.1 to 64.7 | 83.7 to 84.8 | 107.1 to 91.0 |

The clearest change was crowded combat, where median draw time fell about 37%. Median rendering in the close forest and TV arena was slightly slower, and several loop tails were worse. Treat the other small differences as uncertain. The high absolute times still warrant follow-up on a quiet machine.
