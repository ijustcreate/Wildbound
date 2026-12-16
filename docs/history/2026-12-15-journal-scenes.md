# Flocks, boss entrances, Adventure Journal and museum jewel

BUG-00114 through BUG-00117. Modified Wildbound_worlds source at 2d01cb2e with pre-existing local changes. No package, shortcut, commit or push. From the repository root use .\node_modules\electron\dist\electron.exe . for the normal profile. Play Wildbound.cmd still targets the existing package.

- Forest and open Wild Lands flocks use five small blue and gold birds, ground pivots and staggered four-frame flight. No combat actors or loot.
- Nearby boss actors trigger a brief combat hold, camera move, sound cue and nameplate. Reduced motion keeps the camera still. A runtime guard avoids repeated introductions for the same actor. Loading a checkpoint recreates actors.
- Pause > Developer tools > Developer cheats > Adventure Journal · Test. The journal uses the local Pixel Book page-surface renderer and triangle fallback with original chapter layouts. The shared expedition log saves with the session. It samples nearby encounters and inventory, records area and site stamps, cache, well, mausoleum and jewel discoveries, falls and on-foot world pixel distances. No retroactive journey history.
- Hogwarts B2 museum, front left pedestal. Touch the Jewel of Many Eyes once per explorer. The existing companion goes to reserve.

27 focused tests passed across journal-scenes, museum-relics, pet-roster, spider-den, nocturne-boss and wild-slime-boss. scripts/verify-journal-scenes.cjs passed 19 scripted checks in isolated muted source Electron. Reviewed rendered flight cycle and enlargement, staged Silk Queen title, gallery, Beholder and six chapters including a page turn. Captures under test-output/journal-scenes. Full playthrough, all boss variants, remote co-op, physical controllers, mobile and packaged builds unverified.

## Sparrow revision · BUG-00114

The original blue rectangle birds lacked the silhouette and motion of the game's native birds. Replaced that painter with src/sparrow-art.mjs using ravenPose and drawRavenWing, the same model components as the parrot. Native foot pivot, eight directions, short tail and bill, buff cheeks, chestnut cap, folded wing bars, staggered pecks, wing opening, takeoff and a faster six-sample beat. Cached local poses leave raven combat and authored rigs unchanged.

33 raven and journal scene tests passed. Muted isolated source Electron passed 19 checks including second-player scatter. Reviewed the forest at normal and enlarged zoom, eight directions against the raven, and a full wing loop through wrap. See test-output/journal-scenes/sparrows.png and sparrow-poses.png. No packaged build or hardware check.

## Maple Court telephone wires · BUG-00141

Ground sparrows previously flew away without landing. Maple Court now has groups of five that approach, brake and grip the two-pixel sagging wires. Nearby flushed ground flocks can take a free cable. Walkers underneath are safe. A player within 38 world units at bird height can scatter them to the other line or cause them to circle. Foot, breast, head, tail and wing casters feed the court's existing sun and moon mask. Flocks remain transient.

47 focused Node tests passed (wire-sparrows, journal-scenes, raven, maple-walk and maple-court-plans). All 27 checks passed in isolated muted source Electron via scripts/verify-journal-scenes.cjs. Reviewed test-output/journal-scenes/wire-review.png for daylight, moonlight, landing, takeoff, resettling and paired flocks. Other cable angles checked numerically. No hardware, remote co-op, full suite or package verification. Same source checkout and launch instructions above.
BUG-00114 size revision. Reduced sparrows and their ground and wire shadow dimensions to 75% around the foot pivot. Reviewed before and after at rest, in flight and on cables in test-output/journal-scenes/size-comparison.png. 36 focused tests and 27 muted source Electron checks passed. Same modified checkout, no package.

## Sparrow feeding and pet size · BUG-00114, BUG-00141, BUG-00149, BUG-00117

Keyboard movement previously always ran. Hold Shift while moving to walk. Walkers can approach within 14 world pixels of a ground sparrow, runners within 46. On Maple Court wires, birds fade over player silhouettes, tolerate walking below and scatter from runners or an elevated approach. Bait now retains its food type and works outdoors in The Wilds. T throws meat first, then fruit. Flocks within 300 pixels hop or descend toward thrown or player-dropped fruit. They leave the item available. Wire flocks return when the food disappears. The Beholder companion and marker render at 50% size. Wild Beholders are unchanged.

39 tests passed across sparrow-foraging, wire-sparrows, journal-scenes, museum-relics, pet-roster, train-companions and input-context. 35 muted source Electron checks passed via scripts/verify-journal-scenes.cjs. Reviewed test-output/journal-scenes/feeding-review.png. Scripted inputs and positions only. Physical controls, remote co-op, full suite and packaged builds unverified. Same modified source at 2d01cb2e, launcher unchanged.

## Sparrow meals · BUG-00149

The previous flock stopped near bait and only left when it disappeared. Ground and wire birds now close in and take five staggered pecks over 2.2 seconds. The fruit shrinks and one unit is removed on completion. A remaining dropped stack is left alone for this session. Pickup or a scare interrupts the meal. Birds from a wire reserve their original seats and fly back after eating. Ground flocks use a free nearby cable or fly away.

45 focused tests passed in sparrow-foraging, wire-sparrows, journal-scenes and raven. 39 muted isolated source Electron checks passed in scripts/verify-journal-scenes.cjs. Reviewed test-output/journal-scenes/meal.png for ground feeding, contact, departure and return. Modified source at 2d01cb2e. No package, shortcut or profile changes. Hardware and remote co-op unverified.

