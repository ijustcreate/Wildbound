# Island rendering performance — BUG-00273

The last paused diagnostic put one player on the dock island. A CPU profile showed repeated ocean band construction. Reuse the assembled water masks per canvas, design and tile rectangle, render the static shelf at its 4-unit grid resolution, and refresh the wash at freshwater cadence (12 Hz) with a bounded raster and vector fallback. No save or graphics setting changes.

Muted Electron with scripts/profile-rail-lag.cjs and WILDBOUND_VERIFY_APP pointing at each package's resources/app. Intel i7-1365U and Iris Xe, 1522 × 754, default shadows, one view at zoom 1, one player off train, three enemies and twelve props, terrain ready. After 30 warm steps, 80 timed steps at 1/60 simulation with timer yields. alphav0.48 to alphav0.51 in ms

- Draw median 46.1 to 11.9, update median 5.4 to 5.3, first draw 1527.8 to 1073.9.
- Loop median 62.05 to 28.75, mean 93.59 to 44.45, p95 201.1 to 92.7, worst 254.2 to 143.1.
- Three camera tiles and wash refresh/return checks passed. No console errors. 33 targeted tests passed. Local reports in test-output/rail-lag/v48-warm.json and packaged.json.

These are hidden-window loop timings. Foreground FPS, long sessions and multiplayer remain unverified. Background load and other source changes varied. Slow frames remain.

Modified Wildbound_worlds at e8e9ed35fad7221ebf6d80785b5010d9c986fc52. Both rendering files matched the package. Verified normal-profile shortcut Wildbound (alphav0.51).lnk targets Play Wildbound.cmd -BuildDirectory "dist\alphav0.51\Wildbound-win32-x64".
