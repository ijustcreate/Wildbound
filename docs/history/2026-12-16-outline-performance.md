# Character rendering and desktop frame pacing · BUG-00384, BUG-00273, BUG-00379

Windows desktop alphav0.71 from modified 42689d8388a133656f40f0ad339c00668e54dc6b. The normal profile shortcut Wildbound (alphav0.71).lnk calls Play Wildbound.cmd with -BuildDirectory "dist\alphav0.71\Wildbound-win32-x64". Verified executable metadata, manifest, launcher and source hashes for the renderer and gameplay probe. No commits or save migrations.

## Why this can preserve pixels

The previous renderer repeatedly copied entire 288 or 432 pixel squares for individual boots, sleeves and other layers. For a transformed rectangle, write each device coordinate as u + s·a + t·b with s,t in [0,1]. Its minimum is u + min(0,a) + min(0,b). The maximum uses max instead. Round outward and pad by two device pixels. Reuse the same rectangle for color and part identity, retaining order even for empty layers. Paths, filters and shadow effects use conservative full bounds. Opaque ID fill leaves no destination contribution under source-atop. Partial alpha uses source-in.

Of the 25 shader offsets, the center cannot contribute an overlap or be transparent while the center itself is opaque. The four corners have squared distance 8, outside the largest threshold 5. The shader skips these five offsets. The driver decides actual instruction counts. A separate packed-texture experiment matched the cast sheet but took longer to assemble and timed out during gameplay. It was discarded.

## Reproduction

Use scripts/gameplay-fps.cjs via the packaged Wildbound.exe --mute-audio --gameplay-fps-test with the flags below. Movement is scripted in the live game loop. The train moves with both riders at the outermost walkable longitudinal coordinates. Regional tests place one player near the most distant boundary vertex from the other player's starting location, inset 20 units per axis. The game enforces its own collisions. The far test starts just inside opposite extreme vertices. Distances change with movement.

Intel Iris Xe, 60 Hz, 1762 × 938, zoom 1, dynamic shadows on, seed 273. Timed 360 intervals per scene after 90 ready warmup draws. Temporary profiles, audio muted before play. Results measure application draw completion, excluding startup and without display scanout telemetry.

| Scene and flags | FPS | Median ms | p95 ms | Worst ms |
| --- | ---: | ---: | ---: | ---: |
| Reedwatch --near | 8.97 | 105.15 | 147.1 | 179.8 |
| Cemetery --cemetery-pair | 31.53 | 29.90 | 44.0 | 71.3 |
| Train --train | 11.84 | 69.40 | 169.8 | 307.5 |
| World ends --far | 35.66 | 27.10 | 40.0 | 77.7 |
| Solo cemetery | 29.00 | 32.50 | 50.0 | 75.5 |
| Reedwatch --near --regional | 8.09 | 119.75 | 170.5 | 201.4 |
| Cemetery --cemetery-pair --regional | 24.97 | 38.00 | 53.5 | 86.6 |

## Adversarial review

- **Can this sustain 60?** No. 2519 of 2520 intervals exceeded 16.67 ms. Reedwatch distant subjects alone cost 73.9 ms median. At the train spike, subjects cost 209.6 ms within a 307.5 ms frame. The five-car train traveled 9088.5 route units. Both riders remained in cars 0 and 4 at 1166–1271 world units of separation. The edge test reached 24683.
- **Could the improvement be noise?** One run per case is insufficient to isolate causality. Compared with alphav0.70, Reedwatch nearby averaged 8.97 vs 6.69 FPS and opposite world ends 35.66 vs 28.59 FPS. Solo cemetery improved slightly on average while worst frame worsened from 72.5 to 75.5 ms. Worker readiness, NPC motion, frame-dependent simulation catch-up and system load vary. No synchronized GPU trace or exhaustive room coverage.
- **Could cropping change the art?** With WILDBOUND_VERIFY_APP pointing to each build's resources/app, run Electron scripts/profile-rail-lag.cjs --mute-audio --cast-check. The 2816 × 4096 sheet has 176 nonempty cells. Run Electron tests/compare-desktop-outlines.cjs --mute-audio alphav0.70 alphav0.71 for 80 synthetic cases. Zero differences on both comparisons and on the 1522 × 754 fixed cemetery capture. Also passed 8 edge, 16 silhouette, 12 worker and 22 focused tests. Full suite and every moving costume, editor path, device and driver remain unverified.
- **What remains?** Each actor still pays for full-surface texture submission, articulated painting and shader work. Investigate an exact multi-actor submission path with measured graphics queue waits before replacing the existing renderer. The train stream's ready image counter rose from 49 to 90 MB, without proving a leak.

The instrumented cast comparison counted same-size square canvas drawImage submissions. Requested source area fell from 671,514,624 pixels in 4376 calls to 52,964,512 in 3746 calls (92.1% less area). Both issued 132 WebGL draws. Instrumented sheet elapsed times were 1578.4 and 1694.2 ms respectively. This is a reduction in requested area only. It does not demonstrate lower physical bandwidth or improved isolated throughput.
