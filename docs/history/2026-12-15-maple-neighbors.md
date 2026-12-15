# Maple Court residents and street plan

BUG-00093 through BUG-00101. Modified Wildbound_worlds source on 2d01cb2e960de2c6227fb8cba0bb9d9606e6d5ce. Use `npm start` in this checkout for the normal-profile Electron game. No new package, shortcut, preview profile or web release.

Repeated houses had identical approaches regardless of the street and exposed the edge of the terrain. The [lot references and routines](../design/MAPLE_COURT.md) describe the eight rotated plans, two garages and fourteen human residents. Geometry, doors, entrances, yards, collision and interactions now use the same rotated footprints. Changed layouts use a new damage key so prior breaks do not land on unrelated fixtures. Saved cars retain their saved positions. No save migration was run.

Two concept paintovers informed the review. The game uses house rendering, Wilds trees and creek, Brinebell workyard stones and fixtures, the existing shop shell and the player animator. No generated scene is bundled. The southwest bakery serves at the door. The two children pack up the park counter before dusk. The perimeter continues beyond the playable rectangle for scenery only.

The overhead review moved a path out of a fenced garden, corrected the rotated porch lights, kept the southwest road sidewalk visible past the edge and pulled the eastern yard away from the stream. Check the overview, blueprint, rooms, day and night kiosks and perimeter views in test-output/final-expedition/source.

Residents follow authored paths based on the expedition clock. They are nonblocking. They do not reroute around a car parked by a player, simulate bedtime or run a shop interior. Home and outdoor positions change at the doorway. The test profile is isolated and muted. No physical controller, live audio or packaged-build verification.

Final source run passed 80 Node tests and 131 muted Electron checks with zero renderer errors. The suite sampled both legs of all fourteen walks, gate and fixture routes, fence clearance, garage lanes, shop prices, damage and restoration. Reviewed day and after-hours captures. Two earlier app module-load failures did not recur on the last run.
