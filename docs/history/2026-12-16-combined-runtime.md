# Combined desktop and runtime animation tracks · BUG-00421–00423

alphav0.83 from modified 42689d8388a133656f40f0ad339c00668e54dc6b. Normal profile. Desktop Wildbound (alphav0.83).lnk targets Play Wildbound.cmd with -BuildDirectory "dist\alphav0.83\Wildbound-win32-x64". No save migrations. Automated runs used isolated muted profiles.

## Changes

The renderer rebuilt sorted key lists on every paint. Weakly cache sparse per-joint tracks on first use. Recompile on key layout, timing or membership changes while reading current values and interpolation. Poses remain scoped to one paint. No changes to authored JSON. Desktop animation overrides now load separately from the frame editor. Studio and workshop tools share a deferred import. Edit mode uses its own deferred inspector with a small runtime that restores saved overlays first and hands the original placement coordinates to the editor on first open.

## Checks

- 82 targeted Node tests. Packaging syntax checked 1,803 runtime files. Full repository test suite was not run.
- Muted Electron comparison against alphav0.81 matched 210 player poses including fractional and wrap times. Median batch mean fell from 46.5 to 39 microseconds per pose across 100 alternating 400-sample batches per version on a busy host.
- Static app dependency graph went from 1,744 to 1,696 JS modules. All eight tracked entry modules for editor, workbench, workshop and Studio were absent at boot. Shared runtime adapters remain. No startup time or memory claim.
- Source live-edit verification passed 65 checks including restoration of props, routes, terrain and headwear. Updated the outdoor zoom assertion for the existing atlas camera. Compact world-grid test passed 21 checks in both source and packaged files. Desktop worlds/Studio test passed 14 checks including deferred UI, preview, simulated controls and small window. No physical controller test.
- Verified manifest, launcher and pinned shortcut, and matching packaged hashes for nine changed runtime files.

## Gameplay

Wild Lands solo, 24 enemies, one view, 1762×938, zoom 1, shadows on. Run each executable with --gameplay-fps-test --mute-audio --quick. Test uses 90 qualifying warm draws followed by 120 measured intervals. Exclude any lost-focus runs. Versions also differ in other rendering and simulation work, so these measurements do not isolate animation or editor changes.

| Build | FPS | Median ms | p95 ms | Worst ms | Mean subject drawing ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| alphav0.81 | 6.72 | 146.05 | 204.8 | 242.2 | 86.1 |
| alphav0.83 | 7.82 | 125.85 | 174.0 | 190.2 | 70.9 |

One valid run each. Subsequent attempts lost focus or reached the five-minute timeout on .81. Neither build met the 16.7 ms frame budget in any measured interval. The next profiling target is actor drawing. Local successful reports are test-output/rig-fps-alphav0.81-solo-2.json and test-output/rig-fps-alphav0.83-solo-1.json.
