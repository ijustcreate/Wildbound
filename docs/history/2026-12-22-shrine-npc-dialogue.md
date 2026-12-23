# Shadow shrine NPC scale and dialog (December 22)

Felix reported oversized Rasputin and Bartok and no usable dialog. Reproduced actual player Interact leaving Shadow Realm (130 px exit gate prioritized before shrine visitor), plus Rasputin prompt being stolen by Bartok's broad moving orbit. Existing Bartok handler accepted named branches but not normal selected-item and directional navigation.

Scaled Rasputin from 82 to 46 (normal hero 43) and Bartok from 44 to 20; retain distinct native rigs and gear, with Bartok fluttering near a stable anchor. They face a talking player. Shared nearest stable prompt, early shrine interaction before exit portal, four exchange choices per character (mirror, relic or companion lore and goodbye). Directional, confirm, numbered choice and touch controls now work; proper owner/room/distance checks; bat portrait stays native rather than humanoid. No new rewards or changes to altar loot. Journal and actual exit gate remain reachable.

Two focused source tests pass across several animation phases, including real game input ticks, both visitor choices, exit and journal. Muted isolated 390x720 Electron game rendered both at 46/20, accepted actual interaction without leaving the room, displayed text and native portraits, and responded to button clicks/close (17 checks, zero errors). Source only; no physical iPhone or current package verification. No saves modified.

Files: src/shadow-reliquary-art.mjs, src/train-test.mjs, src/train-world-art.mjs, src/npc-quests.mjs, src/npc-dialogue-ui.mjs, tests/shadow-reliquary-art.test.mjs, scripts/verify-shrine-visitors.cjs. Local feedback BUG-01088 ready-for-test. Preserve prior dirty work, station, driveway and Maple summon/lobby train fixes. No public build updated.
