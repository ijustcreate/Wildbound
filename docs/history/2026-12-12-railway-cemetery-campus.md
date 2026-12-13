# Railway rides, cemetery, nests and campus

Wildbound_worlds at 39f32ce278a4057dea6d8e0bf4afa95a1cc7ac39 with existing uncommitted work. The game already running was left alone.

- Cached carriage parts now merge identical scanlines and opaque axis-aligned edges on the integer canvas. Rider layers stay accelerated and student masks query a narrower region. Exterior pose and roof bounds still use readback.
- All 27 station seating objects, including the transfer shelter, use the seated pose and per-cushion occupancy. Standing restores the approach position. On the Wilds surface, Interact gathers pumpkins and stores the crop ID. Brooms and wings clear cemetery ironwork from 32 units. The shovel icon now uses the pixel operations supported by the inventory renderer.
- Cemetery soil bakes short and medium grass around raised mounds. Crooked trees, grave markers and crypts project their own artwork into the outdoor shadow mask. Shrubs have shorter shadows. Crypt roofs have slate courses and a ridge.
- Wilds black spider broods use the existing event silk artwork and movement slowdown, one adult, three babies and one or two eggs. Egg timers pause outside 240 units of a living player. Hibernation preserves remaining time or a hatched baby. Classic event counts are unchanged.
- Campus walk borders paint before all path interiors. The south road blends into the junction. Tower art uses native resolution and front-facing bands. Wing roofs have dormers, seams and chimneys. Per-camera fades reveal shaded footprints and suggested partitions beneath the players. Those lines are decorative.

## Measurements

Muted, isolated Electron on Intel Iris Xe with one seated rider, no enemies, one 1180 by 760 canvas, default lighting and 65 samples per route after 12 lead-in updates. Fixed simulation step, CPU profiler active, terrain still streaming. Values are median / p95 / maximum in milliseconds. Reports are in test-output/wilds-ride/dec-alone and dec-final.

| Route | Before draw | After draw | Before update | After update |
| --- | --- | --- | --- | --- |
| Jungle | 27 / 125.8 / 152.7 | 23.7 / 92.1 / 129 | 2.2 / 4.5 / 21.2 | 2.3 / 3.1 / 26.8 |
| Compartments on curves | 58.9 / 154.7 / 210.2 | 47 / 130.8 / 153.8 | 2 / 2.6 / 4.7 | 2 / 3.4 / 4.1 |

First frames were 586 to 794 ms and 530 to 481 ms respectively. Median loop intervals including the scheduler yield changed from 43.1 to 37.2 ms and 72.6 to 77.4 ms. The curve still stalls. No monitor FPS or hardware controller measurement.

## Checks and limits

44 focused Node checks passed, followed by a five-test railway detail rerun including an additional headstone check and gate assertions. Equipment icon regression passed after the shovel fix. 2,000 raster comparisons matched. The initial full rebuild test run was stopped after failures. Two event egg cases were updated to put a player near the nest and passed. Unresolved tests are the Banshee mock missing translate and the combat workshop expecting cut-impact where the existing local combat edit emits hit. The Banshee failure reproduced against alphav0.32. Full-suite status remains unverified. Packaging used scripts/package.cjs separately.

## Desktop handoff

The final standard package is dist/alphav0.35/Wildbound-win32-x64/Wildbound.exe. All 19 edited runtime files matched the package byte for byte. The verified Desktop shortcut Wildbound (alphav0.35).lnk targets C:\Users\New User\Desktop\Wildbound\Play Wildbound.cmd with -BuildDirectory "dist\alphav0.35\Wildbound-win32-x64" using the normal profile. The launcher identity check passed. alphav0.33 was the intermediate package before extending the south road blend.

Muted Electron loaded the final package resources with isolated user data. All 188 rider layering probes passed. The renderer showed 27 seating objects and passed keyboard and simulated controller seat, stand and pumpkin inventory checks. Captures include the web and eggs, bare trees, mounds, crypt, tower, roof, floor fade and junction in test-output/wilds-ride/dec-verified. The final junction was inspected at gameplay size. Grade the train timing table as source measurements. The player’s running session and saved audio settings were untouched.
