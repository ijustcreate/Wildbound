# Zombie movement, siege scale and desktop checks

## What went wrong

A siege sprite copied a crop of a 512-pixel humanoid surface at size / 96 per sample.
The normal rig draws 64 units on each side of the origin at four samples per unit.
That gives a draw width of size × 64 / 24 over 512 samples, or size / 192.
Switching to the cached path doubled both dimensions and quadrupled the painted
area. Correcting the conversion leaves the rig, art resolution, feet anchor and
gameplay collision unchanged. The ordinary world draw size is 43. The Bellkeeper
uses 64 and bypasses the ordinary horde batch.

## What to try

- Ordinary zombies search around the point where they last saw you. Lose them
  behind a wall and move quietly away. They forget a sighting after six seconds.
  The initial siege order to approach the house has its own longer timeout.
- A red scarf and a low sprint identify runners. They close at 3.25 times base
  pace. Their 420 ms claw warning is narrower. Sidestep and attack as they stop.
  Event and board zombies roll 10%. Wild groups and disturbed graves use stable
  rolls. Sieges use the fifth slot of each full ten, also counting a partial group
  that reaches five. The boss takes priority in the final slot.
- The Bellkeeper can lead a Wild Lands graveyard pair on 5% of leader rolls.
  To guarantee one, stand near the Wild Lands house and use the developer
  console's Homestead zombies control for 25 or more. In a 100-zombie siege it
  arrives with the fourth wave. It has five times normal HP and a circular slam
  with 88 units of reach. The inner ring expands toward the boundary. Move out,
  interrupt the blow, jump, or take cover. At half HP the windup falls from
  1.15 s to 0.85 s and recovery falls from 2.1 s to 1.4 s.
- The new roles retain the zombie kind, including the existing bite and reward
  systems. No new save profile, loot or asset downloads are required.

## Review and test procedure

The first eight-view sheet caught the scale error. The second pass tightened
the torn shirt detail, the boss windup, the warning shapes and the boss bar.
The diagnostic lineup uses actual home siege actors staged beside the player
in a temporary muted Electron session. It is a scale check, not a completed wave.

Run node --test tests/zombie-roles.test.mjs tests/zombie-horde.test.mjs
tests/creature-additions.test.mjs for behavior. Run the local Electron binary
with tests/review-undead.cjs --mute-audio for pose comparisons and add --scene
for a staged homestead screenshot. Pass a numbered build as another argument
to test that package's renderer. Inspect test-output/undead-*.png locally.
The 128 comparisons cover four non-boss variants, eight headings and four
poses at draw size 43. The check compares silhouette bounds, not all pixel
colors or all points in continuous animations. Full-color parity for fractional
animation poses and the WebGL horde batch is unproven.

## Performance work retained

Opaque integer train strokes now join consecutive samples on a row or column.
Transparent and subpixel operations still follow the original path.
The 256-heading comparison against alphav0.78 found zero changed pixels over
9,262,992 nontransparent samples. Rectangle submissions fell from 7,394,280
to 4,609,567. The sampled carriage paint median fell from 29.3 to 15.6 ms
across 60 pairs. This measures generation of the cached carriage art, not FPS.
The small coverage test adds 3,125 exact integer stroke comparisons.
The paint lab rejected a slower bitmap transfer, a full clear that did not
help and desynchronized drawing that changed pixels. Regular desktop test
runs now flag focus loss early. A CPU profile or horde diagnostic may still
collect a trace while unfocused. Never count that as a successful FPS run.

## Desktop handoff

The normal-profile build is alphav0.79 from modified source at
42689d8388a133656f40f0ad339c00668e54dc6b. No push or commit was made.
The numbered shortcut runs Play Wildbound.cmd -BuildDirectory
"dist\alphav0.79\Wildbound-win32-x64". The manifest, executable version,
launcher check, shortcut target and selected packaged source hashes matched.
All 180 focused tests passed. Packaging checked 1,797 runtime files and
7,596 relative imports. The full repository test suite was not run.

The desktop tests used temporary muted profiles at 1762 × 938 with shadows.
An existing .78 game was open during testing. Treat these results as shared
load. They cannot isolate a build-to-build speed change. Do not close an
existing game to reproduce this test.

On the two-player house route both explorers dealt 46 damage each, defeated
their opponents and reached opposite areas. The three equal frame groups
averaged 14.36, 7.02 and 5.98 FPS. Mean simulation cost rose from 13.14 to
60.61 ms per draw. Both cost per tick (3.20 to 6.03 ms) and catch-up ticks
per draw (4.11 to 10.06) grew. Subject drawing rose from 29.21 to 50.85 ms.
The minimap took 0.52, 0.51 and 0.44 ms per draw with one travel target.
Enemies went from 4 to 24 and terrain buffer bytes rose from 2.5 to 14.8 MB.
The world record count held at 23. A moving route alone cannot prove a leak.
Repeat the same loop after all terrain is warm before blaming retention.

Nearby Reedwatch averaged 216.75 ms per frame, including 129.56 ms of subject
drawing. Even eliminating that entire stage leaves 87.19 ms at this load.
Prioritize repeated simulation steps and split-view subject work together.
The 16.67 ms budget remains unmet.

| Scenario | FPS | p95 ms | Worst ms | Mean subjects ms | Mean simulation ms |
|---|---:|---:|---:|---:|---:|
| Reedwatch | 4.61 | 266.0 | 326.9 | 129.56 | 45.78 |
| Cemetery | 9.93 | 127.1 | 156.2 | 52.47 | 26.84 |
| Moving train, cars 0 and 4 | 4.31 | 385.3 | 520.6 | 166.16 | 20.19 |
| Reedwatch distant | 5.41 | 212.2 | 242.3 | 88.36 | 26.51 |
| Cemetery distant | 11.06 | 110.1 | 124.6 | 28.97 | 23.91 |
| World ends | 13.04 | 103.7 | 163.9 | 0.99 | 9.58 |
| House split combat | 7.91 | 213.7 | 337.9 | 41.74 | 39.20 |

The separate one-player house siege retry averaged 15.91 FPS with an 80.4 ms
p95 and 99.3 ms peak. All 120 measured frames were over budget. All 25
zombies remained alive, with up to ten visible in the normal camera. The
retry held focus with audio muted and no game exceptions. Packaged Electron
pose checks matched the bounds of all 128 reference poses with zero pixels
of worst deviation. See test-output/undead-alphav0.79-scene.png for the
staged player, three shamblers, runner and boss side by side.

The six standard scenarios missed all 960 measured intervals. The house route
missed another 108. World ends emitted an Electron GPU command buffer warning
near exit. The game still reported 120 focused intervals with no renderer
exceptions. World ends had a mean 33.34 ms outside the measured simulation
and draw stages. A compositor trace is needed to distinguish waiting for
GPU work from scheduling contention. The first siege attempt lost focus and
is excluded. Local reports live under test-output/runs/alphav0.79/six-BBEgaL
and repeat-THM5n5. These tests measure the game's draw cadence.
They do not count hardware display presents.

