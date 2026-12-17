# Stock rig setup and character drawing

## What shipped

Desktop alphav0.92 came from modified source at 42689d8388a133656f40f0ad339c00668e54dc6b.
The numbered Desktop shortcut opens the normal profile through
`Play Wildbound.cmd -BuildDirectory "dist\alphav0.92\Wildbound-win32-x64"`.
The build check, shortcut target, arguments and icon were verified. The package
includes both `--bundle-terrain` and `--prepare-stock-rig`. The latter is opt-in.
Bundling warned about the missing optional SAFARI_HUNTER_GEAR export in
night-enemies.mjs. Its existing fallback uses SAFARI_HUNTER_SET.

The old default motion builder regenerated the same skeleton and clips for
each reader. In .91 the builder runs once. Editing callers get independent
deep copies and the renderer can compare against the private reference.
In .92 packaging also runs the builder on the staged source, verifies its
output, and replaces the private factory in that package with a lazy reader.
Authored rigs, active players and save data stay out of this operation.
The generated table encodes 116 negative zeros explicitly. It rejects
shared object graphs or any failed strict round trip.

### Reproduce

```
node --test tests/prepare-stock-rig.test.cjs tests/hidden-diagnostic.test.cjs
node scripts/project/compare-stock-rigs.mjs alphav0.89 alphav0.92
node_modules\.bin\electron.cmd tests/compare-moving-cast.cjs --mute-audio --sheet alphav0.89 alphav0.92
node_modules\.bin\electron.cmd tests/compare-moving-cast.cjs --mute-audio --sheet --aboard alphav0.89 alphav0.92
node scripts/project/probe-scenes.cjs alphav0.92
node scripts/project/hidden-diagnostic.cjs dist/alphav0.92/Wildbound-win32-x64/test-output/hidden/gameplay-fps-near-actors.json
```

### Evidence and counterexamples

Alternating Node calls to the two packaged modules on a busy host.
First request excludes module loading. Repeat is the median of seven
requests. Projection is a single call after replacing the active motion.

| Pair | First ms | Repeat ms | Projection ms |
|---|---:|---:|---:|
| .89 control A | 1918.87 | 1411.14 | 2276.77 |
| .91 reuse | 2317.38 | 131.46 | 2598.83 |
| .89 control B | 7135.82 | 2166.42 | 3510.26 |
| .92 prebuilt | 197.77 | 99.86 | 2792.19 |

The first attempt made the first call worse. The second moved that work to
packaging. Repeat requests improved in both pairs. Controls varied widely.
These timings cannot establish total boot time or gameplay FPS. The model
projection remains expensive. The full data and projected models passed
deep comparisons including mutation of nested joints and clips.
Stock JSON SHA-256 was 0c6475c241c4eeeb2fd3398ec36ea598ed5f77ae523883477a3b4cae183f8ea9.

Muted Electron replay compared .89 to .92. Walking had 129,543 visible
pixel samples and seated had 132,811. Zero changed pixels over 18 frames
each. All 17 transitions per case moved. Native-size sheets were inspected.
Walking median submission was 115.2 to 94.9 ms. Seated regressed from 85.7
to 151.2 ms. The latter overlapped other work. Neither is a clean FPS test.

### Rejected approaches

A source CPU profile put 3,790 self samples in stamp, including 1,924 at
the color copy and 1,675 at the mask copy. The isolated paint lab loaded
only required sheets and rigs. Six reference frame hashes matched the
full harness. Keep the moving cast as a second gate.

| Paint through readback, median ms | Control | CPU scratch | Packed mask |
|---|---:|---:|---:|
| 10 residents, 27 rounds | 134.3 | 115.0 | 117.0 |
| Plus moving players, shadows and speech, 18 rounds | 128.9 | 139.6 | 136.4 |

The packed mask prototype used an offset shadow to write both footprints
and texture coordinates to sample them separately. Copies fell from 516
to 427 with matching pixels but the complete cast slowed down. Two other
single-surface variants changed 25 pixels. None shipped. The local
experimental inputs and timing files are excluded from packages. The lab
retains --isolated, --cast, --rounds and the reference digest for future trials.

## Packaged offscreen investigation

