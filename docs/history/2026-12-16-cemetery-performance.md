# Cemetery frame times · BUG-00273

The last paused diagnostic showed one player near (5126, 5639). A muted Electron CPU profile attributed heavy drawing work to cemetery prop lighting. Skip offscreen lighting and contact patches using their separate output rectangles, with a margin for camera snapping. Keep tree pose requests active and retain the full filtered path. No change to graphics settings, art or saves.

Run scripts/profile-rail-lag.cjs with local Electron, --mute-audio --inland and optionally --profile or --after. The frozen comparison used local modifications over 9fc586be, changing only cemetery-lighting.mjs and train-world-art.mjs between runs. Intel i7-1365U, hidden 1522 × 754 canvas, one view at 1×, default shadows, one player off train, 13 enemies, 191 props, 2685 grass instances. Seed 273, worker terrain, 30 warm steps and 80 measured with timer yields. Local reports in test-output/rail-lag/inland-{control273,frozen273}.json.

| Milliseconds | Median before / after | p95 before / after | Worst before / after |
| --- | --- | --- | --- |
| Loop | 61.0 / 56.7 | 168.0 / 168.3 | 257.3 / 236.8 |
| Draw | 50.1 / 43.3 | 72.2 / 63.0 | 89.2 / 69.8 |
| Update | 3.9 / 4.3 | 8.7 / 9.8 | 75.4 / 51.8 |

First draw rose from 1455 to 1744 ms. Background load varied considerably. Long stalls persist. Foreground FPS, other maps and multiplayer remain unverified. The last stationary frame matched pixel for pixel. Eight synthetic edge comparisons at four zooms with sun and moon lighting passed with smoothing off. Rejected software scratch canvases after 31,646 differing pixels. 89 focused Node tests passed. No full suite.

Other work advanced HEAD to 42689d8388a133656f40f0ad339c00668e54dc6b during testing. This source change remains uncommitted. The separately built normal-profile alphav0.66 shortcut targets Play Wildbound.cmd -BuildDirectory "dist\alphav0.66\Wildbound-win32-x64" and does not include these changes.

## Foreground follow-up · BUG-00273, BUG-00379 and BUG-00380

The walking profile showed repeated layer copies and a first-use material read during ghost rendering. Keep outline color and depth assembly on default canvases for WebGL, skip RGB-only shading on the dedicated player shadow mask, drop unused texture reads and calculate fixed segment geometry once per limb. Kept the earlier culling. Rejected a separate tree edge cache due to inconsistent timings. A late diagnostics event on exit from alphav0.67 now checks for a destroyed window.

Muted foreground Electron on Iris Xe, same location, walking 133 units, one player off train at zoom 1, 90 warm and 360 timed intervals. Run scripts/profile-rail-lag.cjs via local Electron with --mute-audio --inland --foreground --game-loop --walk and WILDBOUND_VERIFY_APP set to each absolute resources/app folder. The 1522 × 754 comparison recorded 20.44 to 28.51 FPS, median 50 to 33.3 ms, p95 66.6 to 50 ms and worst 150 to 83.3 ms from alphav0.66 to alphav0.68. Local reports in test-output/rail-lag/inland-walk-alphav0.{66,68}.json. Load varied between runs. Other checkout changes are included in the package.

Wildbound.exe --gameplay-fps-test --mute-audio runs with a disposable profile using the normal animation loop, measuring completed draw intervals. The 1762 × 938 executable test with shadows enabled recorded 20.05 FPS, 48.1 ms median, 62.1 p95 and 98.9 worst. All 360 samples were focused, 137 over 50 ms, none over 100. Exit 0, no renderer errors. Report beside the executable in test-output/gameplay-fps.json. Occasional hitches remain. Multiplayer, longer runs and other areas unverified.

Final package matched the stationary control frame exactly. Eight camera edge tests, 16 shadow silhouettes and 12 water frames passed. Also compared 96 Explorer poses during outline work. Full suite 3330/3331. Updated outdated hair test bounds to cover both scan widths and all 12 frames. All three passed on rerun. Ran project packaging and shortcut scripts separately after rerun. Twelve focused tests passed after shutdown guard, syntax checked 1786 runtime files.

Modified 42689d8388a133656f40f0ad339c00668e54dc6b, no commit. Verified manifest, executable, eight packaged files and normal-profile Wildbound (alphav0.68).lnk pointing to Play Wildbound.cmd -BuildDirectory "dist\alphav0.68\Wildbound-win32-x64". Use alphav0.68 for the shutdown fix.
