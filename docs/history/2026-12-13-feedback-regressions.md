# December 13 regression pass · BUG-00005 through BUG-00025

The 21 original failures from [desktop feedback](2026-12-13-desktop-feedback.md) were entered separately and reproduced together on the modified Wildbound_worlds checkout at 39f32ce2. The 17 original test files gave 139 passes and 21 failures before changes. The local catalogue contains the per-record results. No catalogue contents or test profiles are part of the source.

## Runtime fixes

- BUG-00008. The cloak and waistcoat used a half-pixel clasp on integer inventory tiles. Added a whole-pixel clasp to the icons only. The full inventory scan then exposed two collisions. Preserve the Reedwatch ward lantern ID until its green renderer runs and give the broom speed potion a mint bottle with speed streaks. Compared 24px tiles and 5x nearest-neighbor captures using muted Electron.
- BUG-00020. Give baby spiders scuttling movement and eggs a stationary lookout routine. The egg hatch test separately exercises player proximity.
- BUG-00022. Match the alternate victory chest navigation step to the rendered column count. The ordinary storage path and renderer already used eight. The old test assumed six.
- BUG-00023. The Garden Villa route switched waypoints before reaching wall clearance, leaving a lion pinned against the outer corner. Finish the fine-grid approach before turning. Preserve the separate Scooby and coarse-grid tolerances.

## Regression coverage

- BUG-00005, 12, 13 and 21. The old recording contexts lacked the cape's translation and scale operations. The Hunter's human head tile has quarter-pixel spans and a moving origin. Preserve half-pixel checks for the other night creatures. No rig data or character designs changed.
- BUG-00006. Check the existing compact cut spark and its duration and size, separate from guard and wall responses.
- BUG-00007. Exercise the wolf and Scooby separately with the owl. Their shared summon slot had produced a null participant. Verify each party's balcony timing and saved footing.
- BUG-00009, 10, 11, 16 and 25. Check one named reward per player, a live Hunter departure, ammunition and the configured skeleton threat tier. The prior expected payouts disagreed with the December reward rules. No drop rates changed.
- BUG-00014 and 17. Exercise a single charm slot, temporary ghost expiry and the equipped dagger tiger's retaliation and dismissal.
- BUG-00015. Check egg dormancy at a distance as well as hatching near the nest after reload.
- BUG-00018, 19 and 24. Verify shallow water under station paving, a route around solid fixtures and the approach normal of the north door. Check all seven intended Cemetery props after removal of its owl crate. Derive the Villa table edge from its current footprint.

## Electron checks

Run the local Electron binary with scripts/verify-feedback-regressions.cjs --mute-audio --disable-gpu. The isolated test checked 112 nonempty canvas samples across eight directions and three characters. It measured victory chest columns, row transitions and panel bounds at 1280×800, 900×640 and 392×844. A premature resize capture was corrected by waiting for layout. No physical gamepad check.

## Final results

The full Node run passed 3,134 of 3,134 tests with zero skipped, cancelled or pending. The count includes two new desktop catalogue checks and separate balcony cases for two summoned companions. All 21 issue records are ready for user testing.

During verification a separate release committed the changes at 2d01cb2e960de2c6227fb8cba0bb9d9606e6d5ce and produced desktop alphav0.43 with the modified-source flag. Stopped the duplicate local packaging pass before version reservation. Compared the five runtime modules listed above and the Electron check script byte for byte with dist/alphav0.43/Wildbound-win32-x64/resources/app. The muted rendering and victory panel checks passed on those packaged resources. Verified the executable product name, manifest and normal-profile shortcut Wildbound (alphav0.43).lnk targeting Play Wildbound.cmd -BuildDirectory "dist\alphav0.43\Wildbound-win32-x64". No physical controller playtest or web deployment by this task.
