# Wildbound · project structure and desktop measurements

See the [continuity checklist](../WILDBOUND-CHECKLIST.md) for the original requests and remaining work. Branch Wildbound_worlds, modified source at 42689d8388a133656f40f0ad339c00668e54dc6b. No commit, push, profile migration or web release. The normal desktop shortcut Wildbound (alphav0.74).lnk calls Play Wildbound.cmd with `-BuildDirectory "dist\alphav0.74\Wildbound-win32-x64"`. The muted automated game uses disposable profiles. Packaged via scripts/package.cjs after focused checks. Verified metadata, manifest, nine source hashes, icon, shortcut and launcher.

## Three roles

1. **Technical director**. Grouped 21 internal modules under five folders for Reedwatch, the sister temple, cemetery, character features and railway art. All matched .73 after resolving import paths. The new grass helper also lives under rendering. There are 1494 files directly under src, down from 1515. This is a first migration. The remaining files still need individual dependency and workflow reviews.
2. **Technical artist**. The [map](../PROJECT.md) connects source artwork, reference, shared rigs, procedural art and test areas. The game keeps its existing art, asset URLs, character scale and launch paths. Art and saves were not migrated.
3. **Release engineer**. Moved all 32 historical reports into the [archive](../releases/README.md) with corrected links. Root file count went from 93 to 61. Added seven discoverable test groups and import checks for the runtime. The Node runner passed 316 tests across seven groups plus two layout tests. A final overlapping subset passed 48 tests. Packaging parsed 1787 runtime files and checked 7550 relative static imports. npm was unavailable on PATH, so the underlying Node commands ran directly. The complete suite, dynamic paths outside the tested routes, web and other devices remain unverified.

## Changes under test

- **Skip idle work and reuse geometry.** An unchanged grass list with the same ordered patch identities, positions and root heights reuses its spatial index. Dynamic state and geometry checks continue. Compare the old full filter with the index on 512 fixed patches over 48 cells and 300 iterations. Median across seven timed rounds fell from 13.97 to 0.73 ms per 300 iterations. This synthetic timing excludes rendering. Tests cover negative cells, boundaries, reordered patches and root edits.
- **Batch instances.** A second matching set of background buffers can be concatenated on the GPU in painter order. Keep the original foreground tests and individual fallback during change or above 4 MiB. The hidden 80-frame cemetery replay submitted 102030 instances in both versions. Calls fell from 608 to 38 and the extra buffer held 85920 bytes. This does not include driver storage.
- **Simplify raster work.** When stroke width equals one, distances squared above two contribute zero to both the painted overlap and transparent edge. This leaves eight possible neighbors instead of twenty. Skip the last canvas blend only if the final stamp has already consumed all drawing. Ten-resident lab copies fell from 433 to 423 and requested pixels from 5154167 to 3598967. Seven-round medians varied from 34.6 to 41.4 ms and 28.6 to 28.9 ms in two trials against .72. No demonstrated timing win here. The latter trial also included a tail-only variant at 29.6 ms.
- **Protect visible images.** Both cameras pin their visible water. Forecast hits leave eviction order alone. At 130 MiB of simulated demand on a 128 MiB cache the earlier policy kept neither visible water tile. The new one retained both and the recent asset, dropping a 60 MiB forecast item. This replay uses synthetic sizes. The ready counter omits other memory and pinned items can exceed the budget.
- **Remove a questionable optimization.** Retain within-scene pose sampling. Drop the .73 idle-canvas recycling experiment because fewer surfaces did not establish better frame delivery. The separate .72 control also slowed. This is not proof that recycling caused the regression.

## Packaged gameplay

Use the [six-scene procedure](../PROJECT.md#reproduce-the-six-scene-desktop-report). Live game loop, seed 273, scripted two-player movement, Intel Iris Xe, 1762 × 938 canvas at 1× with dynamic shadows. Measure completed draws after 90 ready warmup draws. Regional and world-edge placements start just inside the boundary, with a 20-unit inset for playability. Train tests use the outermost walkable longitudinal coordinates in cars 0 and 4. The distance changes during movement. Neither monitor presentation nor physical controllers were measured.

| Scene | Intervals | .72 FPS | .74 FPS | Median ms | p95 ms | Peak ms | Worst draw in warmup ms | Max distance |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Reedwatch | 360 | 10.79 | 11.36 | 81.2 | 132.5 | 152.1 | 943.7 | 190 |
| Cemetery | 120 | 34.38 | 30.31 | 31.4 | 47.0 | 85.2 | 524.6 | 154 |
| Train | 120 | 10.91 | 13.66 | 63.6 | 131.2 | 189.8 | 312.6 | 1270 |
| Reedwatch distant | 120 | 12.54 | 12.18 | 72.4 | 134.1 | 160.9 | 554.3 | 16213 |
| Cemetery distant | 120 | 32.66 | 30.07 | 32.3 | 44.8 | 90.9 | 254.5 | 18050 |
| World ends | 120 | 37.10 | 37.24 | 26.3 | 33.4 | 46.3 | 200.9 | 24683 |

All six windows were focused and muted with no reported renderer errors. Both riders stayed aboard for 4507.5 distance units. All 960 steady intervals failed the 16.67 ms budget. The post-build source tool scripts/project/desktop-report.cjs reads the raw JSON beside the executable and returned exit code 1 with --require-60 as intended.

## Adversarial review and next work

1. **Are the timing differences caused by these changes?** Unknown. The benchmark uses live time, so different frame rates cover different route lengths. Nearby cemetery slowed 11.8%, distant cemetery 7.9% and distant Reedwatch 2.9%. Repeat alternating builds and use a second deterministic replay keyed to simulation ticks. Keep wall-clock gameplay as the acceptance test.
2. **Which cost still dominates?** Subjects average 52.3 ms in Reedwatch, 47.0 on the train and 46.0 in distant Reedwatch. They took 167.9 ms in the worst train frame. Break that stage down by actor, color and part-mask copies, upload and GPU wait. The train-ground pass averages 14.6 ms in Reedwatch and 12.6 on the train. Simulation alone averages 10.3 ms near Reedwatch. The world-edge case has 9.6 ms outside named stages. Separate scheduling from compositor delay before assigning a cause.
3. **Is memory solved?** No. Train ready assets rose from 48.0 to 58.4 MiB. JS heap buckets ended at 239 or 269 MB. Neither measures total video memory. Replay a full round trip with both views. Count allocations and evictions, measure the upper bound after repeated entries and check context loss. The GPU batch only helps when consecutive back layers have identical ordered chunks.
4. **Did quality hold?** The 176-pose sheet matched .70 with 25924768 requested copy pixels versus 671514624 originally. The idle sheet matched .72, all 80 outline cases matched .70, and the 1522 × 754 cemetery frame matched the original reference. Eight edge, 16 silhouette and 12 worker comparisons passed. These are sampled images. Moving full scenes, other hardware and future edits remain unverified. No visual upgrade is claimed.
5. **Can the project promise 60 everywhere?** No. All six cases fail before accounting for startup. Include cold transitions, combat, extreme equipment, editing, other GPUs and longer sessions before considering any broader claim. No percentage of organizational improvement or world-first novelty was measured.
