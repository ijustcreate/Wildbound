# Hogwarts Divination Tower

The Floor 3 Watch Tower has a new ladder to the Divination classroom. The ladder leads through an overhead hatch, and the classroom’s round floor hatch returns to the same landing. The rim is reachable from the center aisle. Landings support four players and the classroom is saved in the expedition checkpoint.

The classroom uses an octagonal floor, layers of velvet and rugs, six tea tables with upholstered seating, a high-backed chair by the hearth, and shelves for cups, cards, and feathers. Its candles, crystal flecks, fire, incense, and tea steam animate in the native pixel renderer. The kettle and fire use short-range positional sound in the classroom, with the usual castle score continuing across the ladder. The room draws on the supplied candlelit reference and the official descriptions of the [trapdoor](https://www.harrypotter.com/quiz/true-or-false-divination-edition), [classroom furnishings](https://www.harrypotter.com/features/debate-club-trelawney-or-firenze-who-was-the-better-divination-teacher), and [teacher and lessons](https://www.harrypotter.com/fact-file/characters-and-pets/sybill-trelawney).

Professor Sybill Trelawney wears newly drawn spectacles and a fringed shawl on the eight-direction Wildbound rig. She walks a six-stop circuit and addresses the room, Lavender Brown, Parvati Patil, Padma Patil, and nearby explorers. Named students respond to her predictions. Tea-leaf, crystal-ball, and card readings use the standard resident conversation, with multiple original outcomes per topic. Her classroom routine and the student activities have late-day positions.

Interact beside any of the 13 chairs or pouffes to sit. Interact again, jump, or move to get up. In co-op, each place holds one explorer. Checkpoints keep the walkable standing point beside the seat. All seven crystal balls open the same controller-, keyboard-, and mouse-accessible reading panel. Each reading picks from 50 original fortunes and avoids repeating an explorer’s last result. The selected orb glows during the reading, and **Read another fortune** draws again.

The first muted walkthrough compared the new ladder with the same Watch Tower angle in 1.2.199, checked 44 interactions and visual behaviors, and observed 20 distinct spoken lines in class. The updated walkthrough adds every seat and ball, the native sitting pose and controls, and visible crystal activation and fortune selection. Focused tests cover four-player landings and checkpoint restore, sound attenuation, Trelawney’s rounds and late-day shift, seat ownership, and all 50 results. The updated captures and receipt are under `test-output/hogwarts-divination-furnishings/`.

## Co-op Floo invitations

After the sender selects a hearth, each other living explorer gets their own Yes or No invitation with the sender and destination. The sender stays by the hearth while replies are pending, for up to 15 seconds. Closing, declining, or timing out leaves the explorer where they are. An existing open menu keeps its focus and the invitation can appear when it closes. Boarding restrictions and the Three Broomsticks wand requirement still apply. Only the sender spends one pinch once a clear landing is found.

When players separate, the game scopes movement, collision, NPCs, drops, and split-screen rendering to the explorers’ current maps. The train and expedition clock advance once per frame. A checkpoint keeps each explorer’s map and the active and inactive room actors. When everyone rejoins the same room, the camera returns to normal grouping. The native walkthrough checks independent controller choices, real map movement and rendering, checkpoint restore, and rejoining. Captures and receipts are under `test-output/floo-invitations/`.

## Desktop build 1.2.202

`Wildbound Worlds (1.2.202).lnk` points to `Play Wildbound.cmd -BuildDirectory "dist\1.2.202\Wildbound-win32-x64"` and uses the normal save profile. The manifest and executable match 1.2.202. The package was built from modified source at `a5537f3d36015b49f44f3073354d6e1d1329f98f`, and 2,215 runtime and asset files matched the checkout byte for byte.

The standalone executable opened the lobby in muted test mode. In the exact package, the two muted Electron walkthroughs passed 149 Divination checks and 41 Floo checks with simulated controller inputs. All 108 focused Node checks passed. An earlier broad suite passed 2,709 checks and found two outdated assertions for inventory Pets navigation and station lantern dimensions. Those assertions were updated and their suites passed in the focused run. The broad suite ran before the final seating and Floo changes.

## Companions follow Floo travelers

Pets used to catch up after a Floo trip through ordinary follow behavior. Active companions now use their owner's confirmed trip. They walk or fly from the destination fireplace after their owner, one at a time, while the fire stays green. Pets of players who decline or time out stay with their owners. The same rule applies when both hearths are on the surface.

The exit paths steer around the Greyhaven kitchen barrels and the Astronomy Tower telescope. Companion foot positions are reserved on clear ground near their own traveler. A checkpoint records that footing during the visual sequence. Nocturne and Greyhaven draw the full active companion roster in scene depth order, so pets remain visible there after the trip.

The geometry sweep used all seven hearths with one, two, and four explorers and up to 16 companions. The muted Electron walkthrough covers staggered arrivals, waiting companions staying out of view, pets staying with a player who declines, that player's later independent trip, and a transfer to the Homestead. Its captures and receipts are under `test-output/floo-invitations/`.

The normal-profile shortcut `Wildbound Worlds (1.2.207).lnk` targets `Play Wildbound.cmd -BuildDirectory "dist\1.2.207\Wildbound-win32-x64"`. The build came from modified source at `a5537f3d36015b49f44f3073354d6e1d1329f98f`. The executable and manifest both identify 1.2.207, and 2,221 runtime and asset files matched the checkout. The muted standalone executable opened the lobby. All 53 focused tests and 110 exact-package Electron checks passed. Controller inputs were simulated.
