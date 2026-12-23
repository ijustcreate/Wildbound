# Enemy ice-water recovery (Alpha202 integration)

Hostile ground creatures that fall into a melted Wilds ice cell now react according to their natural capabilities. Swimmers move using native collision and bounded locally cached escape selection, favoring a nearby player-side shore when appropriate; they resume ordinary combat/leash logic on dry ground or stable ice. Aquatic, spectral and flying actors retain their normal locomotion. Non-swimmers visibly sink and drown over 2.8 seconds with ordinary defeated-enemy loot and spawn accounting, without awarding ritual kills. Charmed/controlled/allied units and scripted bosses remain under their existing systems. Ice holes beneath platforms hide submerged actors; shallow pools and solid ice do not initiate drowning. Transient stale save state does not cause drowning on dry ground.

## Verification
- 27 tests passed: enemy-ice-water, railway-ice-cover, ice-thermal, wild-biome-spawns.
- Native Electron actual Wilds entry, disposable profile, actual game updates and renderer: 12 checks passed, no renderer errors. Real 49-cell thaw; wolf begins swimming, exits and attacks (3 hits); skeleton begins sinking, progressively lowers its render position, drowns, drops loot once and settles defeat records without ritual credit; bat remains flying.
- Audit script: scripts/verify-enemy-ice-water.cjs. Four source screenshots and report saved under test-output/enemy-ice-water/source.
- No actual device FPS claim. Escape scans occur only for affected swimmers and are bounded; stable dry enemies do not scan.
