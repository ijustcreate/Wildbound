# Live editor controls

Open **Edit** in a local expedition. **Save** writes edits to the current profile. **Hold simulation** pauses the world while you arrange it.

## Select and move

Click a prop to select it. Hover shows its name. Alt-click cycles through overlapping candidates. Rugs sit behind furniture in the pick order. Shift-click adds or removes an object, and dragging from empty ground selects a group. **Placement tools** can lock the current selection or every rug.

Drag the center grip or the object to move freely. Drag the colored arrows to constrain the move to one axis. Arrow keys nudge by the grid increment, and Shift multiplies the step by ten. A drag shows its displacement. Escape cancels it, and Undo reverses a completed drag as one action. Numeric fields accept world coordinates or offsets from the nearest named Homestead room.

Use **Placement tools → Grid** to snap and **Snap to nearby edges** for edge and center guides. Furniture can snap flush to wall edges. **Show door clearance** draws the door approach area. **Show bounds and pivot** distinguishes the artwork, available collision footprint, and anchor.

## Rotate, scale, and arrange

The round handle previews a quarter-turn and commits it on release. The inspector also has **Turn 90°**. Turning modeled furniture preserves its center and updates its facing and footprint together. Rug corner handles preserve proportions. The corners and **Tree size** control scale trees. Moving a tree keeps its original species, foliage seed, and branching pattern.

Use **Align & distribute** with multiple props selected. Align by either edge or the center on either axis, or distribute with equal gaps. Duplicate a selection to retain its spacing. The Homestead palette offers 19 modeled furniture kinds with native-rendered thumbnails, search, and recent choices. **Sample selected** arms the placement ghost. Click to place or press Escape. Name a selection to save it in the local preset list.

The inspector exposes chair facing, chest or gift state, lamp mode and light radius where applicable. Surface items and seat or fixture interactions appear under the selected furniture. Scripted fixtures display their movement restriction.

## View and inspect

The mouse wheel and **Editor view** zoom buttons change the editor view independently of play. By default they scale the rendered frame, preserving the player camera, its culling and streaming workload. At less than 100% the existing frame occupies a smaller area. **Render beyond player view** widens the world camera and requests scenery in the expanded viewport. Middle-drag pans that view. **Reset view** recenters and returns to 100%.

The view controls include enemies, weather, shadows, and selected unit paths. Artwork can contain painted shadows. Compact mode and docking are local inspector preferences. Use **Scene objects & checks** to select and frame obscured objects, inspect door clearance, inaccessible chairs and unsupported tabletop items, and hold a comparison against the original placements. **Test walk from here** places a temporary explorer on a walkable point. Arrow keys move it through the live collision geometry and Escape ends the test.

## Character routes

Enable **Show selected unit path**, choose **Characters**, and click a supported NPC. Drag a node to reposition it. Shift-click inserts a node after the selected node. Edited routes use the displayed spline as intermediate movement targets. Each character's native navigator still checks collisions and handles floor transitions.

Pirate crew have looping duty routes in ship-local coordinates with distinct deck, hold and nest levels. Greyhaven castle residents pathfind between scheduled activities and can use edited intermediate destinations on their current story. Diagon Alley and garden residents use scheduled stops, with editable waypoint sequences for the selected destination. Directly controlled explorers and transient combat targets have no authored patrol in these tools.

## Verification

The muted Electron harness exercises the visible editor, pointer input, undo/redo, isolated profile save, and a fresh expedition load. Its modeled furniture audit renders every palette kind in all four facings and compares painted pixels to the selection bounds. It exercises picking, moving, reversal and override replay for each pose. The tree regression compares a fixed wind pose before and after a real pointer drag.

Desktop 1.2.284 was packaged from modified source on Wildbound_worlds at commit 17c883788fcd0096ef7fe855dfd7513015d6ddb3. The full rebuild passed 2,923 tests and syntax-checked 1,536 runtime files. Two additional route regression cases passed in a separate run. The packaged renderer passed 58 muted Electron checks with zero renderer errors. The executable passed the isolated boot smoke test. All 2,455 checked runtime and asset files matched the working source by byte comparison.

The normal-profile desktop shortcut is Wildbound Worlds (1.2.284).lnk. It targets Play Wildbound.cmd with arguments -BuildDirectory "dist\1.2.284\Wildbound-win32-x64". The verified executable is dist/1.2.284/Wildbound-win32-x64/Wildbound.exe. No source commit or push was made. Verification used automated mouse and keyboard input. There was no physical controller playtest or frame-rate benchmark.

## Hogwarts castle props

On castle floors 1–3 and basements B1–B2, choose **Edit → Props**. Drag a furnishing or themed object within its room. **Scene objects & checks** lists selectable objects on the current floor. Moving the Astronomy Tower telescope also moves its interaction point. Moving solid furniture updates player collision. Save writes placements to the current profile under the floor’s scene key.

The editor previously exposed only the Duelling Club fixtures inside the castle and showed the outdoor-only message on other floors. The focused muted Electron check runs scripts/verify-live-edit.cjs with --hogwarts. It drags the Floor 3 telescope, checks its interaction point, exercises Undo, Redo and Save, and reopens the floor in a fresh game. A separate collision check moved the Astronomy Tower globe and checked both positions against the original and edited designs.

Desktop 1.2.286 contains the Hogwarts changes from modified source at 17c883788fcd. The shared rebuild passed 2,938 tests. The eight editor and verification files matched the packaged copies. The packaged editor passed the muted telescope drag and save checks, and the executable passed its boot smoke test. The normal-profile Wildbound Worlds (1.2.286).lnk shortcut targets Play Wildbound.cmd with -BuildDirectory "dist\1.2.286\Wildbound-win32-x64".
