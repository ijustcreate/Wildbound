# Campsite layering, log seats and fire feedback

The user reported tents covering players standing at their entrances, requested players sitting on the two logs, and asked for a visible fire-poking animation and flare.

Campsites now submit three tents, two logs and the fire as separate depth-sorted subjects in the forest and Wild Lands renderers, including Fossil Hollow. Tent depth follows its doorway instead of the campsite's central anchor. Artwork and collision footprints are unchanged.

Both logs offer one seat facing the fire, using the existing `train_sit` animation with the pelvis aligned to the log. Occupied seats cannot be claimed by another player. Interact, jump, movement, attack or dodge releases the seat; death, room changes and reality changes invalidate it. Seating is transient and keeps the player's original collision/save position. Log interaction takes priority over nearby loot pickup.

Lighting or poking a fire faces the player toward it and starts the existing 0.35-second interact clip. A transient 1.4-second flare increases flame size with rapid flicker and releases seven rising pixel embers. The existing 120-second burn timer and equipped-tool requirement for poking remain.

Verification: `tests/campsite-feedback.test.mjs` covers independent tent depths, interaction pose/facing, fire reset and flare expiry, both seats, occupancy, standing and invalidation. The six existing `coast-camp-gameplay` checks also pass. `scripts/verify-campsite-feedback.cjs` runs the current source in muted, isolated Electron and checks all three tent approaches, both seats, standing, the interact clip, flare decay and a 390px portrait render. Captures are in ignored `test-output/campsite-feedback/`; both seats, a tent approach, the fire pose and portrait were visually inspected. This is scripted Electron verification, not physical iPhone or controller playtesting.

Source base: `bbfb9f783e6b0df790e82644dd0acf1288bdbfc5`, branch `Wildbound_worlds`, with extensive pre-existing modifications preserved. No commit, push, numbered desktop/web build or deployment was performed. Existing launcher/shortcut targets and normal/preview saves were not changed. The source changes are not yet in a packaged or published release.
