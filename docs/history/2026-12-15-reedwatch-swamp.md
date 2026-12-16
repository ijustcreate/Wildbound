# The marsh surrounding Reedwatch

BUG-00285, modified source on Wildbound_worlds at e8e9ed35fad7221ebf6d80785b5010d9c986fc52.

The camp sat in a round pond with an abrupt line of grass, stray landings and little cover beyond the boardwalk. The wider marsh now has shallow arms, patches of peat, rooted islands, cypress and mangrove stands, eroded banks, carved stones, reeds and luminous lilies. The road and cabin paths meet the existing camp. The new wading surface uses the shoreline grid. Trees and markers have foot collisions and fade over the player. Decks, NPCs, quests and the original trigger area retain their own bounds.

The local Swamp.png and Bayou Marsh channel informed the banks and tree groups. Study 404 informed gaps beneath the moss and study 156 informed the shadowed water. In the native 200 × 142 bank sample, dark, middle and light values were 39, 56 and 134 versus 29, 58 and 130 in 156. The lifted shadows leave reeds readable at night. The renderer reuses Wildbound's swamp tree and wetland plant shapes. No reference images were shipped.

An isolated Electron CPU profile identified repeated terrain queries and plant painting. Two individual cold ground draws took 1695 ms before and 803 ms after caching on a busy host. The 31 cached calls in the second run had a median below timer precision and a p95 of 0.1 ms. These measure only the ground draw. Idle preparation now begins on approach. A direct arrival can still pay the unfinished setup cost.

All 87 Node tests passed across Reedwatch, Wild Lands terrain and progression, the bayou, chests, combat and gear. After the final flower placement pass, `node scripts/verify-reedwatch.cjs` passed 97 checks without renderer errors. The cold floor took 466 ms in that run. Staged and direct preparation matched pixel for pixel. Both paths were dry at every movement step. Reviewed the four shores, cypress occlusion, day and night, and all 24 ripple frames. Quest and co-op checks use scripted inputs and accelerated combat. Manual hardware, the entire suite and a packaged game remain untested.

Local screenshots are in `test-output/reedwatch/source`, including `52-reedwatch.png`, `53-ripples.png` and `54-reedwatch-night.png`. The earlier wider views are in `test-output/reedwatch/before-swamp`. The normal source launcher from the checkout is `.\node_modules\electron\dist\electron.exe .`. The walkthrough uses an isolated temporary profile, muted before load. No package, launcher, personal save or sound setting was changed by this assignment.
