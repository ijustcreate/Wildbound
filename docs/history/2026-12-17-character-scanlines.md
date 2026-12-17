# Character scanlines and desktop checks · 17 December 2026

## Why these changes

In the [previous CPU profile](2026-12-16-water-and-biomes.md) the two transfers per layer were expensive at Reedwatch. Their cost includes waiting for earlier drawing. The experiment below measured the complete batch, including readback, to avoid counting a delay shifted to a later step as a win. One muted Electron probe reported the Iris Xe through ANGLE D3D11 with Canvas 2D and WebGL enabled. The elapsed times depend heavily on other load.

[Factorio's roboport example](https://www.factorio.com/blog/post/fff-421) avoids processing idle objects. Here we skip empty regions inside a moving sprite. [Semantics for 2D Rasterization](https://arxiv.org/abs/2603.23696) motivates checking the conditions under which two drawing sequences are equivalent. The comparisons here are empirical.

## Rejected outline changes

The paint lab alternated versions with identical clocks, ten residents, two moving players, a tall hat, shadows and speech. Use scripts/paint-lab.cjs with --mute-audio --cast --isolated --rounds=12 and two module paths. Rejected prototypes live only under local test-output. Medians are milliseconds per batch. Each control belongs to the same run as the candidate.

* Coloring a second copy with a translated shadow took the stamp stage from 11.0 to 9.5. Through readback the cost rose from 37.4 to 41.3. No changed pixels. CPU pen and full clears also regressed in the 11-round sweep.
* Shrinking the drawing boards while keeping the original pivot looked promising. The 216/312 pair took 116.5 versus 147.2 in 12 rounds. The bounds log showed some head layers reaching the edge. A 208/288 pair changed two pixels and a recentered pair changed 8,581.
* A second pass restored the original destination rectangle and retried at full size whenever the content might clip. The 228/324 pair still changed five pixels over 22 rounds. Three other guarded sizes matched in 18 rounds but involved 587 copies versus 546. The best of those took 126.6 versus 134.2 with longer submission time. No crop, extra surfaces, shader changes or duplicate actor paints shipped.

## What shipped

The fitted leg already has a fixed half-unit grid. Each segment is inside a rotated rectangle, with extra length at the hip and a disk enclosing the ankle. For a unit axis (a,b), the perpendicular distance from a sample at (x,y) relative to the knee is |ay - bx|. At a fixed y this bounds x. Intersect that interval with the segment box, include the knee, then round outwards to sample centers. Horizontal segments take the box. Degenerate segments use the original full sampler. Clear the reused tile first so skipped cells never retain the previous leg. Keep the original shading, scale, transforms, art, animation clocks and hitboxes.

* tests/leg-inks.test.mjs checked 1,728 bends and widths. The new sampler visited 429,884 of 1,100,596 positions and retained all 367,246 points in the conservative reference. The first stale-ink regression test added a third upload but still expected two. Corrected the assertion and reran.
* node scripts/project/leg-samples.mjs alphav0.96 source compares 1,024 synthetic poses and hashes the full RGBA rows plus placement before 12 alternating timed rounds. CPU median 38.59 → 28.72 ms. This isolates the JavaScript and excludes GPU transfers.
* Muted Electron tests/compare-fitted-legs.cjs alphav0.96 source covers six actions, eight directions, 16 frames and both legs. All 417,560 painted pixels and all transparent pixels matched. The first prototype against source submitted in 173.6 versus 231.1 ms. After refining the handling of near-horizontal and short segments the .96 comparison measured 139.5 → 138.5 ms to submit and 178.8 → 176.8 through readback. The gain in this larger test was small.

## Prop queue and diagnostics

.97 was built from modified 42689d8388a133656f40f0ad339c00668e54dc6b with prepared rig and bundled terrain. Launcher and character hashes checked. The Rainwheel stairs edit to wild-native-biomes.mjs came later. The packaged tile comparison (.96 → .97) was 36.73 → 27.26 ms. Under shared host load five foreground routes lost focus and the train timed out. The last train progress showed 46 of 90 qualifying warmup draws after 671 total draws, 40,318 units traveled, 17 pending props, ground ready and a queue of 120. House combat showed zero of 30 qualifying draws and lost its ground-ready and queue fields. That report does not establish why. Some failed attempts logged a GPU command buffer warning on exit. Other Electron tests ran concurrently.

A visible prop previously waited behind a trip back to the renderer for every preceding bitmap. The revised dispatcher sends at most six equal-priority visible prop jobs in order, capped at 524,288 pixels combined. One oversized job still runs alone. Wind, speculative jobs, terrain and simulation stay separate. The worker awaits each paint before starting the next to protect shared drawing state and transfers each bitmap immediately. The main thread tracks outstanding keys so the second view cannot enqueue duplicates. Already dispatched work can delay newly requested terrain for the remainder of one group. No changes to readiness criteria, fallback art or resolution. The test harness now reports a stopped terrain stream during warmup before waiting for the full watchdog.

tests/compare-visible-props.cjs checks the same 36 procedural trees, palms, bare trees and rocks through the actual worker. Six measured pairs rotate order after warmup. The single-job control uses priority 169 in an otherwise empty queue. The first fixture allowed queued keys to expire after 800 ms during cold imports and omitted the procedural flag. The corrected fixture keeps test keys in the baseline set for both sides and rejects blank bitmaps. Source results showed 1,032.90 → 1,194.70 ms without concurrent cast rendering, 926.95 → 838.75 ms while drawing four animated residents. Every compared pixel matched. This is mixed evidence, with no general throughput claim.

## alphav0.98

Built with modified source from Wildbound_worlds at 42689d8388a133656f40f0ad339c00668e54dc6b using scripts/package.cjs --bundle-terrain --prepare-stock-rig. 40 focused tests passed, 1,817 runtime files syntax checked and 7,700 static imports checked. The existing SAFARI_HUNTER_GEAR export warning remains with the fallback to SAFARI_HUNTER_SET. Build identity, executable, launcher, icon and relevant source files verified. The packaged scheduler matches source after the intended worker URL substitution. The desktop shortcut Wildbound (alphav0.98).lnk points to Play Wildbound.cmd -BuildDirectory "dist\alphav0.98\Wildbound-win32-x64" and assets/wildbound-icon.ico on this machine. Normal profile, no preview or save changes. Tests use muted disposable profiles.

* 1,024 tile CPU comparison .96 → .98 matched again at 153.42 → 116.88 ms under heavier load. This was much slower in absolute terms than the .97 test.
* The .96 and .98 walking and seated cast runs matched all pixels over 36 frames with both players, ten residents, speech, tall headwear and shadows. Inspected both representative sheets against the prior build at native size. No change to leg shape, scale, grounding or shadow alignment in the tested frames. Median walking submission regressed from 78.9 to 120.1 ms. Seated submission improved from 145.7 to 107.8 ms. These sequential comparisons use separate module loads and are too variable to infer an FPS gain.
* In .98 the 36-prop test with four animated residents measured 270.10 → 294.35 ms. Without the cast it measured 281.15 → 297.55 ms. Pixels and dispatch order matched. The benefit to worker throughput seen in one heavily loaded source run did not reproduce in these two runs. The prop dispatcher is an experiment.

### Packaged desktop results

Use node scripts/project/run-desktop.cjs alphav0.98 and append home-combat for the house test. The run began with six existing Wildbound processes from another game session. No attempt was made to close the other game. Both players used scripted controls. The game remained at 1762 × 938 with shadows on for accepted samples. A late interval is over 16.67 ms. The residual column subtracts subject duration from each interval and counts remaining misses. That calculation is descriptive only, since removing work could change scheduling. Stage columns are means in milliseconds.

| Scene | FPS | Late | Median | p95 | Worst | Subjects | Ground | Sim | Map | Gap | Residual late | FPS thirds |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Reedwatch | 4.08 | 360/360 | 235.3 | 298.3 | 684.2 | 181.72 | 18.99 | 23.21 | 0.87 | 10.73 | 360 | 4.19 / 3.92 / 4.14 |
| Moving train | 5.58 | 120/120 | 166.8 | 258.3 | 522.2 | 136.47 | 7.62 | 6.61 | 0.68 | 11.52 | 120 | 4.67 / 6.44 / 5.94 |
| Reedwatch distant | 4.75 | 120/120 | 210.0 | 247.1 | 285.8 | 128.22 | 26.82 | 21.6 | 0.72 | 19.59 | 120 | 4.53 / 4.74 / 5 |
| Cemetery distant | 11.06 | 120/120 | 86.7 | 121 | 146.8 | 36.46 | 19.61 | 12.29 | 0.88 | 9.7 | 120 | 9.79 / 10.67 / 13.26 |
| World ends | 17.38 | 120/120 | 57.7 | 67.2 | 71.3 | 0.88 | 11.96 | 5.21 | 0.63 | 26.93 | 120 | 17.51 / 16.96 / 17.7 |
| House | 11.88 | 367/367 | 80.1 | 122.2 | 398.7 | 44.56 | 4.14 | 10.91 | 0.44 | 10.66 | 367 | 10.58 / 11.57 / 13.98 |

The nearby Cemetery run lost focus, then two foreground retries measured 16.46 and 18.31 FPS at final zoom 0.9999999999999998. Both were excluded by the unchanged exact zoom check. Each missed all 120 intervals. First p95 and peak were 74.3 and 84.7 ms, second 66.3 and 71.5 ms. The valid five core scenarios missed all 840 intervals. The house route was separate. No 60 FPS pass or general speedup.

The train traveled 15,238 units with both players aboard at opposite ends. Warmup qualified after 281 draws in .98. The comparison against .97 warrants retaining this experiment for controlled replay. Other changes, contention and the changing route prevent attributing that difference to dispatch. Distant Reedwatch, distant Cemetery and the world ends reached 16,269, 18,156 and 24,648 units of separation. Both house players fought through 810 ticks, leaving through opposite yards and reaching north and south wilderness. Both dealt 46 damage and defeated their targets. The run reached 2,303 units at a simulation rate of 1.00005. No physical controllers tested.

### Adversarial findings and next tests

1. Reedwatch averaged 181.72 ms in subjects, 23.21 in simulation and 18.99 in ground. A single 684.2 ms spike spent 497.2 ms in subjects. The 1,024-leg CPU test saves much less than one millisecond per normal cast under the lighter test load. It cannot fix that spike. Profile waits on color and coverage copies separately from painted geometry. Keep whole-cast and native-pixel comparisons.
2. At the world ends the unexplained gap averaged 26.93 ms with subjects at just 0.88. Gap includes scheduling and everything outside the measured simulation and draw sections. Capture a compositor trace before assuming a GPU driver fault or a simulation issue. Every measured interval on every valid route was still over budget with measured subjects subtracted.
3. Ready assets on the train grew from 52 to 69 to 90 MiB at third boundaries while FPS went from 4.67 to 6.44 to 5.94. Reedwatch held 17 records with 16, 22 and 22 MiB of ready assets. Mean minimap time was below 1 ms in these tests. This does not establish a leak or exclude one on longer journeys. Check a full return journey on an idle machine.
4. Repeat the worker test and the train on an otherwise identical build with a single-job dispatcher. Disable grouping if that replay fails to show a readiness benefit. The separate timing experiments regressed in the packaged worker. Check for late high-priority arrivals during a group.

Local evidence under test-output/runs/alphav0.98 includes six-sH2odQ, repeat-qKzu36, resume-B6SOG3 and resume-4KOU63. Run node scripts/project/desktop-status.cjs alphav0.98 --house for a partial summary with errors isolated. It exits nonzero when any report is invalid or late. The new reporting script and its regression test were added after packaging. Final focused test run passed 41 checks. No commits, browser releases or user profile migrations.