These are times in milliseconds during real scripted routes, measured in a
muted, invisible Electron process. They include different scheduling costs
from visible desktop play. The foreground analyzer rejects the hidden flag.
Initial attempts returned 1776 × 976 and 1762 × 940. Both were discarded.
The new harness requests the content size, fixes only the hidden CSS dimensions
and checks the actual 1762 × 938 canvas with shadows on. All normal resolution,
focus and precision checks remain in place. The regular .83 session was open
and other Electron work varied throughout. Do not compare scene speed
without controlling for load and game state.

| Route | Updated / intervals | Median draw | Draw p95 | Median subjects | Simulation p95 | Map p95 |
|---|---:|---:|---:|---:|---:|---:|
| Reedwatch | 11 / 48 | 103.6 | 443.1 | 76.7 | 138.3 | 5.5 |
| Cemetery | timeout, then zoom 0.974 | | | | | |
| Train | 48 / 48 | 375.2 | 989.9 | 283.9 | 34.8 | 2.5 |
| Distant Reedwatch | 48 / 48 | 136.4 | 301.5 | 92.1 | 47.2 | 1.6 |
| Distant Cemetery | 48 / 48 | 80.0 | 111.9 | 51.1 | 32.3 | 1.7 |
| World ends | 48 / 48 | 37.9 | 45.5 | 1.1 | 11.1 | 1.3 |
| House fight | 219 / 219 | 108.6 | 150.1 | 82.8 | 65.2 | 1.7 |

Reedwatch held game time at 4.63 across 38 consecutive samples including
the starting timestamp. The streaming queue changed. Boss introductions
can hold this clock while moving the camera. The trace did not record the
specific reason, so the cause remains unconfirmed. The 37 no-update
intervals had an 80.3 ms median draw. The 11 updated intervals had a 410.5 ms
median draw, 337.0 ms subjects and 116.1 ms simulation. This explains why a
single median can misrepresent movement. The moving coral explorer had 102
drawActor calls and 10 pose hits. That includes multiple render passes.
Source diagnostics added after packaging count silhouette calls separately.

The train started in cars 0 and 4 and moved 13,342 units. Both players
each recorded 49 idle hits and 49 misses including the starting sample.
Two misses per player had been seen before. Retaining more idle images
cannot address most of these misses. Test reuse of rigid body parts across
different frames with full-pixel comparisons before expanding any cache.
The two house actors took opposite exits, each dealt 46 damage and defeated
its target before reaching the wilderness. Maximum-separation play retained
at least 24,484 units of separation. In that case subject time was small
and the median gap outside draw and simulation was 29.8 ms.

The train needed 169 draws for 18 warmup draws with ready ground and no
pending props. By the first recorded sample it had moved 9,655 units.
The normal 90-draw warmup can thus consume much of the test timeout.
The first foreground attempt timed out and the next lost focus. A separate
short foreground probe lost focus too. There is no valid FPS from those runs.
Keep the original orientation, seats, train movement and readiness gate.
The next source harness fails early on persistent focus loss in warmup.
The Cemetery offscreen retry moved both players 370 units but ended with
camera zoom 0.973685. It was rejected under the original unit-zoom rule.

### Foreground reproduction

```
node scripts/project/run-desktop.cjs alphav0.92
node scripts/project/run-desktop.cjs alphav0.92 --resume
node scripts/project/run-desktop.cjs alphav0.92 home-combat
node scripts/project/frame-budget.cjs dist/alphav0.92/Wildbound-win32-x64
```

The first run archived in six-YQgVhC lost focus after 121 Reedwatch draws
and two Cemetery draws. Reject both. The other game closed during testing.
The resume command preserves valid results and archives prior failures.

### Why the beginning feels faster

In the verified distant Cemetery run, each third contains 40 intervals.
Subject drawing averaged 66.72, 84.17 and 90.10 ms. Ground, stations and
track averaged 20.76, 26.91 and 34.33 ms. Simulation went from 17.91 to
22.39 to 25.65 ms. Time per tick rose from 5.97 to 6.45 ms. The map averaged
0.82, 1.01 and 0.90 ms. FPS dropped from 7.50 to 6.17 before any growth
in the 14 enemies or four world records. The first change in those counts
appeared on interval 86. By interval 102 there were 24 enemies and 27
records. The last third averaged 5.56 FPS. Each third ended with a rounded
225 MB JS heap reading. The queue fell from 209 to 195 to 162. These are
short samples and do not rule out longer-term retention or GPU pressure.