## Sparrow audio and monster reactions (BUG-00165, BUG-00166)

Flocks previously checked players only and had no sound cues. Resting birds now vary three synthesized calls. Takeoff plays a staggered flutter through the positional effects mixer. Nearby surface hostiles interrupt feeding and scare birds at 90 world units on the ground and 65 on wires. Friendly creatures and other layers are ignored.

69 focused Node tests passed including a passing hostile during feeding and a separate twilight layer. 43 isolated muted source Electron checks passed including offline near, midrange, distant and muted levels for each cue. Speaker balance and remote co-op unverified. Modified source at 2d01cb2e. No packaged build, launcher or profile changes.

## Sparrow illumination (BUG-00217)

Direct sprite draws skipped character lighting. Ground, cable and airborne birds now sample the shared lighting frame at their actual height and shade a reusable copy. The night veil, shadows and overlap fade remain in place. Reference was the in-game character-lighting.mjs shader and existing sparrow-art.mjs poses. No matching sparrow library review.

47 focused Node tests and 46 muted isolated source Electron checks passed. Reviewed test-output/journal-scenes/sparrow-lighting.png for sunlight, warm and cool highlights. Pixel checks covered unchanged opacity and no tint persisting out of range. Modified source at e8e9ed35. No new package, shortcut or profile changes. Hardware play unverified.

## Night roosts (BUG-00236, BUG-00237)

Previously sparrows foraged and called through the night. The night-cycle phase now sends them to free cables or offscreen and suspends feeding and chirps until dawn. The existing sparrow-art.mjs perch and raven wing are the reference for lowered heads, closed eyes and retained toe contact. No matching library reviews. A small drifting zzz appears over one sleeper at a time every 7.5 seconds.

49 focused tests passed. 50 muted source Electron checks passed, including two sleeping flocks and dawn. Reviewed test-output/journal-scenes/wire-night.png after adding a pixel shadow. One boot timeout on rerun required a temporarily longer test allowance. Modified source at e8e9ed35. No package, shortcut or profile changes. Hardware play unverified.

## Sleeping huddle and breathing (BUG-00239, BUG-00240)

Sleepers were static at daytime spacing. They now ease from 134 to 64 units along the sagging cable over 1.4s and reverse at dawn. Current seats drive takeoff and shadows. The sparrow-art.mjs breast expands slightly with individual 3.2 to 3.72 second cycles. The previous wire-night capture and native sleeping pose guided spacing and foot contact. No relevant sparrow or breathing review found.

51 focused Node tests and 53 muted isolated source Electron checks passed. Reviewed wire-night.png, wire-huddle-native.png and nine samples across a full breath in sparrow-breath.png under test-output/journal-scenes. Verified matching loop endpoints, wire anchors, takeoff and dawn spacing. Modified source at e8e9ed35. No package, launcher or profile changes. Hardware play unverified.

## Sunrise wakeups (BUG-00250, BUG-00251)

The roost used to wake simultaneously and chirp immediately. Now the ends move out first in varied order, each bird stretches for about a second while gripping the wire, and calls and bait interest resume after the flock folds its wings. Native raven-art.mjs wing articulation and sparrow-art.mjs sleeping poses were the references. No matching review found.

Reviewed 16 samples in sparrow-sunrise.png plus wire-stretch.png and wire-stretch-native.png under test-output/journal-scenes. 55 muted isolated Electron checks passed. 19 sparrow tests passed and the 33 journal and raven tests passed on serial retry after two suite startup failures in the combined run. Cause unconfirmed. No hardware playtest. Modified source at e8e9ed35, no build, launcher or profile changes.

## Fewer, smaller sparrows and compact wings (BUG-00274 to BUG-00276)

Ground groups kept appearing near each player, and each wire span attracted birds. Fixed seeded sites, 90 seconds of vacancy after departure, separation and a two-ground-flock cap reduce encounters. One in three spans attracts residents. Five birds per group remain for the feeding, roost and dawn routines. Scale changed from .75 to .625. The long raven primaries gave a thin trailing silhouette. Shorter flight feathers now flex through six distinct poses with matching shadow reach.

Used existing raven-art.mjs and the previous sparrow-poses.png as references. No matching style review. Reviewed eight directions, full loop, flight-2.png and sparrows-native.png. 55 focused Node tests passed. One 20000-unit open route yielded six sites and 282 of 400 samples clear within 540 units. 56 muted isolated Electron checks passed after the final upstroke adjustment. The Electron interaction scene stages a ground flock. Density is tested separately. Modified source at e8e9ed35. No package, launcher or profile changes. Hardware play unverified.

## Variable sparrow flocks (BUG-00284)

Ground formations, cable seats, feeding turns and wake delays assumed five birds. Site and day now weight sizes 2-4 twice as often as 5-7. The group keeps its count through transfers, feeding, sleeping and sunrise. Retained the existing encounter spacing and sparrow artwork. Reviewed wire-native-2.png, wire-size-7.png and huddle-7.png against the existing five-bird wire captures in test-output/journal-scenes.

58 focused Node tests passed after moving a test listener before a randomized first call. All 60 muted isolated Electron checks passed. Modified source at e8e9ed35. No package, launcher or profile changes. Hardware play unverified.
