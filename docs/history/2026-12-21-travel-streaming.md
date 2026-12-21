# Terrain during fast travel

BUG-01000 and BUG-00971. Modified desktop source on Wildbound_worlds at f9394947. No package, launcher or profile changes. Follow the commands in 2026-12-21-fast-travel-costs.md. The travel reports now include floor misses, pending scenery and grass holes summed over cameras. Queue counts come from the shared stream once per frame. A tile can count in both cameras. Ground ready allows fallback art.

## Findings and changes

Forecasts kept refreshing the age of tiles that had already left the screen while retaining their highest priority. A train near row 10 could still be waiting on row 4. Recalculate floor and water priorities from all live camera plans. Give approaching ground priority over background grass work. Preserve collision and central terrain priority. The fallback uses the same world samples but only fills the visible portion and a cell of overscan. Subsequent cameras share completed cells.

A sampled CPU profile of meadow generation found repeated site checks and landmark work. Filter remote sites once per meadow tile, reject cells on tracks early, and query Rainwheel directly for temple geometry. The five sampled 512-unit tiles produced matching rolling checksums for meadow strokes and grass buffers before and after. This is a synthetic calculation check. It does not establish a speedup or whole-screen parity.

## Muted Electron measurements

Disposable profiles, hidden offscreen rendering, 1762 × 938, 90 warm draws and 120 intervals per successful run. Other software including a separate Electron harness was active intermittently. The renderer and background worker compete for CPU. Avoid extrapolating to foreground play.

| Run | Frame median / p95 / worst in ms | Mean missing floor / grass holes / pending props |
| --- | --- | --- |
| Train baseline | 144.7 / 378.7 / 961.6 | 5.77 / 17.85 / 31.50 |
| Train with new tile ranks | 114.8 / 201.5 / 456.6 | 2.39 / 7.06 / 37.43 |
| Broom baseline | 62.9 / 103.6 / 503.1 | 0.30 / 4.87 / 1.50 |
| Broom with new tile ranks | 57.8 / 76.4 / 524.2 | 0.35 / 5.49 / 1.07 |
| Museum hovercar, single run | 187.6 / 519.4 / 947.3 | 6.13 / 17.04 / 44.18 |

The first two train runs cover different distances. Restricting the samples to rail distances 10550–13370 yields 94 and 119 frames. Floor misses averaged 6.12 and 2.40, grass holes 18.20 and 7.10, pending props 34.98 and 37.34. Median draw time dropped from 108 to 91 ms. Worst draw rose from 398 to 420 ms. Frame intervals include work outside the drawing pass.

The increase in pending prop count prompted a second experiment, allowing a visible sprite batch after two visible floor jobs. That reduced mean pending props to 32.60 on the shared segment, but missing floor rose to 5.31, grass holes to 15.56 and median draw time to 102.2 ms. Removed the experiment. The retained version is the one used for the broom and hovercar rows. A broom outlier took 524 ms with only 46.2 ms spent drawing and 36.4 ms in simulation. The hovercar remains particularly slow.

An unrelated stray EOF token in western-homestead-art.mjs blocked startup and was removed. Two subsequent attempts timed out before the terrain worker's first reply during concurrent activity. They are excluded. No timeouts were relaxed. The 30 FPS target and reliable cold startup under load remain open.

The retained version passed 53 tests across railway-stream-scheduling, travel-profile, travel-floor, grass-field, railway-meadow-field and wild-lands using Node's test runner with shared module loading. Coverage includes split camera priorities, moving tile edges, disjoint samples, negative coordinates and identical meadow strokes with full versus restricted site checks.
Confirmation ran on a different stretch, rail distance 3105–5019. Both riders stayed aboard. One measured frame had a floor miss. Frame median / p95 / worst were 69.5 / 202.4 / 339 ms, 11.15 offscreen FPS. No renderer or stream errors. This is a separate observation, not a paired speedup.
