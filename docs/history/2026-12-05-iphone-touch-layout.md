# iPhone touch layout and zoom

In iPhone Safari and when launched from the Home Screen, repeated taps could magnify the game and leave parts of the HUD outside the visible area. The packaged web entry fixes the viewport scale, and touch elements prevent native zoom gestures while keeping scrollable menus and individual gameplay taps usable.

The round Adventure actions and movement stick sit inward from the screen edges. Pause and Board share the upper-right row. The normal expedition's day meter and minimap sit below that row, with space reserved above the action buttons. Portrait moves the Field Kit and journal below the stick. The explorer portrait opens the Pack, with potions available there. Edit is hidden during touch play.

Web build 1.2.336 was produced from clean source commit `2f884af4b5426829ff1c1fcb74a4c2ee3159685c` and uses the current web save profile in browser storage. The numbered release is [Wildbound 1.2.336](https://ijustcreate.github.io/Wildbound/releases/1.2.336/). The Windows test shortcut opens that numbered URL.

Package verification used iPhone-sized WebKit in portrait and landscape with simulated Home Screen mode, plus focused gamepad and minimap unit tests. It exercised rapid Jump taps at scale 1, cancellation of Safari gesture events, the standalone icon, the HUD shortcuts, and solo and mixed touch/controller joining. Retest on a physical iPhone and paired controller remains open.
