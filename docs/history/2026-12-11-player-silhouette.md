# Single player shadow

The ground oval, foot marks, and generic body casters could overlap. Animator now projects the unlit pose onto the supporting surface. Player volumes remain available for light occlusion, but skip ground projection. The lobby uses the same silhouette on the floor and clipped chair cushions.

Source checkout at 39f32ce2 with local changes. No package or save changes. Muted isolated Electron checks covered eight directions, walking and jumping (test-output/player-shadow/review.png), and three split-screen forest frames (scripts/verify-split-shadow-prep.cjs). All 66 shadow, lighting and ground-contact tests passed. Individual train, interior and lobby scenes were not visually playtested.
