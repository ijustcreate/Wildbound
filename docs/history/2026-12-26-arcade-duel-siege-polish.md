# Felix's Arcade: Wilds Duel and Ironwood Siege refinement

Based on public Alpha 267 source. No imported proprietary graphics or audio: both continue to use the existing original Alpine Spark atlas and code-drawn pixel scenery. Desktop-only reference collection is unavailable in this cloud checkout.

## Wilds Duel
- All five original fighters, independent controls, CPU and true two-player versus remain. Larger game sprites (4× native pixel grid) emphasize the fighting perspective while selection uses the prior smaller previews.
- Three genuinely different locations rotate on completed rounds: vaulted Hollow Archive, sunset Ironwood Courtyard and crystal-studded Moonlit Ruins. Tiled perspective floors, distinct scenery detail, foreground anchoring, lit torches, and restrained contrast distinguish them.
- Double-tap direction for a quick dash, short-window precise guard for a zero-chip parry and energy refund, werewolf pounce travels in the attack direction, guard arc and attack-kind shapes, afterimages and hit labels. Existing directional attack/guard/jump/low/uppercut inputs remain.
- Both real players earn separate damage, round and winning bonuses; CPU not ranked. Model exposes playerScores, winner, wins, arena and arenaName.
- Versioned save includes exact runtime, PRNG, combat and selection; mismatched participant counts or invalid stage/shape are rejected. The host is responsible for when and where to persist, and does not save shared active human-versus as a solo session.

## Ironwood Siege
- Four stages, eight waves and all 22 enemies remain. Bramble Road now has a distinctive old tree, Ruined Crossing a broken aqueduct and water, Roots of Night glowing mushrooms and roots, Ironwood Keep masonry, fortified gates, standards and torches. Stage-specific track stones/edge treatment preserve readable lanes. Four directions/diagonals use actual native clips.
- Each stage has two breakable caches (wood crate, pottery, root bud or rune chest), rewarding stamina or a health tonic. Attacks use the same lane collision and per-swing hit tracking; caches never block travel. Successive hits earn a chain bonus; well-timed dodge against an attack restores stamina and grants the next A a heavy counter swing. Boss has third rage phase with telegraphed rush to player target, prior rage volleys retained.
- Versioned save serializes live run including stage/hp/actors, broken caches and pickups, RNG, hit ID Set, camera, action buffers and FX; invalid stage/array/range fails without applying.

## Verification
- 16/16 Node tests across both games, including full 4-stage / 22-enemy siege win and rage, lost run, locked gates, independent 2P winner, CPU match win, draw/rematch, deterministic replay, exact JSON-save continuation and stage rotation, double-tap dash, player 2 scores, item cache, and invalid-save rejection.
- Existing CPU pilot won best-of-three 2–1 rather than earlier 2–0; test now asserts actual match win without assuming exact sweep. Human 2P pilot still wins both rounds against idle P1.
- Actual native atlas rendered with a 384×216 Canvas implementation (@napi-rs/canvas) at original and nearest-neighbor enlargement. First comparison identified small fighter scale, repeated tree silhouettes, floating near pine sprites, flat landmark material planes; refinement increased actor scale, grounded trees, added stage-specific landscape and pixel material accents. Final seven stage views inspected; stage camera states for visual-only comparisons were staged via snapshot import. Functional progression tested through regular simulation.
- Muted headless Chromium via available packaged test executable loaded original and updated modules over localhost, loaded both actual sprite atlases, drew all seven stage fixtures, then drew 500 frames each with directional movement and attack inputs; zero page errors. Final browser before/after and action captures reviewed. No hardware/iOS/Electron claim; parent integrator will test the shared host entry path and persistence.
