# Midnight Hunt — Felix's Arcade
The embedded 384×216 pixel-survivor cabinet is a smaller-scale Wildbound with familiar art, enemy catalogue, equipment names, grassy forest terrain, trails, pines, cyan crystals and a haunted shrine. The cabinet is one solo arcade session, not a separate installation, server, or save-modifying expedition. All assets are local.

## Source selection and license

The following public GitHub candidates were examined for code/host compatibility: ricardo-foundry/canvas-vampire-survivors (browser-native vanilla JavaScript/HTML5 Canvas, comprehensive waves/weapons/passives, gamepad, offline capable); tiny-ai-ops/Survivors-Like (vanilla JS modular smaller implementation, MIT); Amrendra-gupta/VOID-SURVIVORS (MIT, single-file arcade implementation, no runtime dependencies but endless-only and keyboard controls); skyeatsbrad/warden-vigil (vanilla Canvas summoner auto-battler, no declared source license in GitHub repository metadata, not used). Unity/Godot implementations would require a different runtime. The first candidate had the strongest modular, dependency-free mechanics fitting Wildbound's ESM runtime; no upstream sprite, sound, web UI, PWA service worker or branding was imported.

Chosen upstream: [ricardo-foundry/canvas-vampire-survivors](https://github.com/ricardo-foundry/canvas-vampire-survivors), exact commit **e616704889e57efc9c1f49098786a95c364008d3**. Actual [LICENSE at this revision](https://github.com/ricardo-foundry/canvas-vampire-survivors/blob/e616704889e57efc9c1f49098786a95c364008d3/LICENSE) states SPDX MIT, copyright (c) 2024 Survivor Game; GitHub's automatic repository metadata reports NOASSERTION, so the explicit license file was checked and retained verbatim. License is included in `docs/licenses/FELIX-ARCADE-SURVIVOR-MIT.txt` and in the runtime broadphase module comment for packaged distribution.

- `src/felix-arcade-survivor-broadphase.mjs`: directly vendors the complete MIT-licensed SpatialHash and Pool classes from [spatial-hash.js](https://github.com/ricardo-foundry/canvas-vampire-survivors/blob/e616704889e57efc9c1f49098786a95c364008d3/src/spatial-hash.js) and [pool.js](https://github.com/ricardo-foundry/canvas-vampire-survivors/blob/e616704889e57efc9c1f49098786a95c364008d3/src/pool.js), retaining documentation; unused pool reset helpers omitted. The broad phase drives bounded melee, targeting, projectiles, chain lightning, contact/separation queries; recycled pools maintain projectiles and transient effects.
- `src/felix-arcade-survivor.mjs`: adapts MIT-licensed [weapons.js](https://github.com/ricardo-foundry/canvas-vampire-survivors/blob/e616704889e57efc9c1f49098786a95c364008d3/src/weapons.js) `getDamage`, `getCooldown`, `getRange`, orbital shard count/angle scaling, `_fireProjectile` nearest-target symmetrical spread, and `_fireInstant` Set-based successive linked target selection with spatial broad phase. Original Wildbound survivor director, seeded RNG, all 13 enemy behaviors, pixel HUD, world, menu states, scores, XP, upgrades, controls abstraction and art integration were implemented for this cabinet.
- Original Alpine Spark and reinterpretations of the user's native Wildbound combat creatures: `src/felix-arcade-sprite-art.mjs` plus its local PNG atlases, authored and documented separately. They do not use upstream project or Vampire Survivors art.
- No audio is imported or generated in this module. Host owns input, timing and score persistence.

## Play
8-direction controller/keyboard/virtual joystick movement supplied by host. Weapons fire automatically. Collect turquoise/purple experience gems; rarer health tonics heal. At each level, choose among three distinct upgrades. Start with a Thorn Wand and Wayfarer Blade; acquire/up-level Warding Charms, Frost Rune, Storm Lantern, Rowan Bow; reach weapon level 5 to evolve its attack. Passive upgrades build damage, cooldown, area, movement, magnet, HP or defense. A new enemy species arrives each 40 seconds, with older threats retained and intensifying packs/rings (including the boss escort). After 8:00 survive the Beholder's mixed radial and aimed projectiles and defeat it to win; game over on zero HP. Restart is deterministic by default. Finalized run scores trigger a local host callback. Actual 13-species headless test wins in about 8:37 (actual normal rules, no state manipulation), with 2,518 kills, final level 29 and 105 HP. The same deterministic pilot now sees mean counts of roughly 40 / 31 / 49 / 41 living on-screen foes in waves 10 / 11 / 12 / 13 respectively, with a peak of 108, versus pre-balance means 7 / 10 / 14 / 10. This is observed during a normal winning run, not spawned only for screenshots. Wave 5–8 density varies with enemy speed and chosen build.

## Host contract
```js
import {createSurvivorGame} from './felix-arcade-survivor.mjs';
const game = createSurvivorGame({canvas, seed: 0x53a7d249,
  highScore: 0, onStateChange(state){ /* host UI */ },
  onHighScore(record){ /* persist locally in cabinet/world save namespace */ }});
game.update(deltaSeconds,{x:analogX,y:analogY});
game.draw();
game.start();
game.chooseUpgrade(0); // zero-based or valid choice ID
game.setPaused(true);
game.setPaused(false);
game.restart();
game.dispose();
```
Explicit title / playing / upgrade / paused / lost / won states; menus never spend game time. Canvas is 384×216 and CSS should scale it nearest-neighbor. `getState` returns isolated data, `inspect` copy-only diagnostics, `assetsReady` optional Promise. No browser globals at module import or global event listeners/RAF. The host must drive title update to animate the attract screen; pass normalized movement x/y with y positive south.

Performance: capped 176 enemies, 180 XP/health pickups (overflow XP merges to preserve pickup value), 150 projectiles, 108 effects, 25 telegraphs, 36 death animations; bounded broad phase and capped local separation. Use native cached low-res ground when OffscreenCanvas exists, small visible tile fallback otherwise. The cabinet is self-contained; no Wildbound hero inventory, HP or progression modifications.

Tests: `node --test tests/felix-arcade-survivor.test.mjs`. Includes normal-parameter observation-only deterministic joystick pilot verified through all 13 species and Beholder victory, natural idle failure, state/menu transitions, deterministic seed, delta clamp, input/direction, upgrade and caps, high score callback/restart, draw lifecycle. Native Canvas preview with actual supplied images separately rendered title, upgrade, early/mid/late gameplay. Physical cabinet/gamepad input and installed Wildbound integration are checked by the host integration task.
