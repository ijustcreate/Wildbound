# Maple Court destruction — BUG-00047

Neighbor cottages used static blockers outside the house damage index. Each expedition now has its own wall, glass and furniture sections using the shared damage and collision rules. Damaged walls trigger the interior view. The doorway remains open for visits. Only damage records persist in finalGame.courtDamage.

44 Node tests passed across homestead-board, structure-destruction, house-vehicles and wild-homestead. Muted isolated source Electron passed 96 checks via node scripts/verify-wilds-board.cjs --final --court, including walking through a rear wall after ten melee hits. Reviewed court-breach.png. No full suite, hardware controller or package test.

Modified Wildbound_worlds source at 2d01cb2e. Run npm start from the repository root for normal-profile source Electron. Play Wildbound.cmd and the packaged game remain unchanged.
