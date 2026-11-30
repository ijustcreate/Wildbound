# Gameplay diagnostics and Wild Lands art

## First Windows package

Wildbound 1.2.219 was built from modified source at `a5537f3d36015b49f44f3073354d6e1d1329f98f`. The desktop shortcut passes `-BuildDirectory "dist\1.2.219\Wildbound-win32-x64"` to `Play Wildbound.cmd` and starts the normal save profile. The executable passed the muted boot probe and 2,331 runtime files matched the packaged copy. The previous milestone note covers fresh and previously stuck save checks for the Easter and Thanksgiving rewards, interrupted Pocket Console joins, and split-room observatory use.

- Gameplay HUD and menus use the compact layouts. The minimap uses a baked, correctly projected startup terrain layer while the detailed worker layer loads.
- Ambient backyard encounters are suppressed. Encounters actually rolled on the Wildbound Gameboard remain active and can be reloaded.
- Ordinary wand hits use one spell-colored pixel burst. Actual damage selects the larger extra pops and rune tiers. The hostile imp's ground warning now settles into a thrown ember, landing impact and fading scorch.
- Wheat draws through the same near-field GPU passes while shooting. The player contact shadow falls on cultivated soil beneath the stalks. Dropped gear uses short, restrained rarity-colored marks. Bushes and mushrooms respond to feet, and daisies sway with the wind.
- Dev Console controls the draggable performance panel and enables Ctrl+Shift+A plus left-click to move the party to safe minimap ground. Hidden, off-map or unauthorized clicks do not move players.
- Frostmere uses a single connected ice and snow material. Cloud shadow cells no longer overdraw. Water masks are available during chunk handoffs, and dry shore underpainting removes mismatched cyan strips. Waterfront plants ripple and pets use the existing reflective surfaces.
- The Bayou footbridge has native pixel dressings and is walkable above and swimmable below. Forest, snow and desert relics use locally matched tops. The snapping vine's motion uses its existing stem and jaw joints.

## Reproduction and evidence

The ignored `test-output/wild-overhead-audit/Audit.md` links the full map and fixed-camera overhead comparisons. Native verification commands use `node scripts/run-electron-check.cjs` with an isolated profile, muted audio, and `WILDBOUND_VERIFY_APP` pointed at the exact unpacked app. The diagnostics copy check recorded the button's complete clipboard payload with a test stub because replacing the user's existing clipboard format was unnecessary. Controller input checks used simulated devices. The broad 2,812-test pass preceded the latest art changes; the later 73 combat and 36 terrain tests are focused runs.

## Campus and creature checkpoint

Wildbound 1.2.220 passed the muted Windows boot check and 2,335 files matched the packaged source. `Wildbound Worlds (1.2.220).lnk` passes `-BuildDirectory "dist\1.2.220\Wildbound-win32-x64"` to `Play Wildbound.cmd` with the normal profile. It was built from modified source at the commit above.

- The windmill sits in an open clearing with its full exterior footprint. The northern castle island has a walkable campus, main entrance and six greenhouse interiors. The Restricted Greenhouse is the only one with hostile plants.
- The Redwood bear uses original Wildbound artwork and an editable native rig. The boar's locomotion and death keep the animal's proportions.
- Eighty-eight native recovery and traversal checks passed for Thanksgiving and the Turkey Costume, Easter, the Pocket Console, the split Observatory and windmill. Campus and greenhouse checks covered the front door round trip and each greenhouse entrance and exit. The exact bear review exercised eight directions and five rig clips.

## Redwood, Homestead and shoreline checkpoint

Wildbound 1.2.222 booted a muted test lobby with zero renderer errors, and 2,343 runtime files byte-matched the modified checkout at the commit above. `Wildbound Worlds (1.2.222).lnk` passes `-BuildDirectory "dist\1.2.222\Wildbound-win32-x64"` to `Play Wildbound.cmd` and retains the normal profile.

- The path from East Forest station reaches the first hollow around the existing platform. Amber guides mark the main canopy route. Teal lights mark spurs, and the forest floor has fallen leaves. Trunks and canopies fade in the affected player's view. Lower layers soften progressively as the player climbs.
- The packaged Redwood walkthrough passed 45 checks from the ground trail through the four ascents, Elder's six-shard quest, bear patrol, Lady of the Lake, and charged Starfall impact.
- The six holiday hollow thresholds face a spiral clearing. Four active trips return to the same tree. Two sealed hollows retain their prompts. The 34 checks ran against the packaged app.
- The west side of the Homestead pool has a springboard over swimmable water. A normal jump at its striped tip flexes the board, plays the boing cue and increases the leap and splash. The packaged app passed 22 checks, including saving on the board, steering into water, diving underneath and returning from the bank. Automated audio stayed muted.
- Outdoor chairs beside a backyard table face it. Matched native views cover the Frostmere maze thaw, Bayou region seam, Tideglass rocks and plants, three tidal river mouths, and the rail bridge's reflected underside. The surface changes preserve the world masks used for movement.

