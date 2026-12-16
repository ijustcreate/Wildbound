# Foreground island benchmark — BUG-00273

The 60 FPS goal is still open. alphav0.53 is the corrected desktop package from modified Wildbound_worlds at e8e9ed35fad7221ebf6d80785b5010d9c986fc52. Normal-profile shortcut Wildbound (alphav0.53).lnk runs Play Wildbound.cmd -BuildDirectory "dist\alphav0.53\Wildbound-win32-x64". All nine affected runtime file hashes matched and --check passed. Other ongoing work was included in the build.

The CPU profile identified repeated path construction, mask assembly, plant drawing and collision queries. The renderer joins native water runs, reuses world-space coverage while moving, caches static flowerbeds and avoids empty reflection passes. Village movement uses the existing scoped collision queries. Unlit furniture bypasses candle occlusion scans. No quality settings changed. The worker draws the next 12 Hz shoreline tick using the same paths. Under overload alphav0.52 discarded late frames and repeated work synchronously. alphav0.53 can display completed wave geometry up to two ticks late, invalidates on contour changes, and falls back synchronously on larger jumps.

Run node_modules/.bin/electron.cmd scripts/profile-rail-lag.cjs --foreground --game-loop --walk with WILDBOUND_VERIFY_APP set to the absolute package resources/app directory. The muted, isolated harness captures the normal application frame callback, injects alternating walking input, and samples requestAnimationFrame intervals, including the HUD and fixed-step catch-up. These are callback rates, not a count of display presents. One player at (14924,-3270), single view at zoom 1, default shadows, 1522 × 754 canvas on a 60 Hz Intel Iris Xe system. 90 warmup and 360 measured frames. Other test suites were running and CPU usage reached 100%. Timings vary with background load. No unloaded 60 FPS verification.

76 targeted tests passed during development. Both final renderer paths produced identical pixels for a 12-frame wave sample. The foreground run checked tile changes and rendered a 130-unit walk. The opt-in --experimental-vm-modules syntax checker parsed modules in process and rejected malformed JS and MJS fixtures. The default path retains node --check. The package passed 1,773 runtime syntax checks.

## Measured walking results

- alphav0.51 averaged 8.74 FPS with 116.5 ms median, 166.6 ms p95 and 249.9 ms worst. Median drawing took 54.35 ms.
- alphav0.53 averaged 17.58 FPS with 50.0 ms median, 83.2 ms p95 and 100.1 ms worst. Median drawing took 21.25 ms. The worker supplied 258 wave frames and 13 were local. The main loop still spent 20.3 ms median on simulation including catch-up.
- Both runs had zero unfocused frames and no renderer errors. They used the same input pattern but different numbers of simulation steps. Other tests and the checkout changed during development. Reports are under test-output/rail-lag/walk-alphav0.51.json and walk-alphav0.53.json. Recheck with the parallel suites idle before extrapolating to normal play.