The per-update counter saw no additions even though records grew between
samples on 12 intervals, by up to four at a time. The budget report now
measures both ends of a draw interval to expose that discrepancy. The
source harness also emits a progress record every 15 seconds to distinguish
warmup, loading and movement if a future test times out. The error stays
invalid for FPS. This instrumentation was added after .92 packaging.

For distant Reedwatch, even eliminating subject time in the recorded
intervals leaves 139.32 ms on average. Distant Cemetery leaves 78.05 ms.
All 240 would still exceed 16.67 ms. This is arithmetic holding all other
costs fixed. It cannot predict the effects on scheduling or task overlap.
Prioritize actor assembly, ground repainting, then catch-up tick cost.
Capture actor pass types and ground changes at matched positions in the
next comparison. The [engineering briefs](2026-12-16-character-and-route.md)
describe the GDC and research references behind the tests.

## Verified desktop gameplay

Muted, 1762 × 938, zoom 1, shadows enabled. Each rate uses elapsed renderer
time over consecutive draws with focus. There was other activity on the
machine. These results measure the game loop and do not measure scanout.
Times are milliseconds. Stage columns use means. The map is included
within draw time. The gap is time outside the measured draw and simulation.

| Route | FPS | Late | p95 | Peak | Subjects | Ground | Sim | Map | Gap | Without subjects | Still late | FPS by third |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Reedwatch distant | 2.97 | 120/120 | 448 | 596.9 | 197.33 | 46.89 | 50.12 | 1.35 | 19.27 | 139.32 | 120 | 3.26 / 2.80 / 2.89 |
| Cemetery distant | 6.31 | 120/120 | 196.4 | 216.1 | 80.33 | 27.33 | 21.98 | 0.91 | 13.25 | 78.05 | 120 | 7.50 / 6.17 / 5.56 |
| World ends | 13.88 | 120/120 | 88.6 | 100.4 | 1.12 | 15.71 | 5.50 | 0.78 | 31.74 | 70.95 | 120 | 13.63 / 13.66 / 14.36 |
| House combat | 8.96 | 307/307 | 162 | 281.7 | 53.13 | 5.01 | 15.35 | 0.51 | 22.15 | 58.54 | 307 | 9.49 / 8.49 / 8.94 |

The regional routes stayed at least 15,990 and 17,698 units apart
respectively, rounded to the nearest unit. House combat ran 810 route
ticks with both kills verified, maximum separation 2,358 units.
Its worst interval included 174.3 ms outside the measured stages.
These four routes advanced the simulation at 0.997 to 1.003 game
seconds per wall second. Low draw throughput persisted with normal
simulation speed. The first two results are archived in six-YQgVhC and
the house combat report in repeat-MR0new. The .92 resume-Zpz1FL pass
retained both valid regional results. All four other routes lost focus.

The subsequent World ends repeat-zgEl7k stayed between 24,460 and
24,684 units apart. Its subject work averaged only 1.12 ms. At maximum
distance investigate the 31.74 ms gap and 15.71 ms ground stage first.
Even if subject work were free, all 667 intervals across the four rows
would still exceed the target holding the other costs constant.

### Foreground measurements outside the exact zoom check

| Route | Archive | FPS | Late | p95 ms | Peak ms | Mean subjects ms | End zoom |
|---|---|---:|---:|---:|---:|---:|---:|
| Reedwatch | repeat-104pnL | 4.76 | 360/360 | 284.3 | 391.3 | 152.93 | 1.0000000000000004 |
| Cemetery | repeat-P1NZSB | 12.39 | 120/120 | 111.7 | 158.6 | 42.60 | 0.9999544688454346 |

Both completed with focus, two players, shadows and the correct canvas.
The strict suite requires final zoom exactly 1. Reedwatch also logged
“GPU state invalid after WaitForGetOffsetInRange” around shutdown. This
does not establish a cause. The direct repeat runner now calls the same
validator as the full run so these results will be flagged immediately.
Recheck the natural camera trajectory rather than changing presentation
or using a lower render resolution.

The final full-length train attempt in repeat-pDtxzx began at 23:20:47
local time and failed after two measured draws at 23:25:22 with focus
lost. It logged the same GPU warning as Reedwatch. No timing from the
unfocused window contributes to the desktop results. No other Wildbound
process was present at the start of this attempt.

