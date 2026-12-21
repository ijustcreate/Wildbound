# Wayfarer cabin and fishing

The cabin cutaway now shares the visible aft deck and hull. The first review
showed the cabin floating too high. The final projection follows the deck,
with a clear route around the stove, bunk, repair chest and table. Furniture
uses four-heading slices and the sailor's growing lights remain in place.

Equip Marlow's fishing pole in either hand, face a water surface and interact
to cast. Press jump or interact during the one-second bob to attempt a catch.
Movement, opening inventory and missing the window cancel the cast. Fishing
works at shallow and deep water from dry or shallow footing. The three fish
are silverfin, amber perch and blue darter. Four percent of successful catches
are castaway boots. The boot occupies the feet slot, appears on the right foot
and removes the shallow-water movement penalty.

The focused suite passed 26 tests, including actual movement speed and
equipment checks. The muted isolated Electron script
`node scripts/verify-whale-fishing.cjs` checked the exterior, cabin, whale
catch and world cast with zero console errors. Captures and the art audit are
under `test-output/whale-fishing/`. Physical controller playtesting and a
numbered desktop package remain unverified.
