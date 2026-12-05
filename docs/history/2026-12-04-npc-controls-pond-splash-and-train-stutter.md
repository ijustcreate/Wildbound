# NPC controls, Mage Garden splash, and train rendering

The Wrong Turn counter could open a trade from a valid customer position and then dismiss it on the first input. Trading measured a radius from a different service point. Diagon merchants now use the same reach check when opening a trade and acting in it, including the separate Quidditch team outfitter. The controller routes D-pad and left-stick directions to the owner's shop or conversation while it is open. After it closes, held input is consumed until the controller returns to neutral.

Jumping into the Mage Garden pond now emits the existing pool landing particles and sound once at the water contact point. The dry landing and continued swimming cases do not emit another jump splash.

## Train measurements

In the one-rider coach scene, simulation typically took 1–2 ms. The renderer spent most of its time drawing the coaches and compositing passengers against the interiors. The small rider surfaces now composite in software before the finished actor is copied into the scene. A controlled comparison used build 1.2.300's renderer with only this file changed, one rider, a 1783 × 936 Electron window, Intel Iris Xe, and 180 moving samples per route. Times measure CPU time spent in the draw call.

| Route | Baseline median / p95 / max | Revised median / p95 / max |
| --- | --- | --- |
| Recorded region near (7,859, 7,773) | 32.8 / 58.5 / 80.5 ms | 27.5 / 58.6 / 95.5 ms |
| Compartments and curves | 36.9 / 103.5 / 174.0 ms | 38.7 / 106.5 / 202.0 ms |

The recorded region improved on typical frames but still has long frames. The curves measured slightly slower. Display FPS, physical controller behavior, and the original saved expedition were outside these checks. Reports are under `test-output/wilds-ride/controlled-base/` and `test-output/wilds-ride/controlled-rider/`.

## Desktop handoff

Standard desktop build 1.2.301 was packaged from modified `Wildbound_worlds` at `bbfb9f783e6b0df790e82644dd0acf1288bdbfc5`. The verified executable is `dist/1.2.301/Wildbound-win32-x64/Wildbound.exe`. The numbered Desktop shortcut targets the checkout's `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.301\Wildbound-win32-x64"` and uses the normal save profile. The tested runtime files match the package byte for byte.

The executable reached the lobby in the muted boot smoke test. The packaged renderer passed 26 muted checks covering the locksmith's counter, selection and purchase, a second controller, a resident dialogue, and pond landing. Source checks passed 188 muted train layering probes and 46 focused Node checks. The full repository test suite was outside this pass.
