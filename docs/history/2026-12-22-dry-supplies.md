# 2026-12-22 — Wildbound dry supplies event

User request: dry supplies should spawn outside; physically bring three crates indoors, then unlock and open each for a health potion or gold.

Alpha212 is the exact base. The original Wilds wild-6 card advanced a series of proximity markers returning to the same arbitrary spot; the replacement keeps its identity and rainy weather, but spawns three individually tracked locked crates outside a real homestead entrance. Each can be carried by one eligible explorer and placed on clear ground using the normal interaction input. Closed doorway interaction is preserved while carrying; a real carry pose renders the crate at the native hands. All crate footprints must fit inside actual playable house floors (not an outdoor porch or roof). Count reflects simultaneous grounded crates, so lifting or moving a sheltered crate back outdoors removes its progress.

Only after 3/3 are placed indoors are all unlocked; each has a persistent deterministic reward of one health potion or eight gold. Opening credits its selected reward exactly once, preserving a potion crate when inventory is full. After all three opened, the normal event completion produces one treasure mark. Death, movement to another scene, vehicle entry and abandonment release the crate onto its last safe surface position; prior sequential saves are converted once with no fabricated rewards. Original furniture and house state are never repurposed. No live profile changes.

Exact scoped files:
- src/dry-supply-event.mjs (new)
- src/wild-board-cards.mjs, src/wild-board-encounters.mjs
- src/wild-homestead.mjs, src/homestead-board-art.mjs, src/player-motion.mjs
- tests/dry-supplies.test.mjs (new), tests/wild-board-deck.test.mjs (dry-supply marker branch only)
- scripts/verify-dry-supplies.cjs (new)

Verification: four focused Node tests passed for spawn separation, interior footprint, dual carriers, exterior drop, count reversal, unlock gating, one-time rewards, old save migration, saved reward/carrier state and scene departure. Native isolated muted Electron replay passed all 26 actual movement/interaction/render checks without errors: all three exterior crates walked to the real closed south door, player opened the door while holding the first, carried each through the threshold, set each on indoor ground, unlocked only on 3/3, opened all once, received fixture contents (16 gold and one health potion), and completed with one mark. Screenshot review confirmed locked crates outdoors and individually unlocked indoor crates. No physical controller playback or existing user save was modified. The release coordinator integrates over Alpha213 and packages the combined release.

