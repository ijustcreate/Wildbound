# Covered wagon front bench and rear combat

BUG-01057 and BUG-01058. Source changes on `Wildbound_worlds`, based on
`a4561b1d2da885ef2d025831ace0fffbaa6617e3`. The checkout also contains concurrent
unrelated work. No commit, push, package, launcher or player-profile change.

The horse-drawn wagon now has an uncovered front third with separate driver and
passenger positions. Its rear is a walkable truck-style bed with a low open tail.
Canvas opacity is 22% while a living player is inside, including during a jump;
it returns to full opacity when the bed is empty. Rear riders retain normal
walking, aiming and weapon controls and follow the moving/turning wagon. The
driver retains attack-to-urge controls. Board or step out using the rear prompt
when stopped; walking off the rear also works.

Bows and wands use the existing raised-deck launch path with wagon identity.
Rifles now retain that identity through projectile and line-of-sight checks.
Shots ignore their own wagon and still collide with other obstacles. Native
verification exposed a separate arrow boundary defect: southern Maple Court is
beyond the 9600-unit Wild Lands height. Arrows now use the actual neighborhood
boundary while in Maple Court.

## Art and correction passes

The local reference lookup and index had no wagon/truck matches. Used the
existing native prairie wagon and pickup geometry; retained the 64 by 128 body,
88-unit canopy height, .72 ground projection, wood/canvas palette and camera.
The original native capture showed a full-length cover and a driver positioned
ahead of the body. Moved seats onto the open bench and shortened the cover from
local -64..64 to -21..64. Added floor planks, open ends and separate body/cover
passes. First native checks caught the boarding-height argument in the wrong
collision slot; corrected it and added regression coverage.

The fresh refinement pass separated the near rail, rider, canvas and front-seat
draw order, capped side planks at the top rail, kept jumping riders visible and
allowed falling riders to finish stepping clear of the bed edge. Reviewed all
eight headings in the actual scene with three players, plus empty/occupied
transitions and weapon releases. Added the native wagon entry to the art audit;
regenerated and inspected its record.

## Checks and limits

- `node scripts/verify-maple-wagon.cjs`: 47 checks passed in muted Electron with
  a temporary isolated profile and no renderer errors. Eight headings of rear
  entry/support/exit; real update-loop carrying through a turn, bed walking and
  rear walk-off; ordinary input hold/release for bow, rifle and wand while parked
  and moving; all six shots clear the rear and damage a rear target; canopy
  occupancy clears on exit; passenger exit preserves the driver.
- Final focused suite: 36 tests passed across maple-wagon, maple-horse-team,
  night-equipment, ranged-origin, house-vehicles and native-art. An additional
  range/pet regression run passed all 33 selected tests after the boundary fix.
- `git diff --check` passed. Art audit generated successfully.
- Native screenshots and report: `test-output/maple-wagon/source/` (ignored).

Physical controllers, live human co-op and save/reload migration were not
playtested. This is verified modified source, not an updated packaged desktop
release. The existing normal-profile launcher remains unchanged.
