# Wildbound art direction progress

## Benchmark review

Open the [area atlas](docs/art/direction/index.html) for three matched comparisons, 149 new walking-scale captures and the original 150 overview images in 17 sections. Some show interiors, floors, trains or individual destinations inside one continuous world. The full-world overview has its own map scale. The [location inventory](docs/art/direction/locations.json) records the camera positions and room identities used to revisit the collection. These staged views provide references for later regional edits. They do not establish that a traveller can walk between every pair of locations.

| Destination | Observed and implemented | Existing systems retained |
| --- | --- | --- |
| Forest expedition, seed 42 | Small highlights repeated at the same offset throughout the ground texture. Vary their positions, grow grass into the trail shoulders and add snapped forks beside selected mature trees. All three are drawn into the existing ground cache. | Seeded route distances and clearings, curved shallow masks, eroded bank faces, roots, tree variants, canopy fade and world-anchored dapple. |
| Castle Greyhaven, Great Hall | One warm floor pool sat between the two feast candles. Give each flame a pool at its actual position, a reflection and a wax mark. A darn interrupts the gold edge at the serving end of the cloth. | First-floor plan, furniture stacks, chair interactions, crest, banners, hearth and sconces. |
| Halloween Town, Redwood return arch | The sign covered a traveller on the northern approach. Reveal the figure through the overlapping part of the arch. Lanterns, pumpkin silhouette and purple gate remain readable around the traveller. | Original exit and sort depth, painted streets, scaled town layout, twisted trees, crooked fixtures, moving visitors and local fog. |

The art lives in `src/forest-art.mjs`, `src/wild-castle-interior-art.mjs`, `src/halloween-scene-art.mjs` and `src/holiday-town-art.mjs`. Shared renderer fixes give an override camera a finite follow speed, align the final world projection to device pixels, and keep the seal capture on nearest-neighbour sampling. Physics and camera tracking retain fractional world coordinates.

## Camera and scale

Walking, the opening board, lobby exploration, Wild Lands rooms, expeditions and single-owner split panes use a common walking scale. The Forest and Fossil Hollow previously had independent automatic zooms. Adjust the camera for an occupied train seat, a driver, Quidditch or people separating in a shared view. The figure below Nothing and the native desktop figure now use the ordinary rig size. The native desktop stamp also receives Shrinking Candy state.

The policy lives in `src/render-settings.mjs`. Its consumers are the expedition and railway cameras, multiplayer fit and split motion, the lobby, room windows, storage and underground views. Four cabins had independently scaled occupants. The ordinary car, Mystery Machine, museum hovercar and void skiff now share the on-foot rig scale, seated poses and existing item-size effects. The new policy tests cover narrow windows, regrouping, seat roles, Quidditch and candy. No save migration is required.

## Reproduce the benchmark

Run the repository's Electron executable with `scripts/capture-art-direction.cjs after` from the checkout. The script uses an isolated profile, muted audio and the normal game renderer. It sets the sky clock to 344, advances 30 warmup frames and measures 45 draws. Each snapshot is 962 × 642 at camera zoom 1. Coordinates and raw timings are in [before](docs/art/direction/before/measurements.json) and [after](docs/art/direction/after/measurements.json). The before images belong to the pre-edit working tree. Running the script against new source cannot reconstruct that tree.

The scale probe releases the camera override and reads the actual renderer zoom. The driver state is staged. The train probe uses the native seat interaction and stands up again, and the pitch probe enters through the game's Quidditch transition. The Forest probe moves two simulated players together, apart, into split panes and back together. No physical controller was used.

Run `scripts/capture-area-scale.cjs` in Electron to repeat the wider survey. One location can be repeated with `--location=52`, for example. The source itinerary originally centered the Caverns camera on a dark passage. The walking-scale stop uses the entrance at (8000, 5450). Every captured image decoded at 960 × 640 and had a distinct pixel hash. The zoom is deliberately fixed for comparison even on the pitch and aboard trains.

## Gameplay checks

