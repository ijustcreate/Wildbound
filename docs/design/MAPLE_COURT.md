## Maple Court

The eight lots follow the room relationships in these Architectural Designs plans. Each layout is an original adaptation for Wildbound’s player scale, furniture, camera and movement. Dimensions, circulation, closets and partitions are simplified. No plan images ship with the game.

| Lot | Faces | Plan | Layout reference |
| --- | --- | --- | --- |
| 1 | South | [67865MG](https://www.architecturaldesigns.com/house-plans/vaulted-1-bed-cottage-plan-with-full-width-front-porch-67865mg) | Full-width porch, kitchen and living room at the front, rear bedroom suite |
| 2 | South | [51245MM](https://www.architecturaldesigns.com/house-plans/1-bed-cottage-house-plan-with-vaulted-ceilings-51245mm) | Eat-in kitchen behind the lounge, bedroom on the right, garage on the left |
| 3 | West | [22139SL](https://www.architecturaldesigns.com/house-plans/adorable-tiny-home-plan-with-vaulted-ceiling-22139sl) | Front kitchen window and bath through the bedroom |
| 4 | West | [420176WNT](https://www.architecturaldesigns.com/house-plans/1-bed-adu-cottage-house-plan-with-vaulted-living-615-sq-ft-420176wnt) | Rear hall and pantry bar |
| 5 | North | [420002WNT](https://www.architecturaldesigns.com/house-plans/1-bed-craftsman-inspired-home-plan-with-open-living-space-420002wnt) | Front kitchen, sitting room at rear, bedroom by foyer |
| 6 | North | [52519WM](https://www.architecturaldesigns.com/house-plans/efficient-448-square-foot-one-bedroom-traditional-cottage-house-plan-52519wm) | Offset foyer and front bedroom opening to a great room with island |
| 7 | East | [26616GG](https://www.architecturaldesigns.com/house-plans/efficient-mountain-charm-26616gg) | Dining alcove beside the living room and bedroom near rear bath |
| 8 | East | [420028WNT](https://www.architecturaldesigns.com/house-plans/1-bed-compact-cottage-plan-with-front-porch-540-sq-ft-420028wnt) | L-shaped kitchen, compact bath and separate bedroom |

The Vale family lives in the northwest house. Kit and Bea take Nell and Pip to the swings. The Parks compete on the walking circuit. Rafi tends the swings, Sylvie keeps an eye on the bridge and Moe writes poems near the bench. Otis watches birds. Ada Reed's children Sol and Tess sell lemonade by the west swings. Inez runs Early Bird Bakery south of her red cottage.

The kiosks serve from second 45 through 206 of each 480-second cycle. A lemonade restores up to 20 HP once per day per player. A honey roll costs one coin and restores up to 45 HP. Full-health visitors keep their coin or free cup. Talk to residents beside the counters or at home after hours.

The Vales head for the west playground seats at seconds 36 and 116, leaving them at 84 and 166. The kids take separate swings. Their parents face each other on the nearby bench and chat while both are seated. Any seat already in use stays with its player. The family can join in when a seat opens up.

The clock sets departure times. Each outdoor step checks the current world collision geometry. A blocked walker searches a local grid for a detour, checks the remaining path while walking and retries if no route is available. Clock skips and freshly loaded games resume from the scheduled location.

For a silent source review run `node scripts/verify-wilds-board.cjs --final --court`. Inspect the overhead, eight entrances and interiors, southwest shop, swings, creek and road exits in `test-output/final-expedition/source`. The isolated test profile is separate from play saves.

### Inside the houses

Schedules use the expedition clock. Dawn runs into breakfast across the end of the 480-second cycle. The kitchen, dining seats, living room, and beds are tied to the current expedition's furniture. Broken fixtures and player-occupied seats or beds are skipped. Taking a seat as a player takes priority. Cooking effects keep the player's appliance switch and kettle progress intact.

| Household | Breakfast | Evening | Lights out, cycle seconds |
| --- | --- | --- | --- |
| Vale | Bea cooks banana pancakes | Kit plays the piano while Bea cleans up and the kids read, then pirate cartoons | 296 for the children, 319 for the parents |
| Park | Wes cooks pepper omelets | June does dishes before the relay finals | 309 |
| Bell | Cheese on toast | Reading and live jazz | 350 |
| Knox | Berry waffles | Reading and a wedding comedy | 334 |
| Reed | Early lemon crepes before the stand opens | Ada washes up while the kids read, then a gardening show | 287 for the children, 310 for Ada |
| Lin | Late rice porridge | Reading and late news | 372 |
| Moss | Honey rolls before the bakery shift | Cleanup and an early bake-off | 285 |
| Finch | Oatcakes | Birdwatching on TV | 298 |

The silent court verifier produces unobstructed room views named court-home-cook, court-home-breakfast, court-home-reed-breakfast, court-home-tv and court-home-bedtime, as well as regular game-camera views.
