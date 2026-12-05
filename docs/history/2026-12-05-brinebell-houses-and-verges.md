# Brinebell houses, gardens and shipyard

Brinebell had open stretches of lawn, repeated workshop furnishings, and garden objects with collision spanning the gaps between them. At Sedge & Salve the local collision system and the shared house system disagreed about the Floo arch and the rug. The north edge of Pip’s pasture crossed his cottage door.

The fifteen houses now each own three trade objects and a distinct woven rug in their editable furniture records. Shared home furniture, curtains, lamps and hanging signs complete the rooms. All fifteen residents have optional dialogue about their belongings. Fenna’s scarf, Pip’s sampler and Ada’s model respond to the existing apple, lost sheep and schooner quests. The pilots’ petition and net families’ counterargument are local stories. They do not introduce a new reputation currency.

Tide lavender uses the wheat stalk layout with a perennial leaf and bud painter. Amber bellflowers and shell poppies join it in the garden and along the lanes. The verge pass uses native forest trees, grass, shrubs and moss stones. Plant clusters avoid roads, floors and exterior furniture. The workyard is paved, the cargo cart sits on the green above Bell Square and six brass lamps mark the lanes. The damaged schooner has a broken gunwale, detached bow, torn sail, loose planks and a repair cradle. It remains linked to the existing five repair stages.

The Floo arch uses the same rear and jambs as the other open fireplaces. Its raised drawing sorts behind a player in the opening. Plots, pots and cargo have individual footprints. The generic house collision check respects walkable Brinebell scenery. Both the drawn fence and collision have a gate at the croft. Live Edit uses the painted height for props, measured planting extents and ground selection order for rugs. Existing IDs are retained on the first of any split fixtures.

## Verification

The town test enters by Floo, walks to the road, returns to the open hearth and checks both solid jamb and back. It walks across the door of every house, checks their furnishings for duplicate designs and solid overlaps, checks planting clearance, and restores a moved spinning wheel using the existing editor format. The Electron capture check renders sixty different original designs, compares the three quest keepsakes before and after completion and captures all fifteen cutaways. Run `node scripts/brinebell-photo-album.cjs test-output/brinebell/packaged` after the packaged capture run for a local visual index.

The desktop test checkout has the December 4 co-op resurrection work. Its old core test still expected a short interact hold and 55 HP. The core test now checks that the old hold falls short and that three seconds on the dedicated input restores the player’s maximum HP. No resurrection gameplay was changed here.

An isolated desktop Edit test now has a Brinebell route in `scripts/verify-live-edit.cjs --brinebell`. A real mouse dragged Iri’s broom by the painted handle, undid and reapplied the drag, saved the coordinate relative to her house, selected a flowering clump and reopened the saved edit. All five checks passed with audio muted. The general editor verification was also updated to check every current furniture type in four directions, including the twentieth type, the wrapped gift. Its separate all-world tour timed out during an additional run. The focused town test covers the changed controls.

## Desktop build

Build **1.2.314** was packaged on December 5, 2026 from the modified `Wildbound_worlds` checkout at `bbfb9f783e6b0df790e82644dd0acf1288bdbfc5`. All 2,994 repository tests passed, and packaging checked syntax in 1,605 runtime files. The numbered executable booted with an isolated muted test profile and no renderer errors. The packaged Electron town survey passed 461 checks, wrote all fifteen room screenshots, and completed with no renderer errors. The separate Brinebell Edit route also passed all five checks against the packaged files. The seven main new/changed town and editor modules matched their packaged file hashes.

The Desktop shortcut `Wildbound Worlds (1.2.314).lnk` opens the checkout’s `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.314\Wildbound-win32-x64"`. This is the normal save profile. The launcher identity check passed. The local photo tour is `test-output/brinebell/packaged/brinebell.html`. This pass did not publish a web build or push to GitHub.
