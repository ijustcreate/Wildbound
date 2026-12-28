# Ordinary sister chamber: environmental revision
Base: Desktop Alpha 298, 56ade74537c58f9e9b7351da30f3685c2195cafd.

Native baseline exposed a full-scene Twilight purple grade, violet torches and player, generic detached shard silhouettes, and a small triangular sand pile in front of a usable-looking gate. The original mirrored compass and room geometry are good references and intentionally retained.

The sister chamber now uses a separate cached warm stone material derived from the existing carved native room, original ordinary gold/yellow braziers and localized pools, ordinary player and map visuals, and an amber fractured prism (jagged central stump and fallen crown, grounded smaller fragments, broken compass and constrained local remnant glint). A wide asymmetrical sandstone/sand drift actually meets and covers the north door opening, with sparse rippled bands and partial buried debris. Southern carved return door remains clear. The prism is depth sorted with players; no new collider or quest state.

The visual exception exists only inside this room; Twilight player/save state, usual maze darkness and tint, Dreamember lantern visibility and ordinary rim, route geometry, blocked exit and return path remain unchanged. Keep normal realm materials independent of gameplay realm, as entering and returning are not a separate realm transition.

Native test: tests/verify-void-sister-art-native.cjs, hidden Electron with temporary profile. Before/after evidence in test-output/void-sister-art-before and test-output/void-sister-art-after. Existing void-maze and void-prism-audio regression suite 5/5.
