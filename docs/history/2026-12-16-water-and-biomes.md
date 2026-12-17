# Water sampling and terrain reuse in alphav0.96

## Reproduction and measurements

The normal desktop shortcut Wildbound (alphav0.96).lnk targets
`Play Wildbound.cmd -BuildDirectory "dist\alphav0.96\Wildbound-win32-x64"`.
The executable and manifest passed the launcher check. The icon points to
assets/wildbound-icon.ico. Branch Wildbound_worlds, modified source at
42689d8388a133656f40f0ad339c00668e54dc6b. The allocator packaged .96 with
--bundle-terrain and --prepare-stock-rig. No commit, save migration or
web release. Build warning about SAFARI_HUNTER_GEAR remains. That expression
falls back to SAFARI_HUNTER_SET.

The .92 two-camera profile over 48 intervals at Reedwatch attributed 67.6 ms
per interval to stamp itself and 24.3 ms inclusive to drawCombatGround.
18.6 ms of the latter was the actor reflection callback. Do not add the
two totals because the reflection also runs stamp. The second explorer
already had 49 pose hits in 98 calls. At maximum separation the sampled
boundary and foreground waterfall passes took 8.35 and 3.38 ms. These
are offscreen CPU samples under variable load, with no FPS claim.
The profiling commands below use disposable muted profiles.

```
cd dist/alphav0.92/Wildbound-win32-x64
.\Wildbound.exe --mute-audio --gameplay-fps-test --diagnostic-hidden --cpu-profile --actor-probe --near --regional
.\Wildbound.exe --mute-audio --gameplay-fps-test --diagnostic-hidden --cpu-profile --actor-probe --far
cd ../../..
node scripts/project/scene-samples.cjs dist/alphav0.92/Wildbound-win32-x64/test-output/hidden/gameplay-fps-near-regional-profile-actors.json
node scripts/project/compare-water.mjs alphav0.94 alphav0.96 7
node scripts/project/compare-water.mjs alphav0.95 alphav0.96 7
node scripts/project/compare-pixel-spans.mjs alphav0.95 alphav0.96
node_modules\.bin\electron.cmd tests/compare-twilight-pan.cjs --mute-audio alphav0.94 alphav0.96
node_modules\.bin\electron.cmd tests/compare-terrain-workers.cjs --mute-audio --packaged alphav0.96 1
node_modules\.bin\electron.cmd tests/compare-moving-cast.cjs --mute-audio --sheet alphav0.95 alphav0.96
node_modules\.bin\electron.cmd tests/compare-moving-cast.cjs --mute-audio --sheet --aboard alphav0.95 alphav0.96
node scripts/project/run-desktop.cjs alphav0.96
node scripts/project/run-desktop.cjs alphav0.96 home-combat
node scripts/project/probe-scenes.cjs alphav0.96 far near-regional train
```

## How repeated work was removed

* Each tile has 16 × 16 water samples. Four neighbors determine whether a
  shoreline exists and only shoreline normals need the outermost ring.
  A dry tile now takes 256 evaluations instead of 400. An all-water tile
  needs 320. The complete 16 × 16 tile job has at most 260 × 260 distinct
  terrain sample positions, compared with 102,400 before uniform early
  exits. The 67,600-byte array lives only for the worker job. It stores
  terrain before tile-specific station paving. Docks first reject points
  outside their expanded bounds, then retain the original distance test.
* Native biome queries at exact cell centers reuse the immutable map. Room
  lookups, free coordinates, the home editing area and its full 256-unit
  blend margin bypass the cache. A first direct-mapped trial used 8,192
  entries and took 15.21 ms versus 91.32 ms. The second version uses one
  byte per cell in 1 KiB pages with at most 672 KiB of payload per module
  instance. It retains no characters, terrain objects or game sessions.
* Polygon scanlines with two intersections avoid allocation and sorting.
  Concave spans use the original ordering. Waterfall spray and crest tests
  account for travel, width, rise and camera rounding before skipping work.
  Original fill order and fractional motion are preserved.

The existing [engineering comparison](2026-12-16-paint-experiments.md)
explains the published reuse and visibility approaches. These trials
apply the same principles to Wildbound's own terrain and renderer.

## Tests and limitations

Paired Node runs alternated two package modules after warmup. The 1,536
tiles matched exactly, including shoreline positions, normals and shallow
runs. 18,432 repeated terrain queries also matched. Median times over
seven rounds on the same host follow.

| Operation | .94 ms | .96 ms | Speed ratio |
|---|---:|---:|---:|
| Water blocks | 499.93 | 306.07 | 1.63× |
| Repeated biome reads | 133.47 | 5.71 | 23.37× |

