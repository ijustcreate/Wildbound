# Hogwarts and the northern continent

The Wild Lands map extends north across an ocean. Hogwarts occupies the northwestern landmass. The new terrain uses negative world Y so existing railway routes, landmarks, and saved positions keep their coordinates. The world overview and minimap both show the new coast.

The Shrieking Shack’s floor hatch opens a standalone tunnel after the Shack is accessible. Interact at the hatch or click it from nearby. The tunnel has a rope bridge over waterfalls, side grottoes, mine tracks, and an eastern stair that opens behind the statue in the second-floor Study Carrels. The route works in both directions. The front entrance on the northern grounds leads to Floor 1.

Hogwarts has five playable levels from B2 through Floor 3. The floor geometry follows the supplied plans in Wildbound’s pixel style. The two Floor 3 drawings share one map, with the aligned tower locations from the second drawing and the connected upper gallery from the first. The Main Entry fireplace on Floor 1 and the Reading Room fireplace on Floor 2 join the existing Floo network. Each successful trip consumes one pinch of Floo Powder. Floor changes and cross-map Floo trips use the shared party travel rules. The expedition checkpoint retains the active floor and positions.

The first art pass left oversized plank courses, visible passage strokes across room surfaces, and fixtures that could hide explorers. The refined interiors use Greyhaven’s native sprite-stack renderer for masonry, stacked floors, and fitted furnishings. Familiar barrels, crates, shelves, and furniture reuse compatible Greyhaven artwork. New layered models include the globe, book cart, reading chair, lamp, display case, orrery, and passage statue. The models share a ground pivot across eight views. Doorway placement follows the same structural geometry as the walking clearance.

The exterior uses Greyhaven’s masonry, round tower shafts, hipped slate roofs, and lanterns. The tunnel changes the repeated stone rim to varied rock courses, adds shaped roots and masonry stairs, and redraws the bridge with separate planks and weighted rope spans. Cave ambience follows the tunnel layer, with stone footsteps on the paths and wood footsteps over the bridge.

## Verification

The affected-system suite passed 95 tests. The muted Electron walkthrough passed 57 checks in source and 57 in the package. It walked the tunnel and covered the hatch, statue, all five floors, checkpoint restore, two-way Floo travel, four-player landings, and compact split-screen. The northern world passed 14 additional native checks with the terrain Worker enabled. The interior review compared two walking views per floor and reviewed all five floor maps. The package matched 2,167 runtime and asset files to the tested source.

## Desktop build 1.2.191

The normal-profile package was built from modified Hogwarts source staged on `a5537f3d36015b49f44f3073354d6e1d1329f98f`. The installed `dist/1.2.191/Wildbound-win32-x64/Wildbound.exe` passed the muted lobby boot. The executable, manifest, and eight Hogwarts runtime files matched the tested package by SHA-256.

The `Wildbound Worlds (1.2.191)` desktop shortcut targets `Play Wildbound.cmd -BuildDirectory "dist\1.2.191\Wildbound-win32-x64"`. The pinned launcher resolved the installed executable and build manifest. Local screenshots and receipts are in `test-output/hogwarts/`, `test-output/hogwarts-refine/`, `test-output/hogwarts-north/`, and `test-output/hogwarts-tunnel/`.
