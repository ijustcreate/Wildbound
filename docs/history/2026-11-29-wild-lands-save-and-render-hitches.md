# Wild Lands save and render hitches

Both recordings used Windows desktop build 1.2.228, seed 870674, one explorer and a 1.35× camera. The Forest capture starts at (9040, 8911) with a 77.3 ms rolling mean frame time. The Homestead capture starts at (8005, 7941) with a 145.9 ms mean before boarding. While riding, the mean reached 178.1 ms. The draw pass for actors, coaches and scenery took over 200 ms on some frames with zero enemies in view. The chunk queues were usually empty. The in-game save number measured the time from submitting the write to its completion.

Electron’s renderer serializes expedition checkpoints once and sends the JSON text to the existing save handler. That replaces an extra parse and the recursive copies of the checkpoint object across the preload bridge and IPC. The handler still validates the checkpoint and rotates the previous valid save into its backup. The field diagnostics show renderer capture and submission separately from write completion.

Wild Lands drawing now reuses the fixed freshwater bank paths and builds the animated rims and ripples each frame. The railway map reuses route paths until the geometry changes. The game skips gangway and Alley gate drawing when their projected art is outside the camera.

## Measurements

An isolated muted Electron test used the real checkpoint pipeline with a synthetic 1,101,540-byte Wild Lands record. Across 24 warmed saves, renderer work fell from 110.9 to 15.0 ms at the median and from 130.5 to 16.2 ms at p95. Synchronous bridge submission fell from 92.2 to 4.0 ms at the median. The test read back the current checkpoint and its backup. Receipts are in `test-output/save-stall/`.

The muted Electron scene replay used Iris Xe, dynamic shadows, a 1536 × 864 canvas, the recorded seed, and the two recorded positions. The moving case followed one explorer aboard a coach for 160 world pixels.

| Scene | Renderer draw median, before → after | Renderer draw p95, before → after |
| --- | ---: | ---: |
| Forest | 13.6 → 8.8 ms | 22.3 → 14.8 ms |
| Homestead platform | 52.9 → 25.6 ms | 79.8 → 37.9 ms |
| Moving coach | 76.2 → 34.2 ms | 244.1 → 65.6 ms |

The moving coach still spends substantial time drawing riders and their occlusion masks. Worker warm-up and Windows host load varied between runs. These measurements cover renderer CPU submission and do not measure sustained display FPS or physical controller response. The live normal-profile game remained open. Raw timing samples and CPU profiles are in `test-output/wildlands-hitch-228/`.

## Desktop build 1.2.230

The package was built from the modified `Wildbound_worlds` checkout at `a5537f3d36015b49f44f3073354d6e1d1329f98f`. The changed runtime files match `dist/1.2.230/Wildbound-win32-x64/resources/app` by SHA-256. The exact executable passed the isolated muted lobby boot with no renderer errors. Its Windows metadata, manifest and launcher all report 1.2.230. The desktop shortcut `Wildbound Worlds (1.2.230).lnk` targets `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.230\Wildbound-win32-x64"` and uses the normal save profile.

An exact-package Electron replay saved and reloaded a classic expedition, both Wild Lands slots, and a named local world in an isolated profile. It also verified backup rotation, a simulated write failure, and retry. Ten native pixel comparisons matched 1.2.228 for shoreline motion and camera shifts, gangways and the Alley gate. Normal and split railway minimaps and overview rails matched 4,154,260 pixels across several display scales. The rail cache also refreshed correctly after editing the route.

The save and rendering regression groups passed 29 and 69 checks respectively. The broader focused run passed 259 of 260 checks. Running its one failing bounded minimap coordinate assertion against the exact 1.2.228 runtime reproduced the same marker-position mismatch.
