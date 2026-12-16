# Holiday routines and Halloween faces · BUG-00257–260

Wildbound_worlds, modified source at e8e9ed35. No package, launcher or profile changes. The local Play Wildbound.cmd launcher still verifies the installed build and uses the normal profile. The tests ran from source with isolated temporary profiles and muted audio.

Some residents stood still while others followed independent short loops. Shared schedules now use the expedition sky clock. Each resident has two work locations plus neighborhood walks, meetings, evening dialogue and a home position. Cast positions are transient per expedition. On entry residents walk to the current assignment. Talking and carrying take priority. The carolers sing at four doors. Easter chores animate fixtures independently of the player's gifts.

The original Halloween faces shared block eyes and masks. Edited the game's supplied head layers and masks at their original pivots and kept the native rigs. Reviewed the town cast and the front and walking turns in test-output/holiday-routines/after/faces.png against the earlier holiday-cast sheet. The local 7u6mjucealy31.png and Witch-Pixel-Character-Sprite-Sheets-Pack.gif studies informed readable outlines.

Checks run from the repo root
- node scripts/check-holiday-routines.mjs samples the eight-minute day at quarter-second intervals, including destination arrival, terrain clearance, work, meetings and carol stops.
- Muted verify-holiday-routines.cjs advances a day in each room, checks conversations pause movement and captures work and meetup scenes. verify-holiday-cast.cjs checks personal choices, portraits and gestures.
- Muted verify-holiday-world.cjs, verify-holiday-stories.cjs and verify-easter-residents.cjs cover interactions, story endings, costume attachments and the bell.
- No physical controller, packaged build, multiplayer session or frame-rate benchmark was tested.
- verify-halloween-town.cjs passed the district walk, native prompts, dialogue portraits and eight facings after the verifier began following live shopkeeper positions. Full day simulation recorded 70 different lines, 35 workers, 35 walkers, 35 speakers and four carol doors.
