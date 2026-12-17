# Split-screen frame pacing · BUG-00273, BUG-00379, BUG-00383

Windows Electron alphav0.70, modified tree at 42689d8388a133656f40f0ad339c00668e54dc6b. Normal profile shortcut Wildbound (alphav0.70).lnk targets Play Wildbound.cmd with -BuildDirectory "dist\alphav0.70\Wildbound-win32-x64". No save migration. The automated gameplay switch creates an isolated test profile.

The two panes were competing for one context-keyed coastline cache. Moving the divider invalidated world-space water masks and each pane painted distant swimmers. Cache each coast by renderer, check padded coverage and pool geometry, and skip swimmers outside a conservative margin. Reuse the most recent identical player pose within one scene pass before lighting. Invalidate on detailed surface writes and at scene exit. Rotate small lighting surfaces to reduce dependencies on previous copies. The 40 small slots use at most 10 MiB of raw RGBA pixels, excluding graphics driver overhead.

## Reproduction

Launch the packaged Wildbound.exe with --gameplay-fps-test --mute-audio and optionally --far or --near. Use --cpu-profile separately because it changes timings. Movement inputs run through normal updates and animation frames. Seed 273, 1762 × 938 canvas, zoom 1, shadows on, Intel Iris Xe, 60 Hz. Measure intervals between completed renderer draws after warmup. These are application timings, without hardware scanout telemetry. Reports land beside the executable under test-output.

| Moving scene | FPS | Median ms | p95 ms | Worst ms | Over 16.67 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Two panes, distance 24548–24683 | 28.59 | 32.90 | 54.30 | 90.4 | 360/360 |
| Solo cemetery | 27.81 | 34.15 | 49.70 | 72.5 | 360/360 |
| Reedwatch, two players sharing one camera | 6.69 | 143.90 | 201.60 | 267.5 | 360/360 |

Short source runs with 120 measured intervals reached 21.23 FPS before and 37.76 after at the distant vertices. Thermal load, movement and worker progress vary. Use the longer packaged numbers for handoff.

## Next targets

Highest priority is Reedwatch near (13697,2552). Subjects cost 78.6 ms median there and the ground pass another 34 ms. All 360 intervals exceeded 100 ms. The source CPU trace put drawOutlinedExplorer on 8429 of 12627 sampled stacks, including stamp and WebGL upload/draw work. Nine simulation ticks per median draw added another 16.2 ms. Test batching native layer coverage and color for the full cast while preserving per-character sorting, outlines, speech and live lighting. Forcing all intermediate canvases onto CPU storage did poorly at 5.68 FPS and was discarded.

All three packaged runs stayed focused and muted with no reported renderer errors. The separate 1522 × 754 fixed cemetery image matched control273 in all pixels. Eight edge comparisons, 16 silhouette checks, 12 worker comparisons and 21 focused tests passed. The full suite and moving co-op pixel equivalence remain unverified.

Other targets by scene follow.

1. Cemetery subjects took 19.7 ms median and 29.5 ms p95. The CPU profile concentrated in paintCemeteryProp and character layers. Test batching independent silhouettes into lighting atlases, preserving depth order.
2. Distant co-op spent 11.2 ms median outside timed updates and draws. Trace compositor, layout and scheduling separately before attributing it to GPU stalls.
3. The water and swimmer stage took 8.8 ms median and 16.2 ms p95 across both views. Two local pose reuses per frame still leave the outline part map and first assembly for each character.
4. Terrain hit 66.4 ms inside the worst distant frame. Updates reached 39.5 ms. Correlate individual worker deliveries, mask rebuilds and collision work with those spikes.

Ready stream images grew from 19 to 60 MiB in the cemetery and from 0 to 18 MiB at the edge. The coarse JS heap buckets stayed at 239 and 269 MB respectively. This sample does not establish a leak or measure GPU residency. The 60 FPS floor remains open.
