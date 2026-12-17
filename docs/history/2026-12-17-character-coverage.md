# Desktop .99 and .100 · character coverage, portal layout and callback timing

## Scope and controls

Branch Wildbound_worlds. Modified checkout at 42689d8388a133656f40f0ad339c00668e54dc6b. The sequential allocator built alphav0.99 with the bundled terrain worker and prepared stock rig. Play Wildbound.cmd --check verified dist\alphav0.99\Wildbound-win32-x64\Wildbound.exe. The normal-profile shortcut Wildbound (alphav0.99).lnk calls Play Wildbound.cmd -BuildDirectory "dist\alphav0.99\Wildbound-win32-x64" with assets/wildbound-icon.ico. Verified the relevant package files, including the scheduler with its prepared worker URL. No commits or profile migrations. The pre-existing SAFARI_HUNTER_GEAR export warning remains. No change to its fallback.

The [previous experiments](2026-12-17-character-scanlines.md) found an expensive character pass and an unexplained delay between draws. This pass used the same 1762×938 desktop target, player scaling and shadow settings. Tests were muted, used disposable profiles and left the other Wildbound session running. These are shared-load results. Scripted controls do not verify hardware controller feel.

## From measurements to changes

* In a 48-interval offscreen world-ends CPU profile the mean time between animation callbacks was 21.91 ms. Mean work inside the callback before drawing, excluding simulation, was 0.93 ms. Work after drawing averaged 3.46 ms. A total of 94 sampled getBoundingClientRect hits were directly under syncNothingDesktopFrame. It projected the lake and every pane after HUD writes even when both players were thousands of units away. [Browser layout guidance](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing) describes how geometry reads can force style and layout work.
* Outside all relevant views the portal now defers those reads. Each pane keeps a margin for the entire cutout and backdrop warmup. Active desktop players, Below, rifts, breaches, items and pending overlay clears keep the full path. A teleport between draws can still request a projection. Unit coverage includes two cameras, a very wide view and an instant jump from outside both panes. The second hidden run measured 1.01 ms after drawing, 1.06 ms before drawing and 33.33 ms between callbacks. Overall mean interval increased from 71.58 to 84.76 ms. Idle profiler time and the scheduling gap are not evidence of a specific GPU problem.
* The gameplay harness now measures the callback containing each actual draw. For the interval ending at frame i, combine the tail of callback i−1, time until callback i starts, time before draw minus simulation, simulation and draw. The first three terms add up to the prior gap metric. Missing samples stay unclassified. No browser scheduling flags or simulation changes.
* The camera's exponential zoom could stall at 0.9999999999999998. The renderer now settles within 16 machine epsilons of the target for nonzero follow. The exact zoom test remains unchanged. The other axes and actual zoom transitions keep their prior motion.
* A local paint-lab probe saw 36,542 rectangle fills in Reedwatch regalia and 49,068 in the torso layer across 11 cast batches. Costume panels now set a single ink per polygon or stroke and handle two crossings without sorting. Grouped bounds transform once per costume grid. The painter still submits every rectangle to preserve repeated blends on fractional and mirrored transforms. Editor capture keeps its own hooks.
* [Fabian Giesen's triangle rasterization article](https://fgiesen.wordpress.com/2013/02/08/triangle-rasterization-in-practice/) describes bounding the sample grid and testing signed edges. Wildbound also accepts edge distances down to −0.000001 in determinant units. For twice-area above 0.01, two barycentric weights can be negative by at most 0.0001 each. A two-unit span can extend by 0.0004 world units, or 0.0008 cells. Keep a margin of 0.001 cells and use the old box outside those conditions. Opposite signs beyond tolerance on two edges let us skip the third. Pleat direction and seam width are shared down each column. Moving folds still respond to each animation phase.

## Correctness and isolated costs

There were 99 passing focused checks before packaging, plus two new tests of costume bounds and dispatch accounting after packaging. The randomized triangle check compares ordered sample coordinates for 10,000 triangles plus degenerate, boundary and opposite winding cases. The first instrumented walker test against .98 reduced fillStyle writes from 102,607 to 40,176 across 15 measured frames while keeping 152,814 rectangle calls and all 18 frames unchanged. Submission time was slower in that instrumented run (47.4 → 118.6 ms). Do not interpret instrumented times as gameplay.

Use node scripts/project/cloth-samples.mjs alphav0.98 alphav0.99 for paired CPU trials. It compares every rectangle, ink, transform and order across 288 poses, then rotates order after warmup. The source comparison used 87,662 clothing rectangles with 87,662 → 6,628 style assignments, 119.98 → 15.02 ms. Robes kept 169,411 rectangles and 48,456 style assignments, 112.71 → 73.03 ms. These figures exclude native canvas, compositing and presentation.

## Packaged .99 results

With node scripts/project/run-desktop.cjs alphav0.99 and home-combat, archives six-QgYKwl and repeat-Ut0gR6, distant Reedwatch reached 3.34 FPS (120/120 late, p95 575.1 ms, worst 832.5). World ends reached 13.31 (120/120 late, p95 95.3, worst 108.5). House combat reached 5.44 (202/202 late, p95 293.4, worst 758.2, 813 updates, 2,304 units, 46 damage each). All three regressed from the previous shared-load run. Subtracting the total measured subjects cost still leaves every interval over budget. Nearby Reedwatch was excluded for ending at 1.0000000000000004×. Both Cemetery routes and train lost focus in warmup. Train had 43 qualified draws out of 206 when that happened.

For distant Reedwatch the means were 172.42 ms for subjects, 43.77 for simulation, 35.22 for ground and 1.36 for minimap. The unclassified 26.29 ms included 22.97 between callbacks. At the world ends, with subjects at 1.05 ms and minimap at 0.79, the mean 34.8 ms gap included 32.72 between callbacks, 1.05 before draw and 1.03 after. These callbacks alone were separated by almost two frame budgets. There is insufficient evidence to claim a persistent leak or a GPU bottleneck.

## Train dispatch A/B

Run node scripts/project/compare-train-dispatch.cjs alphav0.99 then repeat with --reverse. These four muted, offscreen diagnostics use the packaged executable, full resolution, end cars and identical starting distance 5,600. Each observation weights the elapsed distance since the preceding draw up to 4,000 units. Full readiness requires both ground ready and zero pending props. The largest step was 90 units (2.25% of the route), so the small readiness differences are sensitive to sampling. The pending count is a queue measure, not a count of visibly missing objects.

| Archive under test-output/runs/alphav0.99 | Group limit | Intervals | Fully ready distance | Mean pending |
|---|---:|---:|---:|---:|
| train-props-hr5e1u | 1 | 97 | 0.82% | 23.89 |
| train-props-hr5e1u | 6 | 81 | 2.25% | 24.27 |
| train-props-jMvD14 | 6 | 112 | 3.74% | 26.84 |
| train-props-jMvD14 | 1 | 87 | 0% | 34.60 |

Six had more ready distance in both orders. The first pair's mean pending count was slightly worse. The second grouped run logged a GPU state warning at exit. The final single-job run overlapped the start of focused tests. No causal speed or visual quality claim. The normal group size remains six. Need an isolated repeat, longer return trip and checks on newly arrived higher-priority terrain.

## Correction and new build

The first zoom correction in .99 only covered the base renderer. The train-world camera has its own exponential follow. In alphav0.100 both use followZoom. The test includes a stalled value above 1 as well as below it. The actor probe now separates layer copy calls by compositing mode, with counts, area and synchronous call times. Those times can include waits for earlier rendering. The instrumentation only runs with --actor-probe. The regular status command reports before, after and between callback times.

101 focused tests passed, with 1,820 syntax and 7,708 import checks in packaging. The same pre-existing hunter gear warning remains. Modified source at the same commit, prepared rig and terrain bundle. Verified Play Wildbound.cmd --check -BuildDirectory "dist\alphav0.100\Wildbound-win32-x64", selected source hashes including the train renderer, the Wildbound.exe identity and the new normal-profile Wildbound (alphav0.100).lnk pointing at that command with assets/wildbound-icon.ico. The performance goal was cleared during packaging. No .100 gameplay, visual parity, physical controller or frame-rate claim.

Pending checks in order

1. node scripts/project/cloth-samples.mjs alphav0.98 alphav0.100 and muted Electron tests/compare-moving-cast.cjs --sheet with both versions, then --aboard and tests/compare-desktop-outlines.cjs. Check the native sheets for outline, contact shadows, headwear and speech.
2. node scripts/project/probe-scenes.cjs alphav0.100 near to verify the copy diagnostic. Compare timings against an uninstrumented control. Examine browser scheduling and presentation with a trace.
3. On an idle desktop run node scripts/project/run-desktop.cjs alphav0.100, then home-combat, then node scripts/project/desktop-status.cjs alphav0.100 --house. Use --resume only for failed core routes. Retain full shadow, scale, movement and focus checks.
