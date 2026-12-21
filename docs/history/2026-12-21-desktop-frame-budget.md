# Desktop frame budget

BUG-00969 / BUG-00970 / BUG-00971. Tested modified source on Wildbound_worlds at f939494705ad9690376d286c447a5ebc510748e5. The launcher identified alphav0.158 before this work. No package, shortcut, player profile or authored art was changed by this pass.

The current renderer already draws characters directly, caches poses and staggers idle Reedwatch residents under pressure. Item icon outlines are separate. Keep those decisions. A repeated cel-shaded pose still required a synchronous pixel readback and hash. Connect completed seated and idle poses to the existing bounded cutout cache and invalidate on canvas reuse. Retain frequently used idle poses at capacity. Cull distant following heroes, escaped frogs and Reedwatch trees per camera. Reuse the same wind sample across each moss curtain's three bands.

Settings → Graphics → Adaptive effects defaults off. It temporarily reduces shadows and the particle budget during sustained slow gameplay, with delayed recovery. It leaves the player's shadow preference, native raster, movement and simulation intact. Live Edit bypasses it. The gameplay benchmark supports --fps-graphics=adaptive and now rejects pauses.

Muted disposable Electron profiles, Iris Xe, 1762 × 938 backing canvas. The ordinary moving route covered 1312 units with no stops. Standard averaged 34.2 FPS (median 26.1 ms, p95 56.1, worst 79.1). Opt-in averaged 35.8 (25.7, 49.5, 85.6). The reduction never engaged on those routes. An early co-op run at 36.8 spent part of its time paused and is invalid.

Separate moving samples during this work included Reedwatch co-op 24.5 FPS (65.4 ms p95), distant split 22.8 (64.2), railway 12.9 (150.9). Opt-in co-op and split measured 15.0 and 20.1. A later co-op pair fell to 9.9 and 7.9. Other desktop jobs overlapped and CPU utilization reached 100%. Do not attribute differences to the changes. Train opt-in lost focus. No stable 30 FPS acceptance or hardware controller verification. The train subject pass accounted for 50.6 of 61.0 ms average drawing time. Profile that pass on a quiet machine before further quality changes.

48 targeted tests passed across cadence, pose reuse, cutout art, resident timing, shadow settings, Reedwatch and train students. Reproduce using Electron with --mute-audio --gameplay-fps-test --quick plus --ordinary, --near, --far or --train separately. Record focus, movement, simulation rate and active adaptive samples.
