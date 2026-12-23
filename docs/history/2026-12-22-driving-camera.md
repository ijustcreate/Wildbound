# Speed-aware local driving camera (December 22, 2026)

Base: verified desktop Alpha196 source, Git HEAD 4a27997fc8ce62c7bcea0144b0fe8192d96d1301 with exact scoped release overlays. Work in isolated source checkout; normal player saves and pinned releases untouched.

## Problem and implementation

Driving previously used a fixed 0.85 scale with no speed-based framing. Dynamic split also used generic avatar facing even while reversing. A single camera target now uses the occupied vehicle's authoritative signed speed and current heading. At rest the existing preferred zoom and center remain; forward and reverse travel blend progressively, widening toward 0.74 at high speed, with a lead up to 120 world units / 20% of either pane axis. Actual visual travel determines direction (not throttle or aim). The regular camera retains its native scale after exit, with a short smooth blend instead of the immediate walker snap. High-speed split follows faster to preserve forward visibility, independently in each driving pane. Shared views average road look-ahead over the party, so other players stay framed and opposing drivers do not fight the camera. Road framing respects min-zoom when relevant, existing player fit, bounded world, existing room/overview/editor camera modes, and leaves train riding unchanged. A read-only layer house accessor avoids activating and swapping any world scene to look up another pane's vehicle.

The implementation adds no new renderer passes, persistent simulation fields, timers, textures or save mutations. On-foot paths skip vehicle target computation; the driver path scans only the handful of nearby/owned vehicles already in world state. Wider views may still draw different visible scenery.

## Changes

- src/driving-camera.mjs (new helper)
- src/core.mjs (Classic)
- src/render.mjs (follow, seat HUD anchor)
- src/train-world-art.mjs (Wilds/Maple, release blend)
- src/split-screen-renderer.mjs (shared/split per-camera framing)
- src/expedition-player-layers.mjs (non-mutating inactive layer house lookup)
- tests/driving-camera.test.mjs
- scripts/verify-driving-camera.cjs

## Verification

41 camera, split, scale, opening and focused unit tests passed. Native Electron uses the actual game's standard controller input frame, a real parked Maple sedan on an existing road, actual gas, braking, reverse, steering, dismount, and dynamic split. Tests are muted with an isolated temporary runtime profile, no user saves or system audio changes. Initial audits at all checks in both orientations confirmed actual camera motion, no renderer errors: ~70 mph southward travel, camera scale .755 vs .85 at rest, positive ahead offset (~58–62 world units); backwards travel has positive reverse lead (~20); exit converges to scale 1 and character center; dynamic split maintained view ownership and clipping. Final packaging requires rerunning the supplied native audit using WILDBOUND_VERIFY_APP pointed at the exact packaged app, including portrait (WILDBOUND_CAMERA_PORTRAIT=1). CPU draw timing samples fixed .85 vs road framing on a frozen fixture, alternating 32 measured samples each after four warm pairs. These are not device presentation FPS and cannot establish the 30 fps game target. No real physical controller or personal progressed profile was used.

Tracker BUG-01134. Mark ready-for-test only after packaged checks and new launcher verification; no claim of physical acceptance.
