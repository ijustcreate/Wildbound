# Reedwatch in the Wilds bayou

Reedwatch Camp now leads into a native swamp settlement with timber platforms, a drowned wheel mill, a ward-lantern trail, and a flooded shrine. The Bayou rail stop and the existing camp destination lead to it. The old goblin hut and camp supply cache keep their interactions.

Talia starts **The Lanterns Went Under**. The Archer frees the second lantern, Merrin reveals the spirit trail, and Old Daka provides the last flame. The third ward wakes the Night Trooper. Defeating it returns the ward stone, and Mother Talzin lowers the return bridge. Each explorer can claim an equippable green ward lantern once. Ventress offers an optional sparring bout before the final ward is lit.

The renderer uses native painting, world-aligned collision, and separate ground and depth passes. The cast atlas imports 55 painted poses from the approved chroma-key sheets, anchored at the feet. The three opposing directions use mirrored artwork. Residents use a native dialogue panel and their own portraits. The figures use directional sprites rather than separate editable limb layers.

Shared stages and the bridge live in the Wilds checkpoint. Reward claims live with each explorer. The new spawn exclusion follows the built platforms and banks. Ambient points covered by the site are rerouted to dry candidates outside the town using their existing spawn IDs.

`node scripts/import-reedwatch-cast.mjs` rebuilds the cast atlas. `node scripts/verify-reedwatch.cjs` launches a muted, isolated desktop renderer and writes captures to `test-output/reedwatch/source`. The scripted checks cover normal interaction dispatch, walking the route, NPC portrait painting, the shared Trooper encounter, split-screen rendering, the lowered bridge, independent claims, and JSON reload. They use simulated controls.

All 37 focused tests passed. The 36 muted Electron checks passed in source and in the packaged app, with zero reported renderer errors. The full repository suite was stopped before completion. The executable passed its isolated boot smoke test.

Desktop build **1.2.311** was packaged from modified source based on `bbfb9f783e6b0df790e82644dd0acf1288bdbfc5`. The normal-profile **Wildbound Worlds (1.2.311)** shortcut targets `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.311\Wildbound-win32-x64"`. Both the shortcut target and the launcher build check resolved to `dist/1.2.311/Wildbound-win32-x64/Wildbound.exe`.
