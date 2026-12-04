# Charon and the northern lighthouse

Charon begins at the northeast dock in Twilight. The Ferryman of the Veil guards the helm. Defeat him and collect the Deed to Charon. The holder drives with the Mystery Machine controls. Up to three other explorers can ride with the pilot, and active hunter, ritual and Scooby pets board with their owners. The standing pilot's two hands follow the turning wheel.

The bow lamp opens a moving clearing in the outer fog. Crossing the veil carries the skiff, riders and pets into the other reality, facing back toward shore. Use the deed outdoors to recall a distant skiff. Within 140 world pixels it stays in place. Losing the deed releases the crew and fades the ship back to the Ferryman at the Twilight dock.

The exterior plinth spans approximately 242 world pixels to match the round interior. The curved stonework, oxblood daymark and copper lamp room replace the narrow flat-sided tower. The southern approach still reaches the original door. The exterior now participates in actor depth sorting and draws at 30% opacity when it hides a player. The expanded outcrop has a route behind the building. The dock extends beyond its east side.

## Artwork and verification

The design plate is in `docs/design/charon/concept.png`. The Wildbound pirate ship offshore capture and eight-direction museum hovercar turnaround supplied the visual references. The playable skiff projects the hull and crew from the steering heading. It supports intermediate angles between the eight reviewed views.

Run `node scripts/verify-charon.cjs` for the isolated, muted Electron walkthrough. Set `CHARON_VERIFY_APP` to a packaged resources/app directory to check that build. The walkthrough uses scripted inputs, combat damage and border positioning. It checks the doorway, lamp state, opacity, solids and rear path, deed pickup and recall, pilot and passenger boarding, pet travel, steering, fog clearing, both crossings, checkpoint position and deed loss. Images are written under `test-output/charon`. Physical controller play was not tested.

## Desktop 1.2.278

Packaged from modified source at 17c883788fcd0096ef7fe855dfd7513015d6ddb3. The normal-profile Wildbound Worlds (1.2.278) shortcut targets Play Wildbound.cmd with -BuildDirectory "dist\1.2.278\Wildbound-win32-x64". The launcher identity check and muted executable boot passed. All 16 feature-related runtime files matched the package, 27 checks passed in its Electron walkthrough, and 27 focused Node regression tests passed.
