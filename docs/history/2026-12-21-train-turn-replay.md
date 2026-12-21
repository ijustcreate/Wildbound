# Moving train and turn replay

BUG-00982 and BUG-00971. Tested modified source on Wildbound_worlds at f939494705ad9690376d286c447a5ebc510748e5. No package, profile migration, shortcut change or commit in this pass.

## What changed

Each heading change caused repeated polygon edge tests, two invisible sides per box, a scan of every furniture pair and fresh canvas allocations. Integer faces now traverse each edge once and fall back to the existing polygon painter on disjoint spans. Boxes emit the two visible sides in the original depth order. Interior sorting projects extremal corners, checks intersecting intervals and maintains a depth-ordered queue with stable tie and cycle handling. Empty tender interiors and wall-free foreground passes are skipped. Furniture can use the solid span writer up to the first translucent paint.

The first paired pass still had an outlier at 177.9 ms and created 1,233 canvases. The final pass reuses evicted non-roof canvases in the existing 12-megapixel cache. A roof can outlive eviction while it masks a rider. Its canvas is never recycled. Resizing clears old pixels and state. Fewer new canvas elements does not establish a GPU memory reduction.

## Replay and checks

Run the local Electron binary with scripts/verify-train-bend.cjs --mute-audio --record before changing the painters. After the changes use --compare in place of --record. The script snapshots train-art and train-furniture-order under ignored test-output/train-bend. Both renderers share their other dependencies. Do not re-record over the intended control. The replay alternates draw order, checks all 96 frames pixel for pixel, and excludes readback and the first cold frame from steady draw times. It draws only train layers in two panes at fixed 8-unit distance increments with two cutaways. It does not measure gameplay FPS.

| Measure | Original | Revised |
| --- | ---: | ---: |
| New layer canvases | 1,305 | 576 |
| Mean draw time | 38.3 ms | 29.4 ms |
| Median | 31.9 ms | 20.8 ms |
| p95 | 87.5 ms | 68.5 ms |
| Worst warm draw | 122.6 ms | 97.3 ms |

All 185 train tests passed. All replay frames matched. All 256 generated furniture layouts matched the previous ordering. The 20 train craft captures plus their 10 contact sheets matched the prior raster982solid output byte for byte. The 209 rider probes, 32 paired heading fingerprints and 80 camera-strip checks passed. No hardware controller test.

## Desktop timing

The muted source Electron test uses --gameplay-fps-test --quick --train --pose-probe --mute-audio with a temporary profile, two cameras and a 1762 × 938 canvas. The first final ride averaged 11.8 FPS with a 171.7 ms p95 over 120 intervals. Simulation ran at 1.001 times real time with no focus losses or renderer errors. The train-only result cannot be extrapolated to the full game. The prior 17.1 FPS sample covered a different length of track and desktop workloads varied.

After other game windows and unit tests cleared, the repeat averaged 7.6 FPS with 235.0 ms p95 and no renderer errors or focus losses. It covered 8,298 units versus 5,373 on the first final ride. There is no confirmed overall gameplay speedup.

An additional temporary hidden paired probe was removed after measurement. It alternated painters on each car in a running game and subtracted occupant callbacks. The 121 sampled draws contained 463 matched car calls. Each car stayed at one heading. The original used 548.9 ms total versus 500.6 ms revised (4.54 versus 4.14 ms per draw). The whole subjects pass averaged 50.9 ms including both painters and surrounding scene work. This test cannot measure presentation or turn performance. Instrument the non-car portions of the subjects pass separately, including rider masking, NPCs, scenery and effects, before selecting the next optimization. Track headings explicitly when choosing a gameplay route.
