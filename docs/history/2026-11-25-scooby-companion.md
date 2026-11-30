# Scooby Snack and Scooby Whistle

Captain Hook drops one Scooby Snack alongside his usual gear. Expeditions saved after Hook’s defeat can find the new reward on his deck once. Its drop marker and ground loot use the existing pirate checkpoint.

Scooby’s greeting, clue, and recruitment lines outside Smugglers’ Hollow start with “Rrr…”. Carrying a snack adds a reply that feeds him and trades the snack for a Scooby Whistle. He starts following and fighting immediately. The whistle calls or dismisses him from the backpack. His bond belongs to the explorer and uses the same persistence path as their other quest state. His companion slot is separate from ranger and ritual pets.

Both item icons use 24-pixel recipes through the shared item painter. The snack has the warm edge and broad shadow of a baked bone biscuit. The whistle uses teal enamel, brass fittings, and a dark air slot. The upper-left light and silhouettes read at inventory and world-loot scale.


Muted Electron exercised a real Hook melee defeat and deck pickup, the dialogue with and without a snack, recruitment, following, enemy damage, backpack call and dismiss, and restoration with the pet active or dismissed. It reported zero renderer errors. The receipt and icon comparison are in test-output/scooby-recruitment. The six-suite regression run passed 47 tests, and the dedicated Scooby suite passed all four. Verification used modified source at a5537f3 in an isolated profile.
