# Bubble Burrow — Felix's Arcade

An original six-stage, side-view platform puzzle/action game inside the Wildbound cabinet. Use Alpine Spark pixels from Wildbound's existing native atlas, trap enemies in bubbles, leap across hand-designed ledges, touch bubbles to pop them and recover fruit. Every stage has different layout/palette/enemy composition, ending in Pearlkeeper, a shielded beholder. Four initial lives, extra life at each 5,000 points up to five, 150-point basic pops, chain multiplier, fruit and end-stage bonuses, best score retained on restart by the cabinet.

## Open-source basis
Selected Francesco Cottone's Rogue Rogue after searching GitHub for source-available single-screen bubble platformers. It is specifically the desired genre, in vanilla JavaScript, and has an explicit MIT license. Pinned revision:
https://github.com/kesiev/roguerogue/tree/57288064b08bb7a3ca2d9c49f3909d885c7bef0b

Source code adapted:
- js/game/functions.js: manageBullet, applyVerticalWarp, fixXSprite, killEnemy, and fireBullet small-projectile / wall / timer transition, bounded release coordinates and vertical warp.
- js/game/entities/attacks/bubbles.js: large-bubble buoyancy, lifetime and spawn grace, horizontal movement against overhead obstacles with direction flip, enemy release, pop and bonus-chain transition.
- js/game/entities/player.js: held-jump collision on the bottom of the player and temporary bubble grace/popping.

The exact state/branching patterns are translated into a host-clocked canvas module with fixed small substeps, original Wildbound one-way platform geometry, seven native creatures, original stage layouts, four lives, score, fruit, boss armor, button mappings and art. The MIT notice is included verbatim in the source file and docs/licenses/FELIX-ARCADE-BUBBLE-BURROW-MIT.txt. The original repository includes separately attributed art/font/music; none of those assets are incorporated or redistributed. No external sounds, songs, fonts, images or branding. Existing Wildbound Alpine Spark sprite and tile atlas reused through native arcade sprite loader; original bubble effects, cave geometry and title typography authored in module.

## Cabinet integration
createBubbleBurrowGame({canvas,seed,highScore,onStateChange,assets?}) returns getState, start, restart, setPaused, update(dt,input), draw, dispose, inspect, assetsReady. Local 384×216 canvas, host poll and clock only, no RAF/listeners/persistence/network API. Input vector:
- x held: left/right movement, deadzone .18.
- A/action or fire (held): blow bubbles, 200ms cooldown. Up/down with A aims vertically.
- X/secondary edge or y negative (up) edge: full jump. A brief deck-button pulse produces a full arc, not a tiny hop.
- Hold X and land on a floating bubble to bounce, release X and touch it to pop.
- Bottom gaps and side lanes wrap. Bubbles can rise along ceilings and move around ledges. Projectile has .34s travel, grace .20s; captive lifetime 14s then releases angry. If slow to clear, foes become angry after 42 seconds.
- Start, pause, resume, restart and exit handled by cabinet host; update does not start a run automatically.
- Four starting lives, max five; stage clear after all *captive* enemies are actually popped (not just trapped); 2-second fruit window between rounds. Full six-stage win, last boss armor requires successive real bubble strikes before trap.

## Verification
Run node --test tests/felix-arcade-bubble-burrow.test.mjs. Eight focused tests, including real input-only full six-stage victories in deterministic seeds 12 and 42, shielded final boss armored/trapped/popped, chains and fruit, live bubble bounce, horizontal wrap, complete jump pulse, vertical and held fire, finite bubble pool, capture/expiry/angry return, life-loss/gameover, pause/restart, high score and defensive inspection. Seed 12 won in 72.8 simulated seconds with 23,410 points, five lives (extra-life bonuses earned). Test uses no internal state mutation. Under screenshots use existing exact Wildbound Alpine Spark native atlas and terrain, not fallback art. Captures: title, every original stage, actual captive creature, boss trap, pause, win, loss. Native rendering inspected, owner input routing and physical controller testing belong to cabinet integration.
