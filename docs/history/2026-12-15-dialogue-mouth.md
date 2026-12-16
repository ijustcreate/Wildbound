# Dialogue mouths, December 15

BUG-00234. Dialogue previously drew the resting face because the head renderer received no speaker timing. The regular NPC dialogue panel now tracks each player's confirmed replies and NPC lines. Text drives four mouth poses in portraits and supported world rigs. Combat expressions take priority. Train, Maple Court, alley and arena speech also feed the rig.

Three passing Node runs covered 40, 31 and 22 tests with overlap. Muted isolated Electron captured 60 frames of the Keeper, Explorer and Keeper again with four poses and no renderer errors. World scenes were not individually playtested. Bespoke sprites without rigged mouths are outside this change.

Modified source on Wildbound_worlds at e8e9ed35. No package, shortcut or player save changes.
