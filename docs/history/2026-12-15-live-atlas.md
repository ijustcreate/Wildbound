# Live Atlas painting in Wildbound

Open Edit Wildbound World.cmd on the normal desktop profile, enter the outdoor Wild Lands in a local game, and choose Edit. Hold simulation is optional. Choose Ground or Collision. Full map fits the world beside the panel. Scroll over a point to zoom, middle-drag to pan, Alt-click in the overview to zoom directly to a location, and use Return to player to follow the explorer. Other tools keep their click-to-zoom behavior.

## Try making an island

1. Choose Ground, then Lake with beach. Drag out a generous ellipse. The preview shows the three bands. Releasing creates sand, shallow water, and deep water where terrain allows. Small ellipses may have room for only the outer bands.
2. Choose Straight line, Shore · raise sand, and a brush width. Drag across the middle to build a causeway. Choose Filled ellipse to add an island. Use Shift-click to pick an already painted material or collision override.
3. Use Collision to block a route or clear ordinary obstacles. Red blocks, green clears, Restore removes an override. Protected structures and water have separate rules.
4. Esc cancels a stroke in progress. Undo and Redo operate on a whole drag. Original ground clears terrain overrides. Save writes local live edits. Zoom in to inspect trees and buildings before walking the area. Painting does not relocate scenery.

## Rendering and limits

The map click previously always navigated and skipped all editing. Ground and Collision now use the renderer's screen-to-world transform at every zoom. Freehand and line tools sample each crossed grid row or column with no fixed sample cutoff. Their widths range from 1 to 41 cells. A rectangle, ellipse or lake can span up to 32,768 cells in its bounding box. For larger regions, paint adjacent sections. The editor processes large fills in slices with a 4 ms target for applying cells. The renderer, history and persistence have separate costs.

Below 42% the bundled Wild Lands Atlas remains the scenery background. Live ground edits occupy transparent 128 × 128 textures for each edited 512-unit section. A changed cell invalidates its visual and the four adjacent cells, even across section edges. The next visible frame redraws those cells and composites the textures. Collision uses separate 32 × 32 textures in the Collision tab. These are disposable drawing caches. At 42% and above the native game renderer reads the same terrain cells. The dry material brushes preserve native terrain rules. Use the dedicated Shore and water brushes to change travel surfaces. Wide view scenery is still a snapshot, so moved props and animated events require close view. The standalone Atlas export remains unchanged.

## Handoff

Source checkout Wildbound_worlds, starting revision e8e9ed35 with unrelated local edits. No package, shortcut, profile migration or push. The source launcher uses node_modules/electron/dist/electron.exe . without --preview. Reopen the launcher to load source changes. The muted test uses its own temporary profile.

Reproduce with node_modules/electron/dist/electron.exe --mute-audio scripts/verify-live-edit.cjs --live-atlas. The test saves screenshots and requestAnimationFrame sample summaries to test-output/live-edit/source. The samples use the 1200 × 810 offscreen window, one player and Hold simulation. They measure intervals between frame callbacks, including scheduling delays. They do not measure input latency or guarantee a frame rate on different hardware.

## Measurements on December 15

The live-atlas run passed 16 checks. A 1,301-cell lake changed a sample at world (6496, 4800) from RGB (49, 66, 53) to (36, 91, 118). Undo restored the original pixel and travel state. The test also painted a straight shore, sampled it, filled a rectangle and ellipse, and checked collision, close zoom, save and fresh reload. The earlier test pixel near the player's gold marker was obscured, so the test now samples farther east.

Frame interval in milliseconds | Samples | Median | 95th percentile | Maximum
---|---|---|---|---
Before drag | 24 | 16.7 | 16.7 | 16.8
During drag and paint | 22 | 16.7 | 33.4 | 33.4
After paint | 36 | 16.7 | 16.8 | 16.8

All 24 Live Edit unit tests passed. The 11 camera checks passed in muted software-rendered Electron. A repeat of the separate world-grid test hit its timeout after the shore capture. No specific cause was established.
The software-rendered world-grid rerun passed all 20 checks, including fresh boot and saved water, shallows and movement overrides.
