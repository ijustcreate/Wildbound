# Dual lightsaber motion trails

BUG-01071. Source fix on `Wildbound_worlds`, based on
`a4561b1d2da885ef2d025831ace0fffbaa6617e3`, with unrelated local changes preserved.
No commit, push, package, shortcut or normal save-profile changes.

`tickEnergyMotionTail` selected only the first energy blade and kept one previous
tip. It now samples each equipped saber and stores history by hand, retaining
the existing native geometry, color, 0.75-second fade and emission interval.
Two copies of the same saber remain separate. The review of transition handling
added item identity checks before the cooldown gate, preventing stale connections
after equipment changes. Both histories clear on pauses, attacks, deactivation,
hidden states or loss of all sabers. Per-hand distance and layer checks prevent
teleport streaks without suppressing the other hand.

Reference: the existing in-game single-saber trail and blade renderer, at the
normal forest camera and player scale. The local art-reference saber lookup and
subject/filename index search had no matches. No asset pixels or palette changes.
Reviewed both-color trails in all eight facings, matching blue sabers, and an
attack capture in muted isolated Electron. Final review retained the existing
trail width, length and fade rather than increasing overlapping trail brightness.
Attack ribbon selection/alternation is unchanged.

Checks:

- `node --test tests/energy-blade.test.mjs tests/native-art.test.mjs`: 12 passed.
  Covers dual colors and identical items, both single-saber hands, equipment
  changes during cooldown, pause/resume, attack, UI/swim/follower/death/room
  suppression, world layers, teleports, timeout and existing combat behavior.
- `node scripts/verify-dual-saber-trails.cjs`: 32 loadout/facing cases passed,
  each active hand emitting five segments; 40 captures, no renderer errors.
  Uses the actual Game update and Renderer with a temporary test profile and
  audio muted before loading. Receipts: `test-output/dual-saber-trails/after/`.
- Art audit generated under `test-output/dual-saber-trails/art-audit/`.
  The existing energy-blade rendering path is retained.
- Scoped `git diff --check` passed. Repository-wide whitespace checks reported
  unrelated existing/concurrent changes in night enemies, sound bank and gear tests.

Source Electron launch: `npm start` from the repository root, normal profile.
The packaged `Play Wildbound.cmd` build has not been rebuilt with this fix.
Packaged desktop, hardware playtesting and the full test suite remain unverified.
