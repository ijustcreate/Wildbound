# Companions and Wild Lands railway stations

## Companion care

The player inventory header now opens Companion care. Mouse users can click **Pets**. Controller users can move up from the Head slot and confirm. The dialog supports feeding, naming via the controller keyboard, collar colors, and switching reserve companions. Closing it returns focus to Pets. The HUD shows companion status below the player supplies and keeps the two-player cards clear of the Edit and PvP controls.

## Pets on the train

Companions approach the train's side doors, hop aboard and then move in carriage-local coordinates. They navigate around furnishings, wait at occupied doorways and gangways, and look for safe ground before disembarking. A fast train can bring an outrun companion aboard at a carriage doorway once.

## Wild Lands terrain

The approach south of Jungle Ruins now has worn stone, low verge plants, and nearby jungle cover. The route and rail corridor have walking clearance. The original bare terrain persisted after streaming had settled.

Homestead's raw water extended under portions of the painted platform and the entry path. Station traversal and collision now share the platform and forecourt geometry used by the art. Twenty-one actual movement steps from the waiting-room door to the platform stayed dry in muted Electron. Open water beyond the footprint still triggered swimming. All eight stations now grow scenery up to the paved and working areas, with biome-specific verge details. The taller freestanding lamps use the angled sprite stack, four glass colors and corresponding metal finishes, and placement angles selected from the approaches, platform edges, and buildings. Planters and their shadows sit on land or paving.

## Hogwarts

All five floors use plan-defined doorway joints and shared wall geometry. The castle retains the intended stair routes to the separate Clock and Registration towers. The two cellar cisterns have continuous walkways and masonry. See the [Hogwarts room fixture index](../design/hogwarts-room-fixtures.md) for the 13 themes, 169 distinct assets, 39 motion loops, and 13 interactive fixtures. A fixture interaction plays its own response, sound, and animation. The two Floo hearths and the second-floor statue passage remain available.

Seventeen Hogwarts residents keep two scheduled locations each. The teachers spend their shifts in classes, practice areas, or private studies. Every shift has its own conversation. Residents walk on the same collision surfaces as visitors and use the authored stair links. Several offer a demonstration or speak to another resident when both are nearby. Cats, rats, spiders, and winged insects add activity to the courtyard, hearths, basement, and quieter rooms.

The automatic music setting crossfades between the grounds, castle, and underground scores. Nearby fixtures use individual falloff ranges and respect walls and openings. The Music Room plays a localized original harpsichord phrase. Warm pools, window light, arcane glows, and lower-level dust are visible in the world, with motion reduced by the camera setting.

## Verification

Muted Electron checks covered all eight stations, continuous pet boarding and disembarking, all five Hogwarts floors, and both phases of resident dialogue. The companion menu test used a native mouse click and synthetic Xbox, PlayStation, and Switch inputs. All 102 named castle spaces and 30 passage nodes were included in the connectivity checks. Pixel comparisons covered the 169 props, all 39 loops, and all 13 regular interaction inputs. The audio check measured distance falloff and wall occlusion through the muted Web Audio mixer.

## Desktop build 1.2.194

The normal-profile package was built from modified source on `a5537f3d36015b49f44f3073354d6e1d1329f98f`. The packaged executable passed a muted lobby boot. The manifest and executable identify version `1.2.194`, and 2,186 runtime and asset files matched the source byte for byte. The pinned desktop shortcut `Wildbound Worlds (1.2.194)` targets `Play Wildbound.cmd -BuildDirectory "dist\1.2.194\Wildbound-win32-x64"`.

The packaged application passed 57 passage and travel checks, 34 castle life checks, 25 sound checks, 81 companion menu and HUD checks, seven companion train checks, and the eight-station audit. The art verifier confirmed the fixture and animation counts and activated each of the 13 displays through normal input. Captures and check receipts are under `test-output/hogwarts/packaged/`, `test-output/hogwarts-themed/package/`, `test-output/hogwarts-life/package/`, `test-output/hogwarts-audio/package/`, `test-output/pet-inventory/package/`, `test-output/pet-train/package/`, and `test-output/station-audit/package-1.2.194/`.
