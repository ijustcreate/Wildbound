# Cave and Shadow Realm floors

Hollowdeep, its authored previews, and the Wild Lands caves now use a continuous limestone pattern. Broad slabs, chipped bedding and compact mineral marks cross gameplay tile boundaries. Contact shadows sit at wall feet and narrow routes use softer contrast. The Old Well uses warmer brown stone. Translucent shaft light preserves the floor texture and stays within visible open tiles.

The Shadow Realm uses blue-violet basalt with chipped bevels and quieter worn stone along existing routes. The court picks up a subtler pattern and the shallow basin casts cool light onto nearby dry rock. The Wild Lands arrivals sample continuous material across region boundaries. The two painters use bounded raster caches. This art pass preserves the existing gameplay tiles, collision, portals, shoreline and water reflection masks.

## Verification

121 terrain and world regression tests and a 58-test focused rerun passed. Muted source Electron checks covered Classic Hollowdeep, both cave previews, the Old Well, Wild Lands cave entry, and Shadow Realm portals, fog, terrain material and water. Independent muted checks compared over 850,000 dry pixels across Classic and Boundless camera crops, individually drawn tiles, and Wild Lands region boundaries. Both Wild Lands terrain worker jobs completed.

Cave raster construction now writes pixel spans to a buffer and uploads one image per chunk. A bounded slab cache shares geometry between neighboring rasters. The optimized floor matched all 706,560 sampled pixels from the first package. In seven matched fresh-seed 768×576 terrain draws, the median fell from 325 ms in the first art package to 104 ms after optimization. The prior wall-only build measured 26 ms in the final comparison. Warm samples stayed close to the wall-only build. Timing samples measured Canvas terrain passes with readback. Sustained gameplay frame rate and physical controls were outside those checks.

## Desktop build

The final package passed syntax checks for 989 runtime files, 17 cave checks and 94 Shadow Realm checks in muted Electron, with zero renderer errors. The actual packaged executable booted to the lobby in an isolated muted profile. All eight changed runtime modules matched the source by SHA-256. The five packaged cave screenshots also matched the optimized source captures byte for byte.

Build `C:/Users/New User/Desktop/Wildbound/dist/1.2.113-2026-11-23T20-23-01-447Z/Wildbound-win32-x64/Wildbound.exe`. Manifest version 1.2.113, builtAt 2026-11-23T20:25:48.132Z, sourceCommit f0b787ff33c3ac8f3675b48504937ebda4f0dcb5 on Wildbound_worlds, sourceDirty true, preview false. The verification reports are in `test-output/cavern-edges/floor-final-build`, `test-output/shadow-underworld/floor-final-build` and `test-output/terrain-floor-build-content.json`.

The verified desktop shortcut `C:/Users/New User/Desktop/Wildbound - Cave and Shadow Floors (1.2.113).lnk` targets `C:/Users/New User/Desktop/Wildbound/Play Wildbound.cmd` with a project-relative `-BuildDirectory` argument pinned to this package. It uses the normal save profile. No commit or push.

## Hollowdeep Caverns and walking camera

Hollowdeep's arrival hall now has layered limestone, deeper chipped walls, cyan crystal and warm amber light, and a stone sill beneath the return portal. Rounded pixel banks and submerged rock shelves give the pools a continuous depth ramp. The surface railway no longer draws in the caverns.

A curved tunnel connects the eastern passage to the northern Crystal Grotto. Its two-potion chest is accessible on the pool bank. The chest retains its existing identifier for previously opened saves. The local minimap, terrain worker, and collision share the cave terrain.

The solo walking camera follows the same footing height used to draw the explorer above raised bridge decks. Its position stays centered during runs and reversals. Train and vehicle framing, shared multiplayer views, and the overview retain their existing behavior.

Wildbound **1.2.250** was built from modified Wildbound_worlds source at commit a5537f3d36015b49f44f3073354d6e1d1329f98f. The packaged executable booted muted to the lobby and 2,403 runtime and art files matched source. The exact package passed 27 cave checks and 16 camera checks in muted Windows Electron. Normal input crossed all 74 cave waypoints, collected the grotto supplies and returned through the portal. The cave wall remained solid, worker terrain agreed with collision, and the grotto's image had zero rail-dependent pixels. Reported bridge footing stayed centered on both axes while standing, walking north and south, stopping, and sidestepping.

The verified normal-profile shortcut is Wildbound Worlds (1.2.250).lnk on the Desktop. It runs Play Wildbound.cmd with -BuildDirectory "dist\1.2.250\Wildbound-win32-x64". Build identity, icon, arguments, and working directory passed. Native screenshots and reports are in test-output/hollowdeep-chambers/1.2.250/ and test-output/rail-follow-camera/1.2.250/.
