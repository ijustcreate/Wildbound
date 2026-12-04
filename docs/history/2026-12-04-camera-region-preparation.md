# Wild Lands camera crossings

Region arrival could repeat static clearance checks on the renderer. First use of a worker bitmap could allocate and paint a second canvas. Offscreen landmarks expanded their walls and furnishings every frame.

The worker supplies clearance decisions, collision bucket addresses and visual cells. Queued records activate in groups of 32 props. A draw or collision query can finish the needed record immediately. Local placements and gravestone damage still apply on the game thread. Cell queries preserve draw order and use live prop coordinates when placement overrides exist.

Streamed props draw from worker-owned bitmaps with eviction checks. The synchronous fallback keeps writable canvases. Prewarming prefers visible props, then props ahead of the camera. Landmark bounds follow edit revisions. Vehicles and hearths remain independently eligible. Lighting, shadow and tree lists share a traversal and retain their original margins.

Two regressions check landmark movement beyond old bounds and matching scenery order and collision after partial activation. A muted single-player Electron benchmark crossed 756 world units east at y = -5012, returned, warmed the route and repeated the crossing. Each pass recorded 64 draws in a 1775 by 975 window.

| Draw CPU p95 in ms | 1.2.292 first | Revised first | Revised repeat | 1.2.292 repeat |
| --- | ---: | ---: | ---: | ---: |
| First crossing | 54.4 | 38.6 | 44.6 | 54.5 |
| Immediate return | 35.0 | 22.7 | 21.2 | 41.9 |
| Warm crossing | 33.3 | 16.9 | 35.2 | 33.5 |

The second pair reversed run order. All warm runs drew 67 to 95 scenery entries. Worker readiness and machine load varied. The largest revised cold draw took 92.5 ms. Both revised warm runs ended with 20 directly drawable bitmaps and 16 prepared world records. Worker errors were empty. This measures CPU submission, not display FPS. Local results and profiles are in `test-output/camera-crossing/`.

## Desktop handoff

Verified standard package 1.2.293 from modified checkout 17c883788fcd0096ef7fe855dfd7513015d6ddb3. The numbered Desktop shortcut invokes `Play Wildbound.cmd -BuildDirectory "dist\1.2.293\Wildbound-win32-x64"` in the repository. Normal play uses the normal save profile. The muted executable boot check reached the lobby with zero renderer errors. The packaged camera route verified 16 worker-prepared regions and 20 directly drawable cached bitmaps by the warm pass. One earlier cold package run under concurrent load peaked at 132.7 ms and had very little scenery ready. A readiness-gated rerun completed with p95 draw times of 31.5, 18.9 and 17.8 ms on the first crossing, return and warm crossing. It used a different startup condition from the comparison above.

The initial 57 focused regressions and both new cases passed. A separate full-suite run encountered four test-file import failures during concurrent Observatory edits. Those files passed all 27 tests on retry. The duplicate full-suite build was stopped after the shared package became available. A full-suite pass from a frozen checkout was not established.
