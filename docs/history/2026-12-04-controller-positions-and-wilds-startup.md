# Controller input and Wilds Homestead startup

The Windows Bluetooth stack received live Switch Pro input while the original desktop session exposed only its Xbox controller. The Electron desktop now uses a separate SDL Nintendo reader for an official Switch Pro. The renderer combines those snapshots with Chromium gamepads and drops the duplicate Pro Controller entry. Controller ownership still uses the existing claim and reconnect flow. Both physical controllers later joined and moved in the same focused source test window. The shipped Windows reader path was exercised separately from that mixed co-op session.

Face positions use the Xbox layout across gameplay and menus. Bottom confirms, right goes back, and prompts show the labels on each player's device. The creator puts mouse Back beside the help line outside D-pad navigation. Create & join fills the primary action row.

The two-player Wilds Homestead cold profile reproduced a 13.0-second game-thread frame. The simulation spent 12.5 seconds in that frame, dominated by distant Brinebell resident route searches. Resident and flock route updates now require an explorer near Brinebell or near a resident on an authored route. Fleece elapsed time, boats, fiddle playback, and the lost-sheep follow timer continue independently. A spatial index narrows routine Brinebell collision queries while custom placement queries keep live geometry.

Build 1.2.303 is a normal-profile desktop package from modified `Wildbound_worlds` at `bbfb9f783e6b0df790e82644dd0acf1288bdbfc5`. Its executable is `dist/1.2.303/Wildbound-win32-x64/Wildbound.exe`. The numbered shortcut points to the checkout's `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.303\Wildbound-win32-x64"`. The source hardware investigation used an isolated test profile.

The final focused suite passed 97 tests. Muted Electron covered controller cards and settings ownership, ready badges, and two-player creator navigation. The whole-repository test run was stopped after stale creator expectations surfaced. Those focused tests were corrected and rerun. The profiling window measures game-thread CPU time without player save I/O and does not measure display FPS.

The matching packaged Homestead comparison used two nearby players, one camera, a 1522 × 754 canvas, Electron 41.10.7, and 120 samples per run. The largest cold CPU frame decreased from 13,012 ms in 1.2.302 to 608 ms in 1.2.303, and the largest cold simulation step decreased from 12,501 ms to 74 ms. Warm CPU frame p95 was 34 ms and 29 ms, respectively. Reports are under `test-output/controller-hardware/wilds-house-2p-*.json`.

The final executable booted to the lobby without renderer errors. Thirteen changed runtime files matched the checkout byte for byte. The numbered shortcut and launcher selected 1.2.303. The final package passed 16 creator assertions for Xbox and Switch button prompts, D-pad navigation, controller Back, and mouse Back.

The optional creator stress check detected horizontal overflow in the hair carousel at a 602 × 431 viewport, below the game's normal minimum window size. The same check passed at 1282 × 818 and 782 × 602. The full repository suite remains unverified.