## Castle coast and Nothing Island

Wildbound 1.2.224 booted a muted test lobby with zero renderer errors. The executable and manifest report 1.2.224 and 2,347 runtime files matched the modified source checkout at the commit above. The versioned desktop shortcut uses the normal profile and passes `-BuildDirectory "dist\1.2.224\Wildbound-win32-x64"` to `Play Wildbound.cmd`.

- The castle island now steps from grass through a pale beach and swimmable shallows. The west court, greenhouses, north shore and existing rail landing have matched desktop captures. The baked startup minimap uses the new island outline.
- Open water and the Twilight Void surround all four sides of the world. The maps use the extended envelope, and the existing land and rail coordinates still match the older checkpoints. Native tests cross all four lips and exercise the water, Moonwalker, and wing returns.
- The Windows Nothing cutout supports taller openings and scales the native region at 125% DPI. The game retains its normal frame and uses Windows wallpaper for the blurred view. Foreground desktop windows stay independent of the game.
- Desktop excursions use the regular Jump and Attack inputs. Windows accessibility supplies icon rectangles. Icons can stop walking, strikes and shots. Projectiles also stop at the outer edge of a connected display or at a gap. Both a held jump and a broom dismount can land on the Empress’s islet.
- The three lobby jump chairs sit along the right wall, and the ready bell sits at the bottom left. The first chair establishes the streak. Each landing on a different chair adds one, including a return to the preceding chair. A same-chair jump leaves the streak alone. Touching the floor resets the current streak and retains the player's best for the lobby session.
- The exact lobby replay passed 26 checks. The coast perimeter replay passed 16, and the startup minimap passed nine. The source desktop gameplay replay used synthetic icon positions and passed 24 checks. A separate native provider replay found visible Windows icon bounds and verified that the authorized game renderer receives rectangles only. The synthetic blur compositor proof verified the mixed colors and focus behavior. The physical center-islet color sample was inconclusive, while the shape checks and blank helper alpha confirmed its mask.

## Castle camera, editing and skeletons

Wildbound 1.2.226 uses the normal profile through `Play Wildbound.cmd -BuildDirectory "dist\1.2.226\Wildbound-win32-x64"`. Its normal boot smoke check passed. The native camera replay measured the front door and adjoining grounds at the same 1.35 zoom. The castle's grounds have selectable and movable authored fixtures with ordinary undo and save behavior. The B1 Duelling Club adds selectable fixtures, movable spectator benches, and stable registration, prize and event interactions.

The stock coastal deckhands, skeleton casters and necromancers now share the native revised skeleton motion. The necromancer keeps its hood and shows its skull below it. User-authored actor overrides keep their exact art. The 1.2.226 replay covered all eight facings, changes and loops in movement clips, combat motion, and a coastal encounter.

## Castle room and navigation refresh

- The [Hogwarts room ledger](../design/hogwarts-room-ledger.md) records the 102 named spaces across five levels, associated standalone maps, current room uses, and missing facilities. Academic subjects have distinguishable equipment. The passages use visible thresholds and stair edges. Players see a brief room name below the main HUD when they enter.
- Ask a painted character for directions, then choose a floor and a room. Collision-aware dotted routes continue after the linked stairs or moving flights. Each explorer owns their route. Another request takes its place. The dots start fading after ten seconds away and clear on arrival. A source audit reached all 106 portrait-directory destinations from the front entrance.
- The B1 club has five practice ranks, six student opponents, consent-based player duels, three events, and a claimable prize desk. The ring restores the participants' entry health and mana. A checkpoint can safely resume after an interrupted round, including when another explorer is on a different map. The source Electron replay passed 122 checks.
- The B2 Potions Classroom has a working pair of practice and brewing stations, recipe notes, jar shelves and a teaching cauldron. Snape visits it for 85% of his daily schedule. The adjacent Alchemy Lab is accessible. Muted Electron checks covered a lesson interaction, successful brewing, a locked ingredient, missing supplies, a full pack, and reload.
- Door, stair and portal icons mark the castle interiors, local cave and Shadow Realm maps, and those realms' entrances on the world map. The local realm maps show their traversable areas and return exits. The 1.2.227 native map and creature rehearsal passed 92 checks, including the added surface map markers. Seasonal towns have no local map yet.
- The northern rooted pool in the passage to the Shack uses shallow-water footing. The renderer clips boots at the surface and shows ripples and a small reflection. The source Electron replay crossed both ways on foot and used both normal tunnel exits. The deeper waterfall basins and the solid trunk still constrain the route.
- The five-floor castle and travel source suite passed 61 checks. Native Electron fixtures ran muted, offscreen and with isolated profiles. No personal saves or volume settings were used in these runs.

