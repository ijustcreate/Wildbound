# Squirrel: Hearth Mouse animation transfer

Requested by Felix: keep the squirrel as wildlife, use the actual recently added mouse animations, shorten its muzzle, give it a russet squirrel palette and a raised bushy curved tail.

## Implementation
- Squirrel defaults now derive from existing NPC 6271 Hearth Mouse editable rig, the source's exact joint hierarchy and original clips. No mesh, texture, or new external animation files are introduced. The old squirrel donor and legacy authored rig remain available, but its asynchronous import cannot overwrite the new default.
- Original clip names, sampled lengths, FPS, loop flags, and every unmodified joint and frame remain identical to the mouse. Only muzzle, jaw, nose, and the four outer tail hinge tracks are rebased. Existing freeze/scamper actions resolve to mouse idle/scurry; leap is scurry once with the unchanged world jump height. Other behavior, spawn, stats, AI routing, shadows, and dialogue identity are unchanged.
- Native renderer uses a continuous tapered Catmull–Rom tail silhouette following the five animated tail hinges. No hat, naked segmented tail, or rat whisker marks. Warm russet fur, pale cheeks, slightly broader skull and rump.
- Added art audit row and adapted historical source/pack regressions to distinguish old NPC 61081 from the requested current default.

## Visual and technical review
- Compared pre-change eight facings and motion; first pass narrow vertical tail was too rat-like/feather-like. Second pass shortened the base curve, widened the brush and curled its tip forward; verified all eight directions, including grooming and scurry.
- Native canvas captures: 2,456 squirrel frames (nine clips), with each 96×96 cell nonempty and unclipped, foot anchor (48,78), rows S/SW/W/NW/N/NE/E/SE. Comparison captures: 640 mouse and 1,448 skunk frames, all nonempty and unclipped.
- Seven focused Node tests passed: historical data provenance, untouched donor timing/key preservation, relative muzzle and tail geometry, native shared painter in all eight facings without wizard hat (mouse retains hat), wildlife stats and neutral behavior.
- Cloud verification used exact published source base beaab62838d1b7074627eb2afbcc5a1f5592d8b5. Full desktop/Electron integration, complete repository test suite, and user's real feedback catalogue still require the development computer. No publish, actual user save changes, or build/package updates made.
