# Wildbound sound effects

These sound libraries are CC0. Music is separate and is not covered by these licenses.

- Kenney RPG Audio: https://kenney.nl/assets/rpg-audio
- Kenney Impact Sounds: https://kenney.nl/assets/impact-sounds
- Kenney Interface Sounds: https://kenney.nl/assets/interface-sounds
- Ogrebane Monster Sound Effects: https://opengameart.org/content/monster-sound-effects-pack
- Darsycho Monster Snarls: https://opengameart.org/content/monster-snarls
- AntumDeluge Monkey Sounds: https://opengameart.org/content/monkey-sounds
- fvcalderan Tiny Creatures: https://opengameart.org/content/tiny-creatures-sounds
- Luke.RUSTLTD Wind1: https://opengameart.org/content/wind1
- OveMelaa Rain: https://opengameart.org/content/rain-ambient-not-loopable-2-versions-available
- LokiF Swamp Environment Audio (swamp loop): https://opengameart.org/content/swamp-environment-audio
- JaggedStone Loopable Dungeon Ambience: https://opengameart.org/content/loopable-dungeon-ambience
- jasinski / qubodup Beach Ocean Waves (two loops): https://opengameart.org/content/beach-ocean-waves
- SFXMint AI-generated CC0 ambience: Desert Wind 06, Steady Winter Blizzard Wind 04, Quiet Interior Room Tone 54, Night Ambience 01, and Cold Drafty Whisper-Like Wind 38: https://sfxmint.com/license
- rubberduck, 80 CC0 RPG SFX (23 selected clips under `oga-rpg/`): https://opengameart.org/content/80-cc0-rpg-sfx

License: https://creativecommons.org/publicdomain/zero/1.0/

Original files are retained. Runtime processing normalizes peaks, varies pitch, fades and trims long calls, and applies stereo positioning and distance attenuation. Creature voices use pitch-treated monster recordings; they are not authentic recordings of every species. Monkey recordings are voice imitations. Rain and wind loops crossfade their endpoints. Extra source variants are retained for editing.

## Surface footsteps

The three variants per surface in `footsteps/` are CC0 recordings edited into individual steps. The edits isolate each impact, filter rumble, apply short fades and balance peaks for mono Ogg Vorbis playback.

- ryansitz recorded the `water-*` samples. [Wading in Shallow Water](https://freesound.org/people/ryansitz/sounds/342932/)
- Vrymaa recorded the `mud-*` samples. [Footsteps Mud - Walk & run](https://freesound.org/people/Vrymaa/sounds/770097/)
- Fantozzi recorded the `sand-*` samples. qubodup sliced and submitted the upstream clips. [Fantozzi's Footsteps (Grass/Sand & Stone)](https://opengameart.org/content/fantozzis-footsteps-grasssand-stone)
- Ismode recorded the `dirt-*` samples. [Footsteps on the Dirt](https://freesound.org/people/Ismode/sounds/853198/)
- Nox_Sound recorded the `gravel-*` samples. [Footsteps Mountain Boots Gravel Mono](https://freesound.org/people/Nox_Sound/sounds/556002/)
- Sonicquinn recorded the `ice-*` samples. [Footsteps Frozen Puddles](https://freesound.org/people/Sonicquinn/sounds/518789/)
- Nox_Sound recorded the `tile-*` samples. [Footsteps Boots Tile Mono](https://freesound.org/people/Nox_Sound/sounds/530588/)

Original encounter, travel and seal compositions: [encounters/CREDITS.md](encounters/CREDITS.md). Scores and reproducible recipes are in encounters/manifest.json.

The original `ui/level-up.wav` cue is an ascending C5, E5, G5, C6 mallet phrase with a soft E5 at the finish, synthesized from decaying sine partials for Wildbound.

## Wildbound victory voice

`wildbound-victory-shout.wav` is generated speech, not a CC0 library recording.
Generated December 21, 2026 with Microsoft Edge neural speech through edge-tts
7.4.2, stock `en-US-GuyNeural`, text `Wildbound!`, rate `+12%`, pitch `+4Hz`.
No impersonation, voice cloning or external recording was used. The upstream
service's terms apply to generated speech; the CC0 library statement above does
not apply to this file.

`scripts/prepare-victory-shout.cjs` decodes the supplied MP3 take, trims excess
silence with 25 ms lead/100 ms tail padding, applies 6 ms endpoint fades and
balances the peak to 0.78. The result is 24 kHz, mono, 16-bit PCM, 0.808 seconds.
Runtime playback uses the SFX bus at fixed pitch, without random voice shifting.
The earlier `wildbound-call.wav` is retained as the original asset.