Wildbound 1.2.228 passed the muted Windows boot, launcher identity, and full 2,360-file content check. It uses normal saves via `Play Wildbound.cmd -BuildDirectory "dist\1.2.228\Wildbound-win32-x64"`. The exact package passed the cross-floor portrait route and both tunnel wading directions. The binary was made from the modified checkout at `a5537f3d36015b49f44f3073354d6e1d1329f98f`.

## Scooby’s tunnel cases and travel feedback

- Scooby must stand on the tunnel paw print to make its stone glow and unlock the first arch. The other two open in order as the previous cases are solved. The player can call him to the mark using Interact. Each case has an always-open return to the paw chamber and saves evidence between encounters. A knocked-out explorer recovers beside the return portal and can retry the trap.
- The three maps draw on the first three 1969 episodes of [Scooby-Doo, Where Are You!](https://www.hbomax.com/gd/en/show/14936731-7675-4e69-bb5f-5b47ec880432). Their playable investigations use original spaces, clues, dialogue and traps. Fred, Daphne, Velma and Shaggy appear in each case. Scooby sniffs out one clue per map.
- The cases award two, three, and four Scooby Snacks. The third grants the Mystery Machine Key. Fred holds any reward that cannot fit. The key summons the four-seat, land-going van from the backpack and can park it away while empty. Its native eight-direction model takes its color and shape from the [1969 Hanna-Barbera color-model cel](https://comics.ha.com/itm/animation-art/color-model/scooby-doo-where-are-you-mystery-machine-early-color-model-cel-hanna-barbera-1969-total-2-items-/a/7216-61282.s).
- Using a Scooby Snack calls Scooby to the explorer. The snack is spent at handoff, followed by a chewing motion and gold sparkles. Each stack contributes 10% bite damage for 60 game seconds. Three can be active, and a fourth replaces the earliest. Controlled and automatic bites use the same multiplier.
- Empty-train arrival messages belong to the station and platform viewers. Requested train stops and unrelated quest updates still use the existing notice channel. Portrait paths follow wider points of walkable corridors and centered stair approaches, with curves validated against their collision geometry.

Wildbound **1.2.230** passed the normal desktop launcher check, muted boot and an exact byte comparison of 2,369 runtime files. The versioned shortcut uses `Play Wildbound.cmd -BuildDirectory "dist\1.2.230\Wildbound-win32-x64"` with the normal profile. The binary was packaged from the modified checkout at `a5537f3d36015b49f44f3073354d6e1d1329f98f`.

The packaged Electron replays passed 131 case and chase checks, 15 paw-chamber checks, 24 vehicle checks, and six station-notice checks. The route replay used both basement stairs and sampled 756 points between guide dots. Focused source tests covered snack handoff, the exact boost and expiry, a full-backpack case reward, and checkpoint rescue. Nine save coordinator and store checks passed, including encoded writes and previous-checkpoint recovery. Controller inputs in the vehicle replay were simulated. Automated windows used isolated profiles and stayed muted and offscreen.

## Burn expiry, Mystery Machine, and Midnight Knight display

- A real Imp strike in 1.2.230 left a player burning beyond the original timer. Swimming hid the flame, and it returned at the bank. Wild Lands left the Classic hazards update before it could age ordinary burns. Both exploration modes now use one timer, applied once per active world layer. Contact with water, exposed rain, the four-second wet state, or actual freezing clears the status. A dry burn in a sheltered room continues to expire normally.
- The Mystery Machine reward has a rounded roof with racks, sloped cabin glass, a flowered spare cover, and a native pixel wordmark. The exterior rotates through all eight travel angles. The same key and four seats support an existing save.
- The Midnight Knight display uses an original 34 by 52 pixel recipe redrawn from the generated concept. The sprite depicts overlapping steel plates, a burgundy plume, a resting blade, and a plaque on the plinth. The pedestal retains its 44 by 34 collision footprint beside the trap.

Wildbound **1.2.231** passed the normal launcher check, muted boot, and a byte comparison of 2,371 runtime files. The build was packaged from the modified checkout at `a5537f3d36015b49f44f3073354d6e1d1329f98f`. `Wildbound Worlds (1.2.231).lnk` runs `Play Wildbound.cmd -BuildDirectory "dist\1.2.231\Wildbound-win32-x64"` with the normal save profile.

Exact-package Electron replays passed 32 burn checks, 24 van checks, and three museum checks. The burn checks covered an actual Imp attack, keyboard travel into and out of deep water, exposed forest and Bayou rain, a sheltered cavern, and players split across two regions. Twenty focused source tests passed. Native captures are in `test-output/mystery-machine/1.2.231/`, `test-output/museum-armor/1.2.231/`, and `test-output/burn-shoreline/1.2.231/`. The automated controller inputs were simulated. Test windows used isolated profiles and stayed muted and offscreen.

## Area presentation and desktop traversal

- The Ashwood practice sword used a generic supply pendant icon and displayed zero reach because its tooltip read the raw item field. Its icon and held art now show a blunt wooden blade. The tooltip reports its existing 76 reach, 7 damage, and one trinket socket.
- The Crooked Witch Hat family uses a narrower brim, shorter crown, and lower rear and rear-diagonal fits. All five finishes share the change and retain their authored fit path and sway.
- Ambient and scripted world conversations use one cream speech bubble with dark lettering and a tail directed at the actor. This covers Diagon Alley, train passengers and conductors, castle students and portraits, the arena, pirates, Nocturne, Redwood, and the holiday turkey. The renderer wraps lines and uses viewport bounds and nearby actor positions when supplied.
- All eight Carol Muppets render at 75% of their former scale in the street and portraits. Regular explorers use the shared size and camera zoom during area transfers, including holiday towns, storage, the temple, caves, Quidditch, and the arena. Holiday layouts retain their authored coordinates. Hogwarts tall exterior sections fade per view when they cover a ground-level explorer and return to full opacity after the explorer clears their silhouette.
- The desktop uses its existing miniature hero on the ground. Visible native windows supply climbable levels, and the hero returns to full size on a window. A window beside Wildbound lets the explorer crack the game border with a hit and open it with a second hit. Walk or jump through to return. The Windows border repairs after the player walks away, and the saved purple world rip drops explorers back to the desktop. Desktop ghosts materialize, show outlines when covered, and drop stackable Real-world pixels.
- The Twilight Veil displays a moving pixel-fog band along the actual return contour on all four sides and corners. The flying return distance and the Moonwalker distance use their existing terrain threshold. The inner turquoise ocean lip remains visually distinct.

Wildbound **1.2.235** passed the muted Windows boot check and an exact comparison of 2,378 runtime files. The build was packaged from the modified checkout at `a5537f3d36015b49f44f3073354d6e1d1329f98f`. The normal-profile shortcut `Wildbound Worlds (1.2.235).lnk` uses `Play Wildbound.cmd -BuildDirectory "dist\1.2.235\Wildbound-win32-x64"`.

Exact-package checks covered the sword hover and equip, 2,880 hat motion frames, actor-anchored speech, 28 Muppet checks, 34 area-scale checks, 41 Hogwarts occlusion checks, 14 Twilight Veil checks, and 29 desktop gameplay checks. The desktop gameplay fixture used synthetic windows with the game renderer and overlay. Seven separate native bridge checks verified live Windows window bounds, trusted access, focus changes, and cleanup. Test windows stayed muted and hidden, with isolated profiles.

## Twilight reality and Canopy Chess

- Water past the outer waterfall supports swimming and diving while wearing Moonwalker Shoes. The outer fog returns swimmers to nearby ordinary water. Crossing the waterfall without the shoes plays a fall, disappearance, and recovery in blue water.
- Holding Dive until the breath gauge runs out crosses between realities with a pixel ripple. Removing the shoes in Twilight starts purple smoke and damage. A fatal tick returns the explorer to the same position and room in the regular world at full health. Putting the shoes back on before the fatal tick stops the damage. Re-equipping in the regular world leaves the explorer there.
- Twilight retains the world layout, room navigation, and physical interactions. For local co-op, actor layers, monster spawn records and saved checkpoints follow the explorer's reality. The Twilight palette reaches the player, spectral NPCs and monsters, inventory, dialogue, minimap and clock. Diagon Alley is unstaffed. Other residents only mumble. Shadow Realm entrances and the Nothing cutout and desktop rips are absent. The seasonal tree doors are visible and inactive.
- The visual pass uses deep indigo shadows, moving pixel mist, spectral outlines and purple-blue highlights. In the Redwoods, shelf mushrooms follow their trunks' fade and depth, and the portal clearing spiral pulses violet. A refracted ring expands during each crossing.
- Canopy Chess floats over the current scene with an undimmed backdrop. The panel below the board holds the turn, captures, recent moves, and controls. The larger board uses six distinct higher-resolution pixel silhouettes and a brighter selection marker. The optional threat view marks your pieces on squares your opponent could legally capture on your turn.
- With two local explorers, the chess set offers a challenge to the other player with a Yes or No prompt. Acceptance assigns White to the challenger and Black to the recipient. Each side controls the shared board on its own turn. The board rotates half a turn automatically after each move. The local match runs for the open session and leaves each hero's saved solo match intact.

Wildbound **1.2.237** passed the normal launcher and muted executable boot checks. All 2,386 compared runtime files matched the source. The package was built from the modified checkout at `a5537f3d36015b49f44f3073354d6e1d1329f98f`. `Wildbound Worlds (1.2.237).lnk` targets `Play Wildbound.cmd -BuildDirectory "dist\1.2.237\Wildbound-win32-x64"` with the normal save profile.

All 77 focused Node checks passed. The exact Windows package passed the solo and two-player chess replays, the Twilight swimming and same-room recovery replays, and the realm art and portal access checks. Controller input was simulated. The broader suite was stopped after it encountered a Hogwarts import-order failure also reproduced against the previous 1.2.235 package. Electron test windows were hidden and muted, with isolated profiles.

Twilight maps use distinct terrain colors as part of the map art. The surface shows indigo water and violet terrain, with bright shorelines and rail lines. Indoor maps distinguish cave rock, water, walls and routes using purple and blue. Player arrows retain their controller colors with lavender rims, and door, stair and portal symbols remain individually readable. Ordinary maps use their original palette, including when both realities are visible on one screen.

The final minimap build is **1.2.239**, packaged from the modified checkout at `a5537f3d36015b49f44f3073354d6e1d1329f98f`. `Wildbound Worlds (1.2.239).lnk` targets `Play Wildbound.cmd -BuildDirectory "dist\1.2.239\Wildbound-win32-x64"` with the normal save profile. The muted executable boot and all 54 exact-package Twilight checks passed, including surface, cave, Hogwarts B1 and split-screen map readouts. Twenty focused source checks also passed. The content audit matched 2,388 runtime files. A concurrent change to the desktop drag callback's return value in `preload.cjs` arrived after staging. The packaged callback registered successfully in an isolated Electron window.

## Twilight minimap glow

- The violet rim follows the existing Void coastline or indoor map frame. Sparse pixel motes slide along the perimeter and drift outward. The animation respects system reduced-motion settings. The exterior clip leaves the map interior and markers clear.
- Wildbound **1.2.242** was packaged from the modified checkout at `a5537f3d36015b49f44f3073354d6e1d1329f98f`. `Wildbound Worlds (1.2.242).lnk` runs `Play Wildbound.cmd -BuildDirectory "dist\1.2.242\Wildbound-win32-x64"` with the normal save profile. The launcher, muted executable boot, 13 focused Node checks, and byte comparison of 2,395 runtime files passed.
- The source and exact package each passed 80 muted offscreen Electron checks. The replay sampled four animation times across the surface map, Smugglers’ Hollow and Hogwarts B1. It confirmed visible particle travel and pixel-identical map interiors and player markers with the glow toggled in the fixture. Captures are under `test-output/twilight-visuals/1.2.242-glow/`.

## Lobby jump chair shadows

The three right-wall chairs use their existing footprints and heights for collision, jump support, and the projected cushion art. Ground shadows are drawn beneath furniture. Each chair has contact shadows at its legs, and player shadows above a chair are clipped to its raised cushion. Jump landings, walking off, and the chair-transfer streak use the same surface bounds.

Wildbound **1.2.246** was packaged from the modified checkout at `a5537f3d36015b49f44f3073354d6e1d1329f98f`. `Wildbound Worlds (1.2.246).lnk` targets `Play Wildbound.cmd -BuildDirectory "dist\1.2.246\Wildbound-win32-x64"` with the normal save profile. The launcher, muted executable boot, and byte comparison of 2,395 runtime files passed. The package passed 28 focused chair checks, covering approaches from all four sides and keyboard landings on each chair, plus the 38 lobby-toy and Floo checks. Controller input was simulated. Matched 1.2.245 and 1.2.246 captures are under `test-output/lobby-jump-chairs/`.
