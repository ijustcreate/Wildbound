# Final Game expedition picker

Final Game is available as soon as the Expedition menu opens. It uses the same parchment button and selected checkmark as the other modes. Its 32-pixel crest depicts the Homestead board with a gold pawn, drawn in `src/expedition-menu.mjs`.

Choose a mode, then select OK or press controller B to save it and close the picker. Interact with the lobby game board to open the party ready check. The board starts the selected mode after everyone confirms and the countdown finishes.

The numbered desktop package is `dist/1.2.300/Wildbound-win32-x64/Wildbound.exe`, built from modified source at `bbfb9f783e6b0df790e82644dd0acf1288bdbfc5` on `Wildbound_worlds`. The `Wildbound Worlds (1.2.300)` desktop shortcut targets `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.300\Wildbound-win32-x64"` and uses the normal save profile.

Verification covered 43 focused tests, 69 muted Electron checks each from source and the package, compact and desktop layout review, and a muted boot of the packaged executable. The executable version, manifest, changed runtime file hashes, and shortcut target matched. The full suite was stopped in favor of focused verification. Controller input was simulated.
