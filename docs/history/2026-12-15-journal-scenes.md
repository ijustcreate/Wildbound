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
