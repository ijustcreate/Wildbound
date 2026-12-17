# Fitted legs, layer copies and desktop frame times

## What the tests found

A 14-kit sweep found 48 different invalid inks. A second shading pass
read the CSS prefix as part of the red channel. Values such as #NaNdb1b
made Canvas keep the previous fill. Reordering the same nonoverlapping
spans by color changed 38,181 pixels in a six-sheet comparison. A
correction to the tint parser ensures a boot highlight, leather shadow
or steel knee has its own authored color. This intentionally changes
some colors relative to unmodified .80. No new art was substituted.
The local reference lookup for boots and armor had no matching reviews.
The reference was the original Wildbound kit palette and the Reedwatch
cast beside the two players in the moving cast test.

[Canvas performance guidance](https://web.dev/articles/canvas-performance)
recommends fitting reusable canvases closely to their contents and
testing the cost of batching. The 2026 [Semantics for 2D Rasterization
paper](https://arxiv.org/abs/2603.23696) shows why a replacement operation
needs explicit conditions. The checks below are empirical comparisons.
Wildbound has no formal proof of equivalence.

## What changed

- The scratch canvas used to start at the default 300 × 150. It starts at
  32 × 48 and grows to fit. One reusable RGBA buffer holds up to 128 × 128
  samples, at most 64 KiB. The 256-entry color table holds no poses.
  Large editor poses still use the original painter and can grow the canvas.
- Every half-unit cell still uses the original sample point and shading.
  One 32-bit store replaces the color and alpha for each cell, including
  holes. Native byte order comes from the RGBA byte view. A single
  putImageData publishes the completed rectangle before the original
  transformed draw. No smoothing, frame rate, animation or outline change.
- Only opaque six-digit hex and empty cells use this path. Unsupported
  colors, oversize tiles or unavailable image buffers fall back before
  publication. The final unchanged composite retains lighting and opacity.
- Knee distance can only affect the painted edge inside the disk and
  accents inside their test radii. Outside the larger enclosing square of
  the disk and 1.6-unit metal cap, all radius comparisons have a known
  result. Keep Math.hypot in the boundary cases. A future kit with larger
  distance-dependent accents must update this bound.

## Experiments and caveats

Run the local Electron binary with --mute-audio and the named test.
Each uses isolated storage. The switch --fix-reference-tint changes only
the disposable reference session. It strips the prefix on intermediate
swatches in .80, independently of the new tint parser. It never modifies
a package. Omitting the switch shows the intentional color differences.

- tests/compare-fitted-legs.cjs --fix-reference-tint alphav0.80 alphav0.81
  uses six clips × eight headings × sixteen frames × two legs. Each
  alternative renders the same six sheets in rotating order, one warm
  pass and five measured. Submission and completion with readback are
  separate. These small sheets do not model gameplay presentation.
- tests/compare-moving-cast.cjs --sheet --aboard --fix-reference-tint
  alphav0.80 alphav0.81 checks 18 complete frames including player shadows,
  headwear, speech and idle movement. Remove --aboard to exercise walking.
  Add --counts for call counts. Its timing is distorted by instrumentation.
- scripts/paint-lab.cjs --live --mute-audio takes paths to two or more
  explorer-turnaround-art.mjs or explorer-outline.mjs modules. It alternates
  ten-resident batches and rejects hidden or unfocused samples. With
  different modules, match the palette before interpreting differences.

The unmodified source and .80 originally matched. Before correcting
the inks, direct pixel writes with a fallback for invalid colors were
slower on submission, 180.4 versus 165.0 ms. After the correction, the
paired five-way leg trial (leg-check-1797483528271.json) measured
228.7 ms for corrected spans, 217.6 for a small CPU scratch tile and knee
test, 203.6 for grouping spans, 210.6 for grouped spans with extra
geometry rejection and 125.0 for packed writes. All 417,560 colored
pixels and the transparent background matched in that trial.

The old and color-corrected source differed on 1,281 pixels across 18
train cast frames. Against the color-corrected .80 reference, the new
renderer matched all 18 frames. Across 15 measured frames, fillRect
calls fell from 127,780 to 87,242 and fillStyle changes from 74,837 to
35,280. putImageData went from 14 to 344 and drawImage stayed at 7,740.
Median instrumented submission got worse, 72.4 to 84.5 ms. These
two sequential instrumented runs saw different load. The test confirms
fewer commands, not a faster game. A preliminary live ten-resident trial
reported 67.5 versus 63.7 ms median draw interval and matching pixels
but then exited with a Windows handle error. Exclude that trial from
performance conclusions.

## Build

Normal desktop alphav0.81, modified source at 42689d8388a133656f40f0ad339c00668e54dc6b.
The versioned shortcut targets Play Wildbound.cmd -BuildDirectory
"dist\alphav0.81\Wildbound-win32-x64". Verified the executable metadata,
manifest, launcher, shortcut, character files and normal profile. The
80 focused Node tests passed. Packaging checked 1,799 runtime files and
7,601 relative imports. The full suite was not run. Other work changed
24 source files in total between .80 and .81, including combat, rigs and
train rendering. The source diagnostic for custom enemy rosters changed
again after packaging. Reproduce these measurements from the packages.

## Packaged character checks

Run leg-check-1797484068542.json used .80 with only intermediate palette
values corrected and the .81 modules as packaged. Identical sheets,
417,560 painted pixels with zero differences including transparent cells.

| 1,536 legs per trial | .80 corrected | .81 |
|---|---:|---:|
| Median submission, ms | 208.6 | 108.9 |
| Submission range, ms | 193.9–222.6 | 103.6–119.5 |
| Median including readback, ms | 407.6 | 134.2 |

All five paired submissions were faster. Saving 99.7 ms per 1,536 legs
amounts to about 0.065 ms per leg on this test. Even 20 legs would only
save about 1.30 ms assuming linear scaling. Readback forces completion
and is excluded from that estimate.

With the same reference correction, the 18-frame seated test matched
132,811 painted pixels, and the 18-frame walking test matched 129,543.
The latter also recorded 36 pose hits in each build. The walking sheet
in test-output/moving-cast-alphav0.81.png shows both players next to ten
residents with preserved foot positions, hats and shadows. The comparison
against unmodified .80 is intentionally different due to the color fix.
The separate review-undead.cjs --mute-audio alphav0.81 check matched
384 silhouette bounds with zero deviation.

## Rejected outline experiments after packaging

The ten-resident lab tested two replacements for the color and depth
copies. Each captured the bounded pixels of each articulated layer and
merged the two destinations in one CPU loop. The second uploaded RGBA
buffers directly to the shader. Both were substantially slower. In each
test, only the changed module differed inside the same Electron process.
The quick lab rotates the order for three measured rounds after warm-up.

| Variant | Canvas copies | Control end ms | Candidate end ms | Candidate stamp ms | Changed pixels |
|---|---:|---:|---:|---:|---:|
| Fused CPU with canvas output | 423 → 191 | 77.6 | 344.7 | 271.8 | 4764 |
| Fused CPU with direct shader input | 423 → 191 | 112.6 | 451.4 | 350.6 | 4796 |

The capture and merge work dominated. A lower call count made the result
worse. The prototype did not reproduce Canvas alpha and shoulder gradient
behavior exactly. Neither experiment is in the game. The next approach
should keep coverage on the graphics device and measure synchronization
separately. The rejected lab modules are local test-output/fused81.mjs
and test-output/fusedGL81.mjs. They are excluded from packaging.

A third prototype staged layers on separate native-size canvases before
copying them together. It reduced the median stamp stage from 37.4 to
6.7 ms but moved work to the final composite and painting. End time rose
from 113.5 to 133.3 ms and 1,246 pixels differed. Rejected.

The paint lab now accepts --trace. Use node scripts/project/paint-trace.cjs
on the recorded trace. The reader excludes warm-up and clips complete
native event spans to submission and readback separately. Nested spans of
the same type on the same thread only count once. Event types on different
threads can still overlap. The first trace (paint-trace-1797485703976.json)
contained 1,159 end-raster flushes during three marked batches. The process
reported a Windows handle error on exit, so use this to target investigations,
not as a successful timing gate. The three marked ranges total 307.1 ms
of submission time and 86.4 ms of forced readback. GPU service time is
concurrent with that work.

## .81 desktop measurements

Two players, 1762 × 938, zoom 1, shadows on, focused and muted.
Several other automated tests ran on this machine at the same time.
CPU usage reached 100% during a later interrupted attempt. Do not
attribute changes relative to .80 solely to the renderer.

| Scene | FPS | Median ms | p95 ms | Worst ms | Subjects mean ms | Simulation mean ms |
|---|---:|---:|---:|---:|---:|---:|
| Reedwatch | 3.61 | 263.3 | 491.6 | 638.7 | 171.77 | 47.14 |
| Reedwatch distant | 3.61 | 275.5 | 325.8 | 397.8 | 159.86 | 43.29 |
| Cemetery distant | 7.15 | 141.0 | 203.6 | 234.4 | 46.44 | 45.04 |
| World ends | 5.28 | 133.7 | 204.2 | 3121.9 | 1.62 | 55.07 |

All 720 measured intervals were late. Nearby Cemetery and house combat
lost focus. The moving train lost focus on initial trials and timed out
after 300 seconds on a retry. No valid FPS for those three cases in .81.
Reports are in test-output/runs/alphav0.81 under resume-caRT8b,
repeat-l017y8 and repeat-bLeHpm. The next [terrain and minimap investigation](2026-12-16-minimap-stall.md)
follows the 3.1-second interruption at opposite world edges.

