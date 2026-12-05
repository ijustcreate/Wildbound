# Brinebell residents and character creation

The original resident rigs shared a silhouette and lost the faces, hair and trade tools at game scale. The three supplied turnaround sheets now provide all eight painted views for each of the fifteen residents. The sprites follow the Wildbound player skeleton. Animation Studio exposes their head and hair, sleeves and gear, clothes, and legs as paintable layers. An NPC's appearance editor also offers a custom explorer outfit.

Character creation includes six dyeable Brinebell hairstyles and three faces. The five height settings move skeletal attachments and slightly adjust physical melee reach. Level 3 preserves the existing proportions for older characters. Held items and facial features retain their size.

At the Copper Gull, ask Jory to play the original ten-second reel. The bow uses the editable `play_violin` clip. Listeners within 185 world units when the tune ends gain a three-minute Lighthearted effect. It adds 5% to experience, including fractional awards. Hearing another performance refreshes the timer.

`node scripts/verify-brinebell.cjs` exercises interaction, the desktop audio mixer, the XP pickup, Studio painting and the creator in a muted Electron window with a temporary profile. It saves screenshots and a machine-readable report under `test-output/brinebell`. Set `WILDBOUND_VERIFY_APP` to a packaged `resources/app` directory to check the shipped files. The full-town reference audit is tracked separately in `docs/art/brinebell-126-details.md`.

## World art and release review

Brinebell originally enlarged several small brush rasters to fill the measured building and fixture rectangles. The renderer now paints the individual pieces at their placed size. Bed sizes follow the explorer. The applied changes also cover shared house materials, furniture caches, forest scenery, enlarged creature frames and inventory backdrops. The pixel density audit inventories raster files, indexed parts and draw sites. Its measurements help locate baked enlargement. Aesthetic review still requires captures at play scale.

The navigation checks uncovered a landing that copied the dock name and ID onto the player. Only the landing coordinates are copied now. All three ferry trips and return trips, the five repairs, the deed, and boarding at each pier are in the Electron survey.

The release checkout starts at b5e75fa2. All 2,974 Node tests passed. After final art and docking corrections, 35 focused tests and 397 muted Brinebell checks passed. The automated review uses a temporary profile, simulated inputs and a muted audio mixer. Build identity comes from the numbered desktop and web manifests, which record the exact source revision and whether it was dirty. The numbered Windows shortcut uses the normal profile through Play Wildbound.cmd.
