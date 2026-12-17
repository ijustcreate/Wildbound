# Automatic railway crossings in Live Edit

On Wildbound_worlds at 2a922d62 with local changes, loaded ponds already supported the player, but cached railway art could keep showing ballast during a stroke. Atlas terrain also obscured the baked track.

Terrain writes now invalidate nearby rail tiles including approaches. Gameplay and edited atlas chunks render the same native bridge geometry, with continuous timber edges. Undo, redo and replay use the same write path. Painting does not reset destroyed spans. Grass can replace painted water on native dry ground. Use Shore to raise native water.

The seven focused Node suites passed 26 tests, including cache reuse and invalidation, deep and shallow deck support, bridge damage and placement. Muted source Electron used a disposable profile and the prior Fern Glade pond. Verified grass, deep water, atlas undo and redo, moving a tree to the north bank, walking on the deck and swimming off the edge. Existing vegetation can remain in water and native trees still have region limits. No full-world performance benchmark or packaged build.

Run Edit Wildbound World.cmd from the repository root for the normal source profile. The captioned, retimed capture is in Progress pictures/Wildbound - Fern Glade Rail Bridge.mp4. Demo changes were isolated from player saves.
