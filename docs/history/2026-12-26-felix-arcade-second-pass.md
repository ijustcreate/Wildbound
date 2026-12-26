# Felix’s Arcade second pass

Baseline: public source f088c80875b68eecc9c730e56d24952f873b5519 (Web Alpha267), on an isolated checkout. Review native game entry before packaging. Desktop Alpha268 contains separately merged local features; do not overwrite its dirty release stage or the user's original checkout.

## Gameplay and art
- Midnight Hunt: five region looks, four collectible sigils and defensive dash; 13 existing waves retained.
- Star Runner: six sector-specific backdrops/formations, defensive pulse, better attack telegraphs.
- Crystal Stack: five geological depths, rotation and wall-kick refinements, T-spins, prism chains, drop trail/lock feedback.
- Air Hockey: three CPU difficulty presets, banks and spin, improved table, preserved simultaneous touch and 2P controller ownership.
- Ironwood Siege: four parallax stages, breakable loot caches, evasion counter, combo bonuses, third boss phase.
- Underhold: three dungeon campaign layouts, distinct invasion roles, guard rally commands, connected room benefits.
- Burrow Blitz: material/stage daylighting, buried collectible ore, pump/shock feedback, reserve-charge refill.
- Bubble Burrow: six stage wind/terrain variants, drop-through, telegraphed boss lunge, bubble capture timer.
- Frog Crossing: three route profiles with lane spacing, directional frog, visible hop landing/road collision, firefly bonus nest.
- Wilds Duel: three stages, directional dash, precision parry, larger native fighters, independent versus scores.
- Wildbound Rally: all 13 cars across three courses, surface effects, slipstream/drift boosts, chase camera, checkpoint feedback.
- Prize Claw: precision aim, material-dependent grip, improved 3D controls and depth/target feedback; world-owned item stock and payout remain authoritative.
- Physical arcade: 11 individually themed eight-direction cabinets, retro room trim, arcade carpeting, slate board, readable ranking detail modal on interaction.

## Persistence and scope
Local device storage, keyed by Wildbound character profile ID, separated by game. Offline; no new account service or cross-device sync. A guest gets a named device slot rather than inheriting a signed-in character. Save on active intervals (five seconds), pause, upgrade, exit/page hide; validated engine snapshots restore deterministically. Resume or intentionally start a new run. Independent score-race boards save their respective owners; a shared live 2P competitive match does not overwrite solo progress. Named duel/hockey outcomes are individually ranked. Air Hockey persists solo matches; Prize Claw stores owner aiming/settings and authoritative expedition stock, never in-flight duplicate payouts. Legacy unowned v1 scores appear as “Legacy” on the chalkboard without assuming the current character earned them.

The local physical board lists 12 top marks and opens a scrollable chalk-style board with per-title rankings. Scores and progress remain on the local installation/browser. No production writes or save migration occurred during QA.

## Checks
- 149 focused arcade tests (including world controls) passed; 230 actual Chromium desktop-sized and iPhone portrait-sized test-fixture checks exercised new saves/reload, account isolation, guest-owned score races, real cabinet geometry, actual game modes.
- Real Wildbound entry: lobby → Floo → each upright machine → Air Hockey → chalkboard → restored normal explorer movement. 62/62 checks across 390×844 and 1280×720; actual game source boot and no renderer exceptions. Final room-only art/board polish passed 104/104 responsive and controller checks across desktop, phone portrait and landscape, plus four real touch runs and split-pane checks.
- Automated audio was muted and audio fetches blocked. Browser environment is Chromium, not physical iOS Safari or a Windows Electron package. Windows laptop unavailable during cloud review; no package number reserved and no push/deployment made. See individual handoffs for engine-level benchmark, screenshots, source-specific progression tests and limits.
