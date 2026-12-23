# 2026-12-22 - Lightsaber physical scenery contact

User request: lightsabers should also do physical damage to environmental objects.

Base: exact desktop Alpha198 source. The grass-hit short circuit previously skipped tree/rock harvest when the same swing ignited a neighboring grass tuft. Charged sword dashes intentionally used living-target contact only; a saber now gets one ordinary forward physical environment strike at its terminal swipe, even where a wall blocks movement. A saber also cuts the Overlook hedges immediately instead of using only their delayed fire branch; the ordinary torch-only behavior remains. The existing structural section selector uses actual saber swing damage/giant scaling instead of the low fixed ordinary sword damage. Standard sword impacts remain unchanged. Tree/rock harvest no longer interrupts the saber slash with a mining/woodcut pose; protected scenery and intervening walls are excluded. Existing heat, ice and burn behavior remain separate.

Scope: src/core.mjs, src/energy-blade.mjs, src/environment.mjs, src/sword-feel.mjs, src/overlook-maze.mjs, src/structure-destruction.mjs, src/expansion.mjs. No per-frame damage scans added. The existing geometry selectors and development overlay record the selected structure/hedge and actual saber scenery contact; the dash endpoint uses the actual forward harvest/structure tests once, not extra enemy hits.

Verification:
- tests/lightsaber-environment.test.mjs: six targeted cases including all 17 energy blade IDs in both held slots, actual press/release, ordinary and charged damage, dual blades, invulnerable scenery/window, behind and blocked targets, idle/retracted blades, heat separation, giant scale, immediate physical hedge damage, and dense grass plus tree in one swing.
- Adjacent source regressions 52 passes (energy blade, heat, ordinary sword, giant combat, section destruction).
- scripts/verify-lightsaber-environment.cjs: 13/13 hidden, muted Electron actual Wilds checks without renderer errors. Real authored homestead wall: normal orange blade 36 damage, charge terminal swing 55 damage, no idle repeated damage. Real renderer-loaded snow tree plus grass: 37.4 physical harvest and grass scorched, no gather pose; damage overlay confirmed the selected scenery contact.
- Native verification was performed in disposable profiles and did not change the user's saves. Physical playtest still pending. No independent build or web publish; integrated into the ice update by the release coordinator.

