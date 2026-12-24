# NPC dialogue placement — December 23, 2026

## Intent (BUG-01206, BUG-01207)

Professor Ashwick's conversation used the generic player dock, far from the actual Hearth Mouse. Hemming's outfit UI was forced to the left while the tailoring bench is at the lower right of storage. Both are existing-game placement bugs, not redesigns of the NPCs.

## Changes

- `src/playable-lobby.mjs`: project the live mouse position through the current lobby camera to anchor its conversation beside the actor (12px gap), account for viewport edges, preserve the existing card height, and invalidate its placement when the mouse moves. Simultaneously open player menus retain their separate non-overlapping docks.
- `src/hero-ui.mjs`, `src/storage-view.mjs`: single open Hemming dialogue, unlock view, and editor dock on the right; on sufficiently wide displays the non-interactive storage backdrop fits just left of the shop so that the NPC/bench remain visible. Small displays preserve full usable outfit layout. Simultaneous menus retain owning rails; actual split pane fitting remains responsible for keeping each menu within its view.
- No changes to gear, item transactions, player state, or save data. Placement uses existing layout caches and geometry, with no extra frame loops or scene-draw passes.

## Evidence

- `node --test tests/storage-view.test.mjs`: 3 passes, including reserved room footprint.
- `scripts/verify-wizard-mouse.cjs`: muted Electron, disposable profile. Actual native fireplace wait/approach, talk and food trade, leave/return passed; DOM popup gap was 12px from visible mouse, tracked a +20px position change, no errors. `test-output/wizard-mouse-1798067523628/report.json`.
- `scripts/verify-outfit-ui.cjs`: actual native interaction at Hemming's bench, compact and editor geometry at 1240x780, 840x620, 640x480, 400x700; desktop screenshots reviewed. `test-output/outfit-ui-1798067593055/`.

Mouse dialogue concurrency preserves rail ownership rather than stacking several cards directly beside a single NPC. The physical controller and user-specific saved-character layout remain player-verification items; the native fixture uses a disposable profile.
