# DeLorean time barrier and driving speed feedback

The time-machine uses the same 2.5 world units/second per mph as the instrument
and real crossing playback. Stock car acceleration is unchanged through 60 mph;
the tractive reserve then continuously falls through each requested reading.
There are no timed locks or fabricated readings. The 88-mph barrier remains
the same physical crossing point, and acceleration returns toward the normal
curve beyond it. Brakes, coast, reverse, steering, other vehicle classes, flash,
burning tracks, and rider-specific era travel remain intact. An attempted
crossing with blocked actual movement cannot activate the era transition.

The original depth-tested cyan tubes, underbody pipe, and reactor ring carry
short moving light segments. At 84 mph, sparks form around the existing
conduits; at 86, the front begins throwing small blue clusters and the tyre
rings warm subtly. Charge builds and decays on speed/throttle, with a short
decay rather than disappearing on brake. A weak-key state is allocated only
when the threshold is reached and deleted after cooling. No runtime particle
list, world scanning, added offscreen surface, or saved fields. Split diagonal
speedometer readouts use the renderer's safe interior anchor.

## Actual native driving audit

Muted isolated Electron, actual Maple Lane and Game.update keyboard gas/brakes.
The baseline reached 88 in 4.85 seconds over 581 world units. Candidate reached
88 in 7.30 seconds over 1089 world units, fitting the existing lane. Readings:

| mph | Before (s) | After (s) |
| --- | --- | --- |
| 66 | 3.35 | 3.40 |
| 74 | 3.85 | 4.05 |
| 79 | 4.20 | 4.65 |
| 82 | 4.40 | 5.20 |
| 84 | 4.55 | 5.65 |
| 85 | 4.65 | 5.95 |
| 86 | 4.70 | 6.35 |
| 87 | 4.80 | 6.75 |
| 88 | 4.85 | 7.30 |

Native source audit passed 16 checks including blocked movement, era crossing,
actual braking charge decay and reacceleration, and native orange wheel pixel
comparisons. The final all-eight-view car sheet and in-game 85/87/88 captures
were visually reviewed: restrained sparks and brighter local conduit segments,
clear forward streaks and warm tyre rings without obscuring the car. The
first review found 84–85 rear sparks too subtle; refined their native cross
clusters and alpha, preserved the vehicle silhouette. The sampled render-only
CPU medians were 7.7ms off and 7.9ms on (12 interleaved drawCar samples each,
same occupied pose); not a presentation FPS measurement. Native-art classifier
includes the new FX; the existing inventory-icon assertion also failed on
Alpha196 and is unchanged. Desktop merged package verification is recorded
below separately. No physical controller, physical phone, or live save test.

## Exact packaged Alpha197

Combined camera and DeLorean source is based on modified Alpha196, Git commit
4a27997fc8ce62c7bcea0144b0fe8192d96d1301. Package syntax checked 1965 runtime
modules and 8380 static imports; all 241 modified runtime file SHA256 hashes
match the source. 48/48 combined targeted unit tests passed. Package-native
DeLorean 16/16 and camera 15/15 each in landscape and portrait passed with no
renderer errors. Package-native car draw CPU medians were 13.8ms off and on in
the same interleaved occupied-pose sample; this is not a display FPS guarantee.
Camera median full draw at fixed/road view was 39.7/44ms landscape, 21.3/20.5ms
portrait (32 samples each; variable, zoom includes additional scenery).
Speedometer digits and MPH fully visible in both split native snapshots; the
portrait card's background reaches the diagonal pane edge. Exact executable
muted isolated boot smoke reached lobby ready with zero errors; normal-profile
numbered shortcut and launcher check verified.

The optional legacy Maple-West extended native audit was adapted to the new
run timing and traversed the time-machine repeat checks, then failed its later
RV fixed-run fixture (0 mph both after 3 seconds and after coast). An isolated
repeat of that exact RV lane and driver-entry/input fixture on both Alpha196
and packaged Alpha197 returned the identical position [6548,7540], zero speed
through all 60 gas-input frames, and the same driver seat. The preexisting RV
fixture is not counted as a passed check; the targeted ramming and camera
regressions passed. No additional RV gameplay change was made.
