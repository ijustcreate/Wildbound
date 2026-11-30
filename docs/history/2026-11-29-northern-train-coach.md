# Wildbound 1.2.215 northern train and coach layering

The side-on passenger coach view drew a tall corridor partition over the standing player. The existing foreground fade left the rider’s coat and legs translucent. The passenger-side cutaway now draws a low wood-and-brass sill where the partition would cover a standing rider. The door still stops movement when closed, and seat backs still occlude seated riders. The reverse view retains its existing exterior body and window tint. The minimap still overlaps some passenger speech at the 1122×812 verification viewport.

Track B now defaults to royal blue while Track A keeps its red livery. Authored coach paint still takes precedence. The northern coach seats Cal Rook and Mae Calder, nods to Westworld, and Amos Coil and Kit Mercer, nods to Back to the Future Part III. Each has a distinct outfit and original dialogue. Their interactions follow the service, including after a checkpoint restore.

All 63 focused railway tests passed. Muted Electron replayed seven coach views and door movement on the packaged files, then verified both liveries, the four conversations, and checkpoint restore. The 32 northern railway checks also passed, including the platform transfer and both aquarium hatch routes. The numbered executable reached the lobby without renderer errors. The package verification matched 2,317 runtime files against the checkout.

Build `1.2.215` was packaged from modified source based on `a5537f3d36015b49f44f3073354d6e1d1329f98f` on `Wildbound_worlds`. The verified desktop shortcut `Wildbound Worlds (1.2.215)` targets `Play Wildbound.cmd -BuildDirectory "dist\1.2.215\Wildbound-win32-x64"` in the checkout. It opens the normal profile. The automated replays used isolated test profiles.
