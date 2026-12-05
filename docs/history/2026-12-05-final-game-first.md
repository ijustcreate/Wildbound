# Final Game first in the Expedition menu

Final Game moves from the bottom to the top of the Expedition picker, followed by Wildbound, Classic, and The Wilds. Reopening the picker highlights the saved choice. The Electron regression checks the rendered row order and follows the saved selection through the lobby board ready check. Its simulated Back inputs use the current right-face button on Xbox and Switch.

Desktop build `1.2.312` was packaged from the modified `Wildbound_worlds` checkout at `bbfb9f783e6b0df790e82644dd0acf1288bdbfc5`. The `Wildbound Worlds (1.2.312)` desktop shortcut uses the normal save profile and targets `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.312\Wildbound-win32-x64"`.

All 76 muted Electron checks passed against source and the package. The picker was reviewed at 1350 × 980 and 700 × 480. The packaged executable booted to the lobby in a muted test profile. The manifest, executable version, changed file hashes, and shortcut target matched. Controller input was simulated.
