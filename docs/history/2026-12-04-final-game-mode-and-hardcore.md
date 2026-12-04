# Final Game mode test and Hardcore characters

The desktop release is 1.2.295, built from modified source on Wildbound_worlds at 17c883788fcd0096ef7fe855dfd7513015d6ddb3. Launch it from the numbered desktop shortcut, which targets Play Wildbound.cmd with the build directory dist/1.2.295/Wildbound-win32-x64. Normal play uses the normal save profile.

The expedition picker previously launched The Wilds when its choices were accepted. It now saves the choice. The shared lobby board displays the selected expedition, collects separate ready confirmations and starts the countdown. Final Game mode test starts the party inside the real Homestead ward. A successful board transport opens it, terrain discoveries are shared, and the first pack confronts both groups. A qualifying travel roll takes priority over the piano card. The center pawn orbits until the winning player holds Interact, then the spoken call, burst and recall resolve the game.

The [13-moment plan](../design/thirteen-game-feel-moments.md) compares alternatives and records the selected designs. The [initial balance pass](../design/adventure-combat-balance.md) lists 68 weapon entries and 122 creature definitions. Contact fixes cover the charged sword, snake bite and Mireheart landing. Adventure is default. Stored account playtime unlocks Hard after one hour on Adventure and unlocks Hardcore creation after one hour on Hard.

Hardcore status, death form and death location are stored on the character. The selector uses a separate pedestal and retains the usual deletion controls. The native undead explorer uses five sequences from the Wowhead Scourge male rig, plus Wildbound equipment, exposed bone and atmospheric particles. The transformation is disclosed to players only after it occurs.

Verification included the native packaged lobby boot, a two-player vote, disconnected exploration, the held call, animation and sound decoding in muted Electron. A WebSocket loopback room exchanged a board invitation and a vote. In the full suite, 2,953 of 2,954 tests passed on the first run. The remaining test used an empty canvas stub for a room shadow. Its corrected 16-test file passed. The additional character, portal and room-combat regressions passed on rerun. Temporary profiles isolated automated tests from normal saves.

Physical controllers, speaker playback, two separate computers and subjective difficulty across a complete campaign were not playtested. No commit or push was made.
