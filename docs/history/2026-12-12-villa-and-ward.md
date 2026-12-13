# Villa, Wild Lands and coastal encounters

Worktree on Wildbound_worlds at 39f32ce2 with existing local changes preserved. Source only. No release number, packaged build, shortcut change, commit or push. The normal launcher remains Play Wildbound.cmd. Tests used muted, isolated Electron windows and synthetic game state.

## Changes

- The Villa had misplaced props, furniture pose mismatches and competing roof edges. Shared placement and pose calculations align the bed, three couch seats, study, lamps, kitchen and garage. Roof bays use nearby wall sections for support, with falling material, debris and exterior holes. Shovel sites live in src/digging.mjs. The sapphire is once per expedition. The kettle resets on game restart.
- Mailboxes and ordinary supply chests use inventory storage. Breaking them releases remaining items. Board collections track individual claims so teammates can split up. Other changes cover combat motion, fire, hedge joins, shadows, fog, pets, patio, diving board, fruit drops, station scenery and compact loot labels.
- The sea shelf used to cross the river. A continuous deep channel and cached salinity bands now connect it to the ocean. A quick Attack release strikes on the surface. Holding Attack still dives. Shore goblins use water navigation, a paddling pose and their existing combat timing.
- Idle biome residents used to stop at home and camp guards chased tiny moving targets. Species routines now select bounded destinations, pause on obstruction and relinquish control on aggro. Creature Studio supports the Wild roaming module and per-species settings. Camp guards use a separate short patrol. Rooted species look around in place.

## Verification

- 205 earlier focused Node checks, 98 final coastal, garden, wildlife, water and mountain checks, 20 house interaction checks and 34 muted Electron checks in scripts/verify-villa-wilds.cjs passed. Suites overlap. The Electron report and scene captures are in test-output/wild-review.
- The Electron harness timed 600 warm simulation ticks with 24 synthetic skeletons. Staggering movement reduced roaming p95 from 4.8 to 1.5 ms in that scene. Final median 0.3 ms, maximum 2.8 ms. Disabled p95 was 0.1 ms. These samples exclude drawing and full-frame work.
- No physical controller, audible mix or full multiplayer playthrough was verified. Project saves and editor drafts were left in place.
