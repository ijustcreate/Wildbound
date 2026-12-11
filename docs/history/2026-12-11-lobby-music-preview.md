# Lobby music preview overlap

User reported layered music when opening a menu in the lobby. The soundtrack picker retained the adaptive soundtrack at 15% underneath its preview. Preview playback now immediately silences all adaptive media outputs while preserving their timelines; closing the picker restores the background song.

The expedition chooser itself did not reproduce overlapping playback: opening it and selecting Classic Ice retained a single audible lobby media element. This is a verified fix for soundtrack previews, not confirmation that every instance of the reported expedition-menu symptom has the same cause.

Validation: 22 focused audio tests passed, app.mjs syntax check passed, and scripts/verify-lobby-music.cjs passed 11 real Electron checks with the window muted before loading. The isolated test profile exercised lobby playback, expedition opening/map selection, three preview selections, and closing settings. Output: test-output/lobby-music/report.json. Verification inspected live media playback/volume, not human listening or physical controllers.

Source checkout: Wildbound_worlds at bbfb9f783e6b0df790e82644dd0acf1288bdbfc5 with pre-existing uncommitted work preserved. No commit, push, or desktop package created. Existing packaged builds and normal save profile are unchanged; this fix requires a future numbered rebuild to appear in the packaged launcher.
