# Illustrated dice tray chooser

The lobby dice menu now uses the room's native `drawLobbyDiceTray` artwork for its one-die and two-dice choices, with green felt choice surfaces, stepped timber borders and a selected checkmark. The shared Camp theme excludes this panel so it does not replace the pixel palette with parchment buttons. Selection and Close retain their existing behavior.

Verified in an isolated, audio-muted source Electron session using `scripts/verify-dice-tray.cjs`: desktop 960×720, portrait 390×844 and small 640×480 layouts fit without panel overflow; both dice settings update and close the chooser, reopening marks the saved selection, and Close works. Before/after captures are in ignored `test-output/dice-tray/`; final portrait artwork was visually inspected. Syntax and CRLF-aware diff checks passed. Physical controller and iPhone Safari testing were not performed.

Checkout: `Wildbound_worlds`, base commit `bbfb9f783e6b0df790e82644dd0acf1288bdbfc5`, with substantial pre-existing local changes preserved. No package, version allocation, deployment, commit or shortcut change was made. Verification uses a temporary isolated profile, not the player's normal save profile.
