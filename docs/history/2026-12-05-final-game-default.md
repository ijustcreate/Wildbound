# Final Game selected on the first open

The Expedition picker selects and focuses Final Game when the party has yet to choose a mode. Reopening it highlights the party's saved choice, including Classic and Wildbound. OK and the labeled B button save the selection and close the picker. The lobby game board opens the party ready check and starts the expedition when everyone has confirmed and the countdown finishes.

Build `1.2.313` was packaged from the modified `Wildbound_worlds` checkout at `bbfb9f783e6b0df790e82644dd0acf1288bdbfc5`. The `Wildbound Worlds (1.2.313)` desktop shortcut uses the normal save profile and targets `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.313\Wildbound-win32-x64"`.

All 43 focused tests and 79 muted Electron checks passed, with the Electron checks run against source and the package. The first-open selection was reviewed at 1350 × 980 and 700 × 480. The packaged executable booted to the lobby in a muted test profile, and the manifest, executable version, changed file hashes, and shortcut target matched. Controller inputs were simulated.
