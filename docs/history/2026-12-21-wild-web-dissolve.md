# Wilds spiderwebs — BUG-01072 / BUG-01073

Removed the ground web's purple filled polygons, dark perimeter and mottled
backing. Native silk stays at its existing world footprint and perspective,
with terrain visible between strands. The shared ground-web painter also serves
regular encounters and Silkfall scenery.

Wilds nests retain their web until the last living adult, egg or baby in that
brood is defeated, then dissolve over eight simulation seconds from the outer
silk toward the center. Pixels stay fixed in place. Tree-attached silk follows
the same clearing front, with overlapping live nests preserving their silk.
Clearing webs stop slowing actors immediately. Defeat records distinguish kills
from streamed-out sleeping broods; room transitions discard the old room's webs.

Review: no matching spider/silk reference reviews or indexed examples were found
in the local Pixel art reference library. Used the existing Wilds forest scene,
player, egg, trees and native 145-unit nest as the scale/projection reference.
Baseline showed a large purple-grey filled disk. First implementation removed
the backing and added the radial fade. Correction pass removed tree silk that
lingered outside the cleared ground. Fresh refinement starts the outermost tails
fading immediately and keeps the center intact until the final portion. The
native raster has extra transparent margin for frayed tails and a bounded
12-entry base cache; temporary clearing surfaces are weakly held per web.

Checks:

- 32 Node tests passed across wild-webs, wild-biome-spawns, spider-polish and
  native-art. Covers adult/egg/baby last, separate broods, removed dead actors,
  sleeping/reconstructed nests, returning survivors and room transitions.
- Final `node scripts/verify-wild-webs.cjs`: 12 checks passed, no renderer errors,
  muted isolated Electron profile. Real Game combat cleanup/update starts the
  dissolve; raster checks confirm transparent gaps, outside-first fading and
  final disappearance. Reviewed normal gameplay camera and 0/2/4/6/7.9/8.1-second
  views, including ground/tree silk and player scale.
- Native art audit rebuilt; drawGroundWeb remains a generic Renderer/Review
  candidate and was visually inspected in context. Diff whitespace and verifier
  syntax checks pass.

Source checkout: `C:/Users/New User/Desktop/Wildbound`, branch
`Wildbound_worlds`, base commit `a4561b1d2da885ef2d025831ace0fffbaa6617e3`,
with pre-existing modified source preserved. No package, shortcut change, commit,
push or web deployment. Existing packaged builds do not include this source edit.
Personal profiles and sound settings were not changed. Hardware/controller play
and sustained performance were not measured. Review artifacts are ignored under
`test-output/wild-webs/{baseline,source}`.
