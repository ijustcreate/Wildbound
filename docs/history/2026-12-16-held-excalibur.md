# Held Excalibur (BUG-00474)

The player renderer fell through to the ordinary sword. Shared the Fern Glade stone and lifted blade rows with the held renderer. No matching local sword review. The first native comparison showed rig scaling reduced the guard. Compensated for rig scale and brightened the gold to retain the guard highlights without the stone glow. Existing hand anchors, attack logic and normal sword path remain in place.

Muted isolated source Electron animator at PLAYER_RENDER_SIZE with native and 2x comparisons showed both hands across eight directions, swipe_one and swipe_two through recovery and an ordinary sword control. No renderer errors. 19 tests passed across excalibur-art, excalibur, fern-glade, museum-relics and spell-visuals. No hardware playtest. Base 42689d83 with local changes. No package, shortcut or player profile changes.
