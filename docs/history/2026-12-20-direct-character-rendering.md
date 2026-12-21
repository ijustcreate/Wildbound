# Direct character drawing, Alpha158

The player reported severe slowdowns from the lobby through the map, especially Hogwarts, and asked to undo dynamic character outlines. BUG-00957 is ready for test. BUG-00273 remains open for slower areas, room entry and sustained gameplay.

## Changes

- Restored direct drawing of the fitted player rig and the original painted edges. A width of zero still incurred layer capture in the old path. Only comparison tools load that renderer now. The graphics preference remains available for item icon outlines and shows the actual sword icon.
- Reuse the same unlit pose for the lobby shadow and the player in a single frame. A second pass found the fitted idle clip sampled at 36 Hz while breathing ran at 15 Hz, defeating reuse on every 30 Hz step. Quiet portrait sitters and Reedwatch residents sample both together at 15 Hz, staggered by identity. Movement, explicit gestures, facing, speaking and player input stay live.
- Keep up to 48 projections per castle wall stamp. A repeated staff area view of 108 wall spans went from rebuilding 16 stamps per pass to zero after warmup. Other stack types retain their existing limit.

## Verification

115 focused tests passed across 17 files. The packager checked 1,881 runtime files and 7,977 relative imports. The muted packaged executable reached the lobby without errors. Packaged code passed 27 cached versus fresh pixel comparisons, 32 gear/direction checks and four distinct icon settings. Reviewed the poses, graphics panel, both castle views, lobby and swimming scene. All tests used temporary profiles.

The two muted, focused desktop walks used the normal game loop at 1762 × 938, zoom 1, dynamic shadows on, one equipped character in the first floor entrance. Use `Wildbound.exe --gameplay-fps-test --hogwarts --progressed --fps-pin --mute-audio` with the window focused. The shorter run added `--quick`.

| Measured frames | FPS | Median ms | p95 ms | Worst ms | Worst startup draw ms |
| --- | --- | --- | --- | --- | --- |
| 120 | 56.64 | 17.0 | 24.9 | 34.3 | 896.8 |
| 360 | 57.45 | 16.8 | 24.1 | 54.2 | 884.5 |

Both walks had zero unfocused samples, zero dynamic outline passes and zero renderer errors. One frame of the longer walk exceeded 50 ms. These are short, warm samples. No focused Alpha157 comparison, long session or all-map FPS claim. The user's 2 FPS report was not independently reproduced.

The separate offscreen test in `scripts/verify-direct-areas.cjs` steps a single equipped player through 36 moving frames per location after warmup. Use `WILDBOUND_VERIFY_APP` pointing at the package's resources/app, a distinct `WILDBOUND_AREA_LABEL`, and `--direct` for the new build. Ranges below cover the two run medians, in milliseconds of draw time. System load varied. These numbers exclude simulation and display scheduling.

| Scene | Alpha157 | Alpha158 | Alpha158 frozen NPC experiment |
| --- | --- | --- | --- |
| Lobby | 19.55–24.15 | 9.55–9.65 | 5.80–7.25 |
| Main Entry | 62.90–77.75 | 17.40–20.45 | 6.35–18.75 |
| Staff Dormitories | 49.30–50.65 | 11.80–12.25 | 4.70–7.40 |
| Reedwatch | 105.95–139.80 | 19.75–22.05 | 11.75–17.00 |

Each 144-frame comparison recorded 991 dynamic outline builds in Alpha157 and zero in Alpha158. The final two normal runs bracketed two test-only `--estimate-npcs` runs. That option replaces non-player draws with a single cached image per identity and size, retaining movement but freezing pose and lighting. It is an optimistic cost probe, unsuitable for gameplay. The player remained live. Full reports are in local test-output/direct-areas. Average time inside the entrance portrait actor draws alone was 8.1–9.1 ms per frame in normal offscreen runs. The two experimental entrance timings varied too much for a speedup promise.

## Suggested next work

1. Prepare castle ground, stairs and wall projections before the door opens, in bounded steps or during loading. A separate source CPU profile showed roughly 299 ms in castle ground drawing and 165 ms in stairs during the first 620 ms of castle rendering. Timings are inclusive and can overlap. Measure cold entry separately.
2. Pilot animated frames for the busiest fixed-costume portraits using the siege sheet workflow. Crop to the actual silhouette, preserve the pivot, and load only the active area. Keep the live rig for custom equipment, aiming, transitions, unusual actions and editing. Cache rare palette changes once per outfit. Use separate masks for frequently changing colors and apply hit flashes or lighting when drawing.
3. Compare warmed and cold runs with the same window, opponents, actual animation, route and effects. Track p95, worst, frames over 50 ms, memory across revisits and visual parity before expanding. Keep existing rendering as a fallback if a sheet is absent or out of date.

## Build

Normal desktop build from modified source at `f939494705ad9690376d286c447a5ebc510748e5`, branch `Wildbound_worlds`. No commit, push or web release. Verified the manifest, file version 0.158.0, launcher check, shortcut and 12 matching packaged files. The executable is `dist/alphav0.158/Wildbound-win32-x64/Wildbound.exe`. The desktop link `Wildbound (alphav0.158).lnk` targets `C:\Users\New User\Desktop\Wildbound\Play Wildbound.cmd` with `-BuildDirectory "dist\alphav0.158\Wildbound-win32-x64"` and the repository icon `assets/wildbound-icon.ico`. No preview flag.
