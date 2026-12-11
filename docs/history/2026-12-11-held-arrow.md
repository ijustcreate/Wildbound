# Held arrow attachment correction

The mobile screenshots showed the loose arrow pointing toward the feet and changing length across facings. The relaxed arrow was painted inside the left-hand bow transform, with its tail at the right hand and its tip offset from the left hand.

In `src/player-motion.mjs`, the loose arrow now has its own right-hand render entry and forearm ordering. Both ends use the same hand-local frame, projected forward with the character's projector. Bow wearable offsets no longer move the loose arrow. Draw/release rendering and the Robin resting-pose exception are retained.

Verification: 20 player-motion and gear-art tests passed. `scripts/verify-held-arrow.cjs` completed in muted, hidden Electron with an isolated disposable profile. Before/after contact sheets in `test-output/held-arrow/` were visually reviewed at native and 3x scale across eight facings and idle/walk/run/draw/ranged poses. The runner additionally exercised half-frame samples through those clips; those samples were not visually reviewed as full playback. Diff whitespace check passed.

Source base: `bbfb9f783e6b0df790e82644dd0acf1288bdbfc5`, branch `Wildbound_worlds`, with substantial pre-existing uncommitted work preserved. No commit, package, shortcut change, or web publication was made. Physical phone behavior and custom authored wearable combinations remain unverified. Existing normal-profile launchers are unchanged; verification used only an isolated test profile.
