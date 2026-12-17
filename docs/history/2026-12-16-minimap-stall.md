# Wild Lands minimap and terrain stalls

## What failed

[The .81 world-ends run](2026-12-16-fitted-leg-rendering.md) separated two
players by 24,683 world units. The archived report is
test-output/runs/alphav0.81/repeat-bLeHpm/gameplay-fps-far.json.
The normal frame masked a rare but severe minimap cost.

| Sample | What changed |
|---|---|
| 87 | Two ready keys, 151 jobs queued, no ready image bytes or native world records |
| 88 | The stream counters disappeared. Drawing took 2,695.1 ms, including 1,104.8 ms for terrain and 1,505.8 ms for one minimap call. Native records rose to one. |
| 89 | Drawing still took 406.9 ms. |
| 91 | Ten simulation updates took 3,043.3 ms. Native records rose from 1 to 75. The entire interval was 3,121.9 ms. |

Median minimap time was 0.9 ms and p95 was 2.1 ms. Excluding the peak,
the other 119 samples averaged 1.16 ms. The loss of the worker counters
is consistent with falling back to synchronous painting. A lost worker
can result from an error or a deadline. The .81 trace did not record
which one. It also did not isolate where all 3 seconds of simulation
went. The 75 records do not by themselves establish a leak.

scripts/project/desktop-report.cjs now reports the first sample that lost
the stream counters and the minimap peak. Missing memory reports are
marked null. scripts/project/frame-budget.cjs includes the minimap peak
in each third as well as its mean.

## What changed in .86

The old fallback recalculated terrain at 24,480 sample centers over the
whole world when streaming went away. It had previously used a cheaper
128-pixel startup preview. The new lookup stores every original six-digit
terrain color at 320 × 306 resolution, one palette entry per 2 × 2 block.
The checked-in JSON is 37,616 bytes. It includes no player saves.
Each new design still recalculates the area around the home, allowing for
the 800-unit extent and the outer 256-unit biome samples. For changed or
missing stations both sets of footprints are refreshed. Custom dimensions
use the old loop. The same native code draws the landmarks and twilight
conversion. The lower-resolution startup preview is unchanged.

Rebuild the exact table with node scripts/project/bake-map-base.mjs if
terrain logic, stop layout, palette or geography changes. Add --check
to check it without writing. Keep the live bounds in sync with any new
player-specific influence on terrain, and test changed and removed stops.
This is a specialization of the shared-region work described in
[Factorio's optimization report](https://www.factorio.com/blog/post/fff-421).
The gains below are from Wildbound's own tests.

## Exact map comparison

Run the local Electron binary with tests/compare-minimap-base.cjs
--mute-audio alphav0.86. The hidden test alternates the order, uses a
fresh design per call, and checks every RGBA pixel of the final map
against the packaged native loop with only the lookup bypassed. It times
the draw and forced readback together. These are single observations
per case. The run used a shared machine. See test-output/minimap-check-1797486955497.json.

| Map | Native ms | Lookup ms | Native terrain calls | New calls |
|---|---:|---:|---:|---:|
| Standard | 940.9 | 45.9 | 24480 | 441 |
| Moved stations and changed pool | 394.3 | 61.5 | 24480 | 1768 |
| Removed stops | 320.2 | 58.4 | 24480 | 1573 |
| Custom world width | 341.1 | 664.7 | 24320 | 24320 |
| Twilight | 403.4 | 35.8 | 24480 | 441 |
| Twilight with moved stations and changed pool | 277.2 | 43.1 | 24480 | 1768 |
| Twilight without stops | 288.7 | 47.2 | 24480 | 1573 |
| Twilight with custom width | 315.3 | 321.9 | 24320 | 24320 |

Zero pixel differences over 783,360 comparisons. The standard case removed
98.2% of geography samples. The earlier version recalculated all default
stop footprints and still needed 1,573. The custom width control got
slower despite both cases using the original loop. Treat the magnitude of
the timing changes with caution. This does not establish gameplay FPS.

## Worker loading

Use node --experimental-vm-modules scripts/package.cjs --bundle-terrain
for the opt-in desktop configuration. The project declares esbuild 0.28.2
but this machine's active dependency tree lacked it. .86 used a separate
test-output/worker-bundler81 installation of that exact version from the
local package store via NODE_PATH. The worktree dependencies were preserved.
The bundler uses the project's web bundle handling for the two creature
motion loaders and resolves module-relative assets in the staged app.
The original worker stays alongside the new one for comparisons. .86
packs 1,346 inputs in 32 files, adding 15,547,753 bytes. Normal packaging
without this flag uses the original worker. The bundler warns that the
optional SAFARI_HUNTER_GEAR export is missing. The expression falls back
to SAFARI_HUNTER_SET, which is present.

Each pair starts a fresh Worker in the same muted Electron renderer, swaps
the order on alternating pairs, and sends four region requests and two
floor requests. The first response includes initialization. The test hashes
serialized metadata, typed arrays and the actual two floor images.
Run tests/compare-terrain-workers.cjs --mute-audio --packaged alphav0.86 2.

- Single-file candidate with .81 inputs lost one pair and its median was
  worse (6.10 versus 5.52 seconds across three pairs). Rejected.
- Split candidate with .81 inputs won three of three first responses.
  Median fell from 9.94 to 7.97 seconds. See terrain-compare-1797486303180.json.
- With the actual .86 files, first reply fell from 9.71 to 7.33 and
  7.40 to 7.17 seconds. Both sets of six hashes matched. The first floor
  job got worse in both pairs, 899 to 1,191 and 785 to 1,059 ms.
  See test-output/terrain-compare-1797487011264.json. These trials cannot
  prove the 30-second cold worker deadline will always hold.

## Handoff

Normal desktop alphav0.86 from modified source at
42689d8388a133656f40f0ad339c00668e54dc6b. The versioned shortcut uses
Play Wildbound.cmd -BuildDirectory "dist\alphav0.86\Wildbound-win32-x64"
and assets/wildbound-icon.ico. The launcher, metadata, manifest, prepared
worker URL and shortcut were checked. Source changed concurrently in
the shared checkout. The lagoon opacity edit seen after packaging is not
in .86. The package passed syntax checks for 1,805 runtime files and
7,626 imports. The map, stream, leg and Wild Lands test pass covered 49
tests. Prior character tests overlap that set. The full suite was not run.
The .86 zombie check repeated all 384 poses with zero bounds deviation.

Outstanding checks are the six focused .86 desktop routes, the house
combat route, and a long return trip to check retained world records.
The existing player was in a normal .83 game during packaging. Do not
interrupt it. When clear, run node scripts/project/run-desktop.cjs
alphav0.86, then the same command with home-combat. Look for the minimap
peak, lost stream counters and cost of simulation catch-up. Keep the
gate at 16.67 ms per interval. The focused .81 tests failed that gate.

## Diagnostics added after .86

The next package will retain the reason for switching to synchronous
terrain, active request, elapsed time, first reply flag and queue sizes.
It will also record the simulation tick with the largest net increase in
native world records per frame, and the duration of that entire update.
This excludes worker messages delivered between updates. A slow update can
have other costs as well. The old reports leave the new fields null.
All 17 railway scheduling tests passed, including separate checks for
failure, a cold timeout and a job timeout. The historical cause remains open.

