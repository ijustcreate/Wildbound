# Crystal Stack — Felix's Arcade
Original game-within-a-game, host-owned control clock. A mineral-quarry, falling-block cabinet; 100-line arcade challenge, 10×20 field, clear completed rows and progress in depth. All renderer art, crystal palette, typography, title and visual effects created for Wildbound. No imported images, soundtrack or trademarks.

## Source provenance and selection
The user requested established open-source baselines on GitHub/Reddit. Selected **Jake Gordon's JavaScript Tetris** because it is a long-established (~736 stars at review), dependency-free and easy-to-embed JavaScript/Canvas implementation, with an explicit MIT LICENSE in the repository. Compared with other featureful but compact/minified or recent browser examples, its small, readable bitmask kernel is preferable for Wildbound's host-managed cabinet and deterministic tests.
- [Repository](https://github.com/jakesgordon/javascript-tetris)
- [Pinned source: e5c0c42f7dac0f3514a55eff656c6e22e95d68ed](https://github.com/jakesgordon/javascript-tetris/blob/e5c0c42f7dac0f3514a55eff656c6e22e95d68ed/index.html)
- [Pinned MIT license](https://github.com/jakesgordon/javascript-tetris/blob/e5c0c42f7dac0f3514a55eff656c6e22e95d68ed/LICENSE)

Adapted actual 16-bit orientation masks, eachblock iteration, occupied collision checking, drop/lock placement and gravity-preserving line removal. The same bitmask traversal drives player collision, ghost, next/hold previews and the renderer. Replaced upstream randomizer, page/DOM inputs, loop, scoreboard, dimensions, timing and graphics with deterministic seven-bag, host-tick gameplay, bounded wall kicks and lock timer, original mineral art, hold/preview/drops/combos, line shatter FX, no independent clock or listeners. The entire MIT notice is included verbatim in the source module header and separately at docs/licenses/FELIX-ARCADE-CRYSTAL-STACK-MIT.txt. No other upstream files/assets are shipped.

## Cabinet interface
createCrystalStackGame({canvas,seed,highScore,onStateChange}); optional rules.targetLines for testing. getState(), start(), restart(), setPaused(boolean), update(dt,input), draw(), dispose(), inspect() (defensive copies), assetsReady (resolved immediately).

| Input | Function |
| --- | --- |
| x < -.45 or > .45 held | left/right, immediate then 150ms delayed auto shift / 45ms repeat |
| y > .48 held | soft drop +1 point per cell |
| y < -.55 rising edge | hard drop +2 points per cell; one per release |
| action rising edge / A | clockwise rotation |
| secondary rising edge / X | hold or swap, once per placed piece |
| fire rising edge, optional | counterclockwise rotation; ignored if action also pressed |
| host Start / Pause | start from menu, pause/resume, restart at game over |

Host provides this vector and buttons every tick or explicit release-separated pulses. No game-level listeners/storage/RAF. getState exposes mode title/playing/paused/lost/won, score, highScore, current level/lines/pieces, best/wave-independent metadata, hold/next previews. High score owner/persistence and exit are host responsibilities. Full 100 line target, advancing level every 10 lines, gravity from .82s to .055s maximum speed, .42s grounded lock delay limited to 12 movement resets, 145ms row-clear flash, combo and four-row clear bonuses.

## Tests
node --test tests/felix-arcade-crystal-stack.test.mjs (10 focused tests): real input-only AI completes all 100 lines and levels, no board write hooks; winning/losing, line collapse, scoring, fair bag, hard/soft drop, rotation and held repeat/edges, hold swap limits, collision, wall kicks, lock delay, pauses, restart, high score retention, and defensive diagnostics. Native @napi-rs/canvas captures in review/ demonstrate start, gameplay, line-clear, pause, win and loss (review wins via short test target). No physical controller or iPhone test performed here; cabinet host integration separately tested.
