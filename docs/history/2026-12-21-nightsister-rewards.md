# Nightsister quest rewards only

BUG-01068. Modified source on `Wildbound_worlds`, based on
`a4561b1d2da885ef2d025831ace0fffbaa6617e3`. No commit, push, package or
shortcut changes. Source Electron uses `npm start` from the repository root
with the normal profile. `Play Wildbound.cmd` still launches its existing
packaged build; this change requires a rebuild to appear there.

The legacy wardrobe dialogue derived free gifts from NPC outfits. Mother
Talzin additionally offered the Trooper and Spirit sets. Removed those gift
choices and their claim handler. Rewards remain the five Ventress lesson
pieces, Old Acolyte Saber, temple forge and the separate ward lantern quest
reward. NPC outfits and previously owned gear remain intact. Existing forge
navigation changes in the dirty checkout were preserved.

Review checked every resident before and after shrine completion, including
the Spirit's earlier trail appearance. The correction removes the obsolete
claim handler as well as the visible offers. The second review checked stale
actions, owned gear preservation and the complete lesson progression.

Validation: all 29 tests in `tests/reedwatch.test.mjs` and
`tests/saber-forge.test.mjs` passed. The focused native walkthrough passed
with no renderer errors and muted audio, using an isolated temporary profile.
Run in PowerShell with `$env:REEDWATCH_REWARDS_ONLY='1'; node scripts/verify-reedwatch.cjs`.
Receipt: `test-output/reedwatch/rewards/report.json`. It checks real dialogue
panels, rejected outfit claims, all five lessons, the acolyte saber, ward
lantern and temple entry. `git diff --check` passed.

The broader Reedwatch walkthrough stopped at its camp-chest interaction check
before reaching rewards; that unrelated check remains unresolved. Full-suite,
physical controller and packaged-build verification were not performed.
