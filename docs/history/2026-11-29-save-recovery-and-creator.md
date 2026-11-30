# Wildbound 1.2.216 save recovery and creator

- Easter explorers who spent eggs on chocolate can ask Ada’s orchard basket for their missing prize eggs. The game saves that personal reserve and uses it toward the three permanent prizes at the original prices.
- Thanksgiving explorers can report that the woods are clear even after another player spends the shared pelts. Bramble’s quest grants the Turkey Costume and 24 gold. A full backpack leaves the costume with Bramble. Older gold-only completers can claim an owed costume once.
- The Pocket Console offers retry and cancel after a modal interrupts the join. Walking away or disconnecting frees a grip. Checkpoints keep the portable console’s location and restore both grips free.
- The telescope follows the actual observer’s room and camera pane. A partner in another room can walk while the observer pans, changes the time, or closes the scope.
- The lobby creator puts its eight-direction preview and rotation controls on the left, with seven appearance rows on the right and Create & join below. The paired creator retains an existing keyboard focus issue when a controller opens its picker. A click in the keyboard panel returns focus.

The 1.2.216 executable opened the lobby in muted Electron. Its runtime matched 2,317 source files. Packaged replays passed 81 checks across the four fixes using fresh test saves and checkpoints created by the affected 1.2.215 executable. The numbered build also passed normal pointer creation and the keyboard and simulated controller creator checks, including compact windows. The focused Node suite passed 92 tests.

The package uses the normal save profile and was built from modified source based on `a5537f3d36015b49f44f3073354d6e1d1329f98f` on `Wildbound_worlds`. The desktop shortcut `Wildbound Worlds (1.2.216)` targets `Play Wildbound.cmd -BuildDirectory "dist\1.2.216\Wildbound-win32-x64"`. Test windows were isolated and muted.
