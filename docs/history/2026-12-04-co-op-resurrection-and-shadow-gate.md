# Co-op resurrection, fallen-player cameras, and Shadow Realm travel

A living explorer can hold the physical top face button for three continuous seconds near a fallen teammate. The keyboard uses E. The nearest eligible corpse belongs to one helper's hold at a time, and release or separation resets progress. A completed rescue restores full health, grants three seconds of protection, plays the purple version of the level-up light, and deals 20 base damage with a short push to nearby hostile actors. The wave stays on the corpse's floor and respects collision. Quick Rescue now extends reach instead of bypassing the three-second hold.

Camera owners come from the living party. Fallen bodies remain visible in the world, but they no longer affect camera fit, group distance notices, room windows, or split layout. If everyone is down the camera has a single fallback anchor.

The Shadow Realm gate resolves before generic ground interaction. Nearby explorers on foot can cross without moving or waiting for a rider or corpse elsewhere. Entry and exit preserve separate expedition layers. Portal art now draws after the ground track pass, so footprints sit behind it.

Golden Spiral is the default on new numbered Desktop shortcuts and executables even before the alpha title threshold. Regenerating a shortcut preserves a valid per-build icon choice from the picker.

Muted source Electron verified the Xbox input position, a continuous rescue on a native pirate deck, full max HP, the full protection interval at completion, deck damage and push, survivor-only camera framing, Shadow Realm entry and exit, and the actual canvas ordering of tracks and portal. Focused unit tests also cover resetting or extending the hold, floor isolation, and keyboard/network input acceptance. The wider suite had one Brinebell supply fixture that also fails in 1.2.303 and two boarding-fixture failures alongside separate changes to plank and rail boarding. The original checkout changes were preserved.

Desktop build 1.2.304 was packaged from modified Wildbound_worlds at bbfb9f783e6b0df790e82644dd0acf1288bdbfc5. Its executable is dist/1.2.304/Wildbound-win32-x64/Wildbound.exe. The normal-profile shortcut targets Play Wildbound.cmd with -BuildDirectory "dist\1.2.304\Wildbound-win32-x64" and uses the packaged Golden Spiral icon. The exact executable booted without renderer errors and 18 runtime and icon hashes matched. The final focused Node run passed 39 tests.

All 11 muted Electron checks also passed against the packaged 1.2.304 resources. The ship-deck input used a simulated controller and the app's normal input mapper. Screenshots and the local check report are under test-output/controller-hardware/resurrection-electron.
