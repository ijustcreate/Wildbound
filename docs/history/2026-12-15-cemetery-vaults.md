# Wilds cemetery and burial vaults

Wildbound_worlds at 2d01cb2e with existing local edits. Source only. No release, shortcut, profile change or commit.

The decorative regional perimeter bypassed scenery clearance. Both perimeter pixels and native ironwork now respect the tracks. The repeated graveyard template contributed surplus buildings. Four selected native facades and the Ivy landmark now lead into a shared vault map. Westwatch, Ivy and Bellweather connect west to east. Saltwind and Nightjar are separate. The Classic mausoleum event remains independent.

The walks collapse compatible lateral offsets between fixed junctions. Native soil, headstones, tree silhouettes, moths, beetles and blue crypt masonry supply the visual references. Rose hedges, thorn clusters and bouquets are walkable. Use Interact beside a headstone or at a stairway or memorial.

The focused graveyard-world, mausoleum-crypt, wild-lands-progress and wild-railway-details suites passed 41 tests. The new cemetery-vaults suite passed three including a reachability flood fill. The muted source Electron survey in scripts/verify-cemetery-walk.cjs passed 40 checks with the worker disabled for deterministic scene capture. It found 150 readable graves, 15 bouquets, five accessible doors and clearance of at least 102 world units from painted perimeter to route centerlines. It exercised both tunnels, all returns and an Ivy save round trip. Captures are under test-output/cemetery/source. Two intermediate launches failed to import app.mjs during concurrent checkout edits. The final run loaded without renderer errors. No full suite, packaged, multiplayer or hardware controller test.

## Night atmosphere

Wilds used a separate renderer from Classic cemetery fog. The surface now uses a CPU-generated, world-space density texture updated at 20 Hz with two drifting noise scales and displacement around graveyard footprints. Players fade by local density and height. Depth-sorted wisps cast pools of light and leave curved trails. The dust layer reuses small glow textures. Effects follow the sky and weather visibility, with a 0.42 detail zoom cutoff.

Source 2d01cb2e with local edits. Muted scripts/verify-cemetery-walk.cjs passed 48 checks. Reviewed night.png and night-drift.png four simulation seconds apart. The sampled character drew at 59 percent opacity in a dense bank. Tree and mausoleum centers excluded mist. Seven focused fog and vault Node checks passed. No frame rate, multiplayer or packaged build verification.

## Cemetery lighting and foliage

Source 2d01cb2e with local edits. Native scenery previously bypassed local light shading, wisp halos were painted separately and the whole bush covered the ground fog. The shared Wilds light frame now includes candle and wisp sources. A bounded scratch surface shades individual cemetery props without baking light into reusable scenery. Sun and moon edges, contact shade and mossy rootlets tie the trees to the soil. The base veil samples the moving mist just in front of each prop. The effect runs at gameplay detail zoom of at least 0.42.

The muted source Electron survey passed 53 checks, including warm light, daytime shading, and pixel comparisons of a tree and briar under controlled fog. Both silhouettes remained intact and changes stayed below the specified fog height. Day, dusk, moon and rose walk captures are in test-output/cemetery/source with matching prior views in lighting-before. 34 focused Node checks passed. No packaged build, hardware, frame-rate or split-screen test.

## Landmark and movement pass

Source 2d01cb2e with existing local edits. The five Wilds entrances shared a plain facade. Carved gables, stepped arches, rose windows and slit windows now pick up each vault's interior palette. The old yew carries a swinging light attached to its branch geometry. Yews gain hanging lichen. A breeze moves the roses. Passing players stir petals and displace mist, which settles again after movement. Wake history is bounded per camera. No changes to routes, saves or door positions.

Muted scripts/verify-cemetery-walk.cjs passed 58 checks including five glass colors, lamp motion, wake formation and recovery, petals and crypt traversal. Reviewed source/rose-light.png, yew-day.png and yew-moon.png in test-output/cemetery. 44 focused Node tests passed. The deterministic survey disables the terrain worker. No packaging, multiplayer or frame-rate test.

## Pickable roses and grave orbits

Source 2d01cb2e with existing edits. Cemetery briars now use layered leaves and the shared vegetation wind. Each of the seven garden shrubs gives three stackable roses with a native inventory icon. Interact removes the blossoms and stops new petals only after the backpack accepts the full yield. The Wilds checkpoint stores picked bush IDs. There is no automatic regrowth. Wisps visit groups of intact markers, completing one or two revolutions before a curved transfer. Trails and lights sample the same route clock.

64 checks passed in muted source Electron with the worker disabled. Verified picking by input, neighbor blooms, full inventory and checkpoint restoration. Reviewed roses-before, roses-after, rose, wisp-orbit and wisp-next in test-output/cemetery/source. 24 Node checks passed including wind, inventory capacity and continuous orbit tests. No package or hardware controller test.

## Rose regrowth (BUG-00157, BUG-00158)

Previously the saved picked flag kept roses bare indefinitely. Each bush now saves remaining game days, including time skipped at camp. Legacy flags start at three days. Pink tips and closed red buds appear after one and two days respectively. After three days the bush yields three roses again.

Modified source at 2d01cb2e. 31 Node checks and 69 muted source Electron checks passed, including saved buds and repeat harvest. See test-output/cemetery/source/rose-buds.png, rose-buds-red.png and roses-regrown.png. Clock advanced in tests. No package or hardware playtest.

## Silas, Pip and the five spirits (BUG-00159 through BUG-00162)

Modified source at 2d01cb2e on Wildbound_worlds. No new package. Silas tends the border by Ivy and patrols with Pip. The supplied photograph informed the shovel and lifted lantern. Amber Lantern at the Rainy Shrine-4.png informed the warm glow. Native player scale informed the final foot anchors. The first pass was oversized and Bram competed with a stone. Moved spirits closer to the doors and gave close blooms and steps priority.

Each vault has an original spirit. Maris unlocks isolated Saltwind for the shell retrieval. Kit receives it at Nightjar. Nell at Westwatch and Bram at Bellweather exchange a dance invitation and reunite nightly. Shared cemeteryStory tracks the two keepsakes and outcomes, independent of inventory capacity. Gardening is visual and preserves the three-day rose timer.

85 checks in isolated muted source Electron with worker off, including patrol collision sampling, all conversations, the locked door, shell pickup, reunion and checkpoint. Reviewed keeper-day, keeper-night, maris, singing-shell and dance in test-output/cemetery/source. 43 Node tests passed. No physical controller, multiplayer or packaged build verification.

## Ivy cottage and shared light (BUG-00181 through BUG-00183)

Modified source at 2d01cb2e. No package. The pair had no home and bypassed the cemetery surface material. Added an enterable cottage at 3856,6268 east of the rose row, a separate room with furniture collision and map, animated hearth, dog basket and both residents at rest. The pair head home after their circuit during sky seconds 160 to 220 and 390 to 480. Visiting works all day. Keeper and dog now receive local lights and ground fog and disturb the mist. Cottage uses a box light blocker, fog footprint and warm windows. Native garden and Ivy supplied scale and roof cues. The local settlement sample 8OLWl+.png was a chest sheet, so the facade uses native references.

109 isolated muted source Electron checks passed including journey home, saved interior, walking to the hearth, petting, exit, return to work and fog pixel checks. Measured the moving lantern in the renderer ground pass at two patrol positions, red 255 vs blue 82 with alpha 62 at 36 units. Reviewed cottage-garden, cottage-night and cottage-inside captures. 59 Node tests passed. No packaged, multiplayer or hardware test.
