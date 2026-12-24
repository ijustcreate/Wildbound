# Repeat rotation in two-player chess

The previous build ignored the second quick trigger press, confirmed by
running the expanded native regression on Alpha 236. A broad two-player
piece-selection lock also guarded the trigger rotation path. The camera can
now retarget to each new detent without losing a rapid press and without
changing which player may move pieces. The same manual rotation function
handles LT/RT, on-screen arrows, and Q/E. A pending Wizard Chess automatic
handoff retains its animation delay. The piece-selection lock remains
unchanged while the board is moving.

Source regression exercised full 360-degree rotation in both directions
for both separate-controller seats and both turns in one-controller play,
rotation during automatic handoff, denial of unrelated controller input,
and all previous controller exit checks. The final package also verifies
mouse/keyboard rotation and a rendered board perspective.
Desktop Alpha 237: 149 exact packaged assertions, 41 focused Node tests, two runtime hashes, muted executable preview boot. Actual rendered camera changes verified; original physics/controller exit checks retained. Physical controller playtest remains to verify. Built from 4a9ea64e9fbb097163feb7c38042c4b2bf76a3db modified source. Web and Git not published.