A lower-load source pair measured 211.17 to 133.54 ms and 65.14 to
2.42 ms respectively. Compare within each pair. These runs include
neither IPC nor screen presentation. The 1,536 tiles span Reedwatch,
Cemetery, the northern coast, east woodland, home and southern terrain.

The 1762 × 938 waterfall sweep compared 24 frames in muted Electron.
All 23 transitions moved. No pixel changed across the two packages.
The isolated median draw went from 4.2 to 3.6 ms. A source run with
this camera path went from 4.3 to 4.8 ms. The speed effect is uncertain.
An earlier wider sweep left the artwork behind for two identical frames,
so it failed motion validation. The final sweep keeps the edge visible.
The bundled and original .96 workers matched in four regions, four water
blocks and two raster jobs. Focused test runs passed 53 and 17 checks
respectively with some overlap. Packaging checked 1,817 runtime files
and 7,693 static imports.

Repeating with the closer .95 control produced 193.23 to 133.33 ms
for water and 48.88 to 2.26 ms for biomes over seven paired rounds.
Both output comparisons passed. The final combined targeted suite
passed 76 tests including terrain, coasts, Reedwatch, Twilight, rig
preparation, scene reuse, outline and diagnostic checks.

The .94 cast check reported 1,361 different pixels each for walking and
seated frames. One inspected frame differed only in the fifth resident's
cell. The [costume revision in .95](2026-12-16-reedwatch-guardians.md)
changed reedwatch-costume-art.mjs. The file is identical in .95 and .96.
Both 18-frame replays matched .95 with zero changed pixels. Median cast
submission regressed from 66.9 to 80.0 ms walking and 71.3 to 109.4 ms
seated in this pair. It was a sequential test on a shared machine.
No sustained character-rendering improvement is demonstrated.

The separate .95 to .96 command replay matched 170,462 rectangle calls,
including order, on 4,096 generated shapes with concave, repeated and
fractional vertices and 4,096 line strokes. Median time over 13 rounds of
polygon command generation fell from 38.25 to 13.94 ms. The pen was a
counter, so this measures CPU geometry work only.

## Desktop gate

The standard runner tried all six scenarios plus house combat at 1762 × 938.
The first suite was archived under test-output/runs/alphav0.96/six-H3KrAI.
Only distant Cemetery passed the focus, resolution, zoom, shadow and
route checks. It kept 17,671 to 18,145 units between players.

| Distant Cemetery | FPS | p95 ms | Worst ms | Mean subjects ms | Ground ms | Simulation ms | Map ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| .92 | 6.31 | 196.4 | 216.1 | 80.33 | 27.33 | 21.98 | 0.91 |
| .96 | 7.67 | 182.1 | 231.3 | 62.43 | 19.61 | 19.49 | 0.85 |

Both had 120 of 120 intervals over budget. All .96 intervals would
still miss after subtracting subjects alone. The .96 thirds ran at
6.76, 7.82 and 8.67 FPS. Average performance improved in this sample,
but its worst frame was longer. Load and route progression differed.
The .92 figures are an earlier comparison, not a same-session control.

Subsequent foreground attempts including resume-0MUA3w lost focus.
The one-time Windows activation experiment in desktop-06d04b3b returned
success but all six retried windows subsequently failed the actual focus
check. It was removed. The last house run repeat-Brwi5U met its warmup
target after 245 draws and lost focus after 153 measured draws. The final
progress sample before that recorded 460 route ticks. The final train
attempt lost focus during warmup. Electron also issued GPU command
buffer warnings around exit. No invalid FPS result was used.

### Offscreen .96 probes

hidden-8EBzrk captured 48 intervals with simulation updates on both
views per route. Times in milliseconds are for investigation only.

| Route | Median draw | Draw p95 | Median subjects | Median terrain | Sim p95 | Median gap |
|---|---:|---:|---:|---:|---:|---:|
| Train | 100.5 | 299.4 | 86.7 | 2.6 | 8.2 | 8.4 |
| Distant Reedwatch | 80.9 | 183.2 | 57.3 | 6.3 | 23.6 | 18.5 |
| World ends | 32.5 | 38.8 | 1.1 | 9.1 | 12.3 | 19.2 |

Train warmup needed 156 draws to qualify 18. At draw 81, ground was
ready but 59 props remained pending. Measure prop job throughput and
whether the camera outruns the queue. Preserve the full readiness gate.
Prioritize character composition in towns, and the gap outside measured
draw and update work at world ends. The post-package source uses the
event object in the progress logger after an Electron deprecation warning.
The new offline profile reader intersects samples with the measured clock
range and de-duplicates recursive calls. Tests cover clipping and recursion.

