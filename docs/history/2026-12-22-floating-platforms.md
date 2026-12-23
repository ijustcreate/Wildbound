# Floating logs and backyard pool raft - December 22
BUG-01099. A small physical world interaction with no new menus or prompts.
Three short pairs of horizontal logs at Redwood Lake, Mermaid Lagoon and
Reedwatch Camp; circular solid teal/cream raft near the Garden Villa pool's
dry edge. The common support system uses the native jump arc, stable water
footprints and small synchronized bob; load eases the platform lower, two
explorers depress it further, and it rises on departure. Grounded riders
bob with the deck, swimming underneath cannot snap onto it, and stepping off
drops back into ordinary water with a small contact splash. No loose physics
objects, drift, wake spam, inventory item, or new persistent save format.
Pool raft is excluded from the Western era and rooms; Wild Lands logs are
excluded from the neighborhood. Cached native sprites: rounded silhouettes,
cut grain and warm bark, region-specific moss/lichen/salt patina, shaded
waterline and a broad solid pool disc with segmented seam.

Files: src/floating-platforms.mjs, src/floating-platform-art.mjs,
src/jumping.mjs, src/train-test.mjs, src/train-world-art.mjs,
tests/floating-platforms.test.mjs and scripts/verify-floating-platforms.cjs.
36/36 final focused/adjacent game tests (four platform cases; water footprint
samples, actual in-game jumps, dry pool edge reach, load across a full wave
cycle, clean dismount, ordinary jump/swim/vehicle/companion regressions).
11 actual muted isolated Electron checks and screenshots at the pool plus
three Wilds sites; renderer zero errors. Reviewed first screenshots, moved
raft nearer the shore after a failed dry-edge input attempt, added native
regional patina and water contact splash; final screenshots reviewed. No
actual saves, Git or web changed; physical phone/FPS unverified.
