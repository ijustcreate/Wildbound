# Northern train and Shadow Realm

## Changes

- Replaced the northern train's frontier-themed cast with Jasper, Anastasia (“Anya”), Mr. Brindle, and Pip. Pip is a separate puppy actor. Each has distinct dialogue for rolling, bridge, reef, and station states.
- Extended the northern suspension bridge tower and cable run; added layered entry and exit arches for the underwater aquarium tunnel.
- Added Rasputin, a separate Bartok bat, the Shadow Realm altar, and a green portal portrait of Anastasia. A later character pass replaces the rejected flat Rasputin/Bartok silhouettes with the native humanoid and custom pink-eared bat rigs, and renders Anya in the portal with the game character renderer.
- Added the equipable Rasputin's Evil Telequary. A tap fires a green homing bat; a charged cast summons up to 15 bats that swirl and attack enemies in a marked area. The shrine altar provides the item when no player already carries it.
- Moved a reef fish school away from a land edge where it spawned inside blocked terrain.
- Saved DALL·E visual references in `docs/design/northern-train-concepts/`.

## Verification

- Electron train layer matrix: 280/280 frames passed across five cars, eight headings, and seven states; muted; no renderer errors. Captures are in `test-output/train-layer-matrix/final-review/`.
- Train layer probes: 166/166 passed; muted; no renderer errors.
- Focused train, northern railway, magic, and pixel projectile suite: 46/46 passed.
- Direct telequary exercise passed for tap, charged 15-bat swarm, circle effect, pixel bat rendering, and damage against an enemy.
- Syntax checks passed for the edited JavaScript modules.

## Build and remaining verification

- Source checkout reports desktop build identity 1.2.267 with modified source. No desktop package or shortcut was rebuilt in this task; the existing packaged game may not include these changes.
- The follow-up also moves rigid underwater tunnel ribs behind carriages while retaining the translucent glass overlay in front.
- Muted source Electron captures now include the underwater train and the Shadow Realm altar/portal scene. No renderer errors were reported; focused source checks include northern rail, train passengers, and the separate Rasputin/Bartok rigs.
- Existing uncommitted work in the checkout was preserved. No commit or push was made.

## Follow-up: tunnel ribs and Wildbound Shadow Realm visitors

- Split the aquarium tube support ribs from the transparent glass pass. Ribs now draw before the train car; pane tint and light glints still draw over the scene. The marked supports no longer stripe across the near carriage.
- Replaced the two rejected geometric character stand-ins with separate in-game rigs: Rasputin uses the humanoid warlock rig with a green beard, custom deepwood robe set and the Evil Telequary in hand; Bartok uses his own pale, pink-eared bat rig with a plum harness and green charm. The altar portal portrait draws the existing Anya humanoid/coat art rather than colored rectangles.
- DALL·E concept references and source prompts are saved under `docs/design/shadow-realm-character-concepts/`.
- Muted Electron source captures: `test-output/in-game-implemented/underwater-tunnel.png` and `shadow-realm-portal.png`; runner reported no renderer errors.
- Focused northern rail, caboose, passenger and Shadow Realm rig tests: 28/28 passed. Edited modules passed `node --check`.
- The current packaged desktop reports 1.2.268 with modified source. File-hash comparison shows it does not match the latest source in `src/northern-rail-art.mjs`, `src/shadow-reliquary-art.mjs`, `src/merlin-outfit-art.mjs`, and `src/player-motion.mjs`; the package therefore does not include this final layering/beard pass. No package was rebuilt for this correction. No commit or push was made. Other dirty work in the checkout was preserved.

## Scrying portal and shadow shoreline, desktop 1.2.273

The former static mirror now uses the animated storage portal and a centered crop of Anya in the caboose. A flickering lantern and candle stand frame the pedestal. The nearby journal cycles three entries on interaction. The shrine clearing and generated outer banks use irregular contours, and the native ground and shore painter adds lichen, moss and roots.

Twelve focused tests passed. Muted Electron loaded the packaged renderer in an isolated profile and verified Bartok dialogue and the journal page cycle. Captures are under test-output/in-game-implemented (rasputin-scrying-journal.png and shadow-shrine-banks.png). The normal-profile Play Wildbound.cmd launcher passed its identity check for desktop 1.2.273, packaged from modified source at 17c883788fcd. No hardware controller check was performed.
