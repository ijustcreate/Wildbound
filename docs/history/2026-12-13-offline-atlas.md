# Offline Wildbound atlas

Started on Wildbound_worlds at 39f32ce2 with extensive pre-existing local changes. HEAD moved to 2d01cb2e during capture. The atlas is a separate static document, not a desktop game package or a numbered browser game release. No live saves, desktop game shortcuts or gameplay source were changed for the atlas.

The game minimap was too small for wall printing. The exporter now uses a muted, isolated Electron session with the native walking camera and 256 units of overscan per tile. The two outdoor exports cover the terrain plus its outer waterfall. Maple Court suppresses a stray outdoor waterfall mist pass over its street only during capture. The tile viewer supports separate map tabs, world-coordinate overlays, a terrain pass, zoom and local annotation backups. Print files are clean RGB PNGs at 150 ppi.

Open dist/Atlas/index.html directly. Keep its JS, raw tiles and PNGs together. For a fresh render use a new empty output directory at dist/Atlas. The capture and join scripts resume from existing files. Archive an older atlas before rebuilding to avoid mixing revisions. Export browser marks before moving the page.

1. Run node scripts/build-atlas.cjs to copy the viewer and collect map metadata.
2. Run node_modules/.bin/electron.cmd scripts/export-atlas.cjs wild followed by node_modules/.bin/electron.cmd --disable-gpu scripts/export-atlas.cjs void extra for the other maps.
3. Run node_modules/.bin/electron.cmd --disable-gpu scripts/atlas-terrain.cjs and node scripts/join-atlas.cjs.
4. Run node scripts/check-atlas-prints.cjs and node_modules/.bin/electron.cmd --disable-gpu scripts/verify-atlas.cjs.

These are static scene captures made with a fixed seed. They omit transient encounters and player-specific home or save changes. The Void terrain comparison uses the corresponding daytime ground. Small interior sheets have their own native dimensions. The ambient effects can vary at capture boundaries. A physical wall print has not been inspected.
Muted Electron passed all 51 tab previews, native tile decoding, terrain and route controls, panning, mark creation, isolation, reload and deletion. Checked PNG dimensions, chunk CRCs, resolution metadata and tile presence. Inspected both world overviews and the narrow viewport. No physical print or hardware touch test.
