# Scooby rides in the Mystery Machine - December 22
BUG-01094. Source change only, no packaged release or player save edits.

Boarding preserves the existing Scooby actor, health, buffs and active bond.
While aboard he is excluded from world companion lists, combat and following
AI; the window renderer uses that same actor. Human passenger seats take
priority and each boarded dog occupies at most one available window.
Dismount returns the same summoned dog to clear ground near the hero; if
clear ground is temporarily unavailable, the next update retries. A pet
dismissed before entering stays dismissed. Existing skiff behavior remains
unchanged.

Changed src/scooby-pet.mjs, src/museum-hovercar.mjs,
src/mystery-machine-art.mjs, tests/scooby-pet.test.mjs and
scripts/verify-maple-portable-vehicles.cjs. All 15 Scooby regression tests
passed, including actual portable van boarding, movement, co-op seats,
no ground actor, no combat, preserved health/buffs and dismounted pet.
The muted isolated Electron Maple rendering/vehicle verifier passed all
24 checks without console errors; native canvas comparison across eight
headings detects the boarded dog, and the ground companion returns on exit.
Physical phone and existing Ember save were not modified or tested.
