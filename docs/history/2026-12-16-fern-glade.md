# Fern Glade clearing · BUG-00298

Four procedural trees hid the fruit chest and crowded the south road. The surface scenery filter now opens a short north–south walk while retaining the western canopy and Live Edit precedence. A depth-sorted glowing stone beside the existing chest uses the night lighting system. The blade is scenery. The chest retains the camp reward and healing logic.

Reference #198 informed the glowing blade, stone, skull and adjacent chest. #189 and #35 informed the broken flower banks and shaded entrance. At 360 px the blade occupies about 65 px versus about 60 px in the reference. Kept the existing road and railway instead of adding water.

From Wild Lands, pause and choose Developer tools → Developer cheats → Wild Lands → Fern Glade → Travel to destination. Walk south from (6500,3530), use E by the chest (6500,3650), and continue south to the road.

16 tests passed across fern-glade, forest-landscape and wild-lands. Muted isolated source Electron at 1× view zoom, terrain streaming disabled. Walked under the west canopy, through dusk to the road and back, opened the chest and checked native and 2× captures. No personal profile or package touched. Base 2f4c50c3 with local changes.

## Scale and perspective revision

The original chest was wider than the explorer was tall and its 125-unit prompt obscured the coarsely drawn landmark. First pass reduced chest width to about 46 screen pixels against a 65-pixel explorer at 1x. Reworked #198's sword and skull at one world pixel per cell with a foreshortened mossy stone and a smaller light. Fern Glade alone uses 34-unit chest reach. Second pass tapered the worn path and broke up the rectangular shadow with grass and loose stones. The new low rock footprint allows outward motion from an old save inside it.

On 2a922d62 with local changes, 19 tests passed across fern-glade, forest-landscape, wild-lands and wild-lands-progress. Muted isolated source Electron with terrain streaming disabled confirmed the approach, dusk road exit, chest opening, stone stop at y=3649 and walk around to y=3689. Checked both sides for occlusion, native and 2x. No desktop package rebuilt.