| Electron walkthrough | Result |
| --- | --- |
| Greyhaven cast | 43 checks passed, including six public approaches, keyboard interactions, dialogue portraits, Xbox labels and PlayStation labels. |
| Halloween Town | 180 checks passed. Walked the five districts, exercised Batwood combat, opened dialogue and returned through the original Redwood threshold. Conversations with moving visitors used staged approaches. |
| Quidditch | 115 checks passed with no reported renderer errors. |
| Mystery Machine | Five cabin and passenger checks passed with no reported renderer errors. |

The Halloween verifier now transforms its layout waypoints into the enlarged town's world coordinates, samples visitors at their current positions and checks the door threshold as the return landing.

The Forest camera measured 1.000 walking, 0.850 driving and 1.000 after dismount. Two explorers in one view measured 1.000 together and 0.839 as they moved apart. Each established split pane returned to 1.000, as did the shared view after regrouping. The native Quidditch transition measured 0.780. An occupied train seat measured 0.850 and the aisle measured 1.000.

In the seeded Forest, the shared water painter displaced the rig by 0.00 world units on grass, 5.42 in shallows and 15.05 in deep water. The checks drew a player, a humanoid villager pose and a skeleton through the renderer. The [atlas](docs/art/direction/index.html) includes each benchmark at sky-clock 465 (dawn), 160 (day), 270 (dusk) and 344 (night). Greyhaven retains local fixture lighting and Halloween Town retains its festival palette across those clock states.

## Approval and outstanding work

Review the three benchmark pairs before extending the treatments. The walking-scale survey supplies a reference for each regional pass.

| Region and survey stop | What to carry into the next pass |
| --- | --- |
| [Desert](docs/art/direction/walking/002.png) | Keep dune crests broad. Place the finest windblown sand on the lee side of rock and around palm roots. Compare the oasis bank with the existing walkable mud mask. |
| [Graveyard](docs/art/direction/walking/007.png) | Read the mausoleum and gate against the dark field first. Judge leaning headstones, fence breaks and moonlit edges from the walkable aisle. |
| [Forgotten Burial Ground](docs/art/direction/walking/026.png) | Follow the approach to the crypt. Concentrate disturbed earth, roots and decaying masonry around the burial sites while leaving the entrance legible. |
| [Fossil Hollow](docs/art/direction/walking/042.png) | Read the ribs as one landmark. The ritual at the nose and the fight inside the ribcage depend on actual player positions. Test those before changing overlap or adding fragments and excavation props. |
| [Hogwarts grounds](docs/art/direction/walking/050.png) | Follow a path from the coast to the castle. Compare roof planes, tower side faces, foundation shadows and shore foam from that approach. |
| [Hogwarts Floor 1](docs/art/direction/walking/064.png) | Verify both ends of stairs against their linked floors. Compare wall cutaways, exterior ground and furniture silhouettes with a character at the threshold. |
| [Diagon Alley](docs/art/direction/walking/080.png) | Identify the shops from the street before opening their dialogue. Use signs, roof profiles and window lighting as identifiers. Preserve the doors and portkeys. |
| [Quidditch Pitch](docs/art/direction/walking/085.png) | Test ground wear, house banners and wooden stands at the actual pitch zoom as well as the survey zoom. The ball, hoops and functional lines need to stay readable in flight. |
| [Mausoleum Crypt](docs/art/direction/walking/146.png) | Check the route from the first chamber to the final focal point. Let a few fixtures reveal the wall faces, damp joints and sarcophagi. Recheck collision with the room explored and unexplored. |

World-wide dawn-to-night comparisons, region-specific swimming animations, window and doorway scale across all regions, and a physical-controller multiplayer playthrough are pending. The benchmark pass leaves terrain topology intact. No frame-time budget has been agreed.

## Desktop verification

The [build handoff](docs/history/2026-11-30-art-direction-and-camera-scale.md) records the packaged build, test results and repeat measurements. In the first matched capture, Forest median draw time fell by 1.5 ms while its 95th percentile rose by 4.3 ms. Repeated runs also found a slower Great Hall tail with the new art. Performance acceptance remains open.
