# Atlas navigation in Live Edit

Wildbound_worlds at 2d01cb2e with local changes. Run Edit Wildbound World.cmd for source Electron on the normal profile. No packaged build or shortcut change.

Previously the inspector stopped at a quarter of the player zoom. In a local Wild Lands outdoor game, open Edit and select Full map or scroll out. The gold dot shows the player. Click a location to frame it or scroll in over it. Middle-drag pans. Return to player restores normal framing. Hold simulation pauses activity if needed. Moving the camera leaves character coordinates alone.

Live Edit fits the bundled Atlas overview beside the inspector. The preview is a static copy of dist/Atlas/raw/wild/overview.png with the world bounds from dist/Atlas/maps.js. Refresh assets/live-edit-wild.png and check src/live-edit-atlas.mjs bounds when regenerating the Atlas. At 42% and above the native camera renders local content and edits. The Homestead roof is hidden for remote inspection. Scene and object restrictions on existing editing tools remain.

Muted Electron scripts/verify-live-edit.cjs --atlas-camera passed 11 checks including compact sizing, cursor anchoring, remote furniture movement, northern collision and stationary player coordinates. Inspected full-map.png and remote-homestead.png. Single-player testing only.
The muted --world-grid regression run passed all 20 checks, including saved terrain and collision replay.
