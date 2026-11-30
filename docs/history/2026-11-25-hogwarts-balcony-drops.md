# Hogwarts balcony jump-downs

The Floor 2 Main Hall and Library overlooks now support jumping over their railings. Move or face toward the opening and press Jump. The Main Hall drop reaches the Main Entry, and the Library drop reaches the Library or its central corridor directly underneath. The West Balcony approach includes the narrow masonry seam shown in the reference. Ground movement still stops at the rails, and other walls and openings keep their existing collision.

The jump uses Wildbound’s existing takeoff, airborne, fall, and landing poses. The initial vault renders over the rail while the player keeps a walkable Floor 2 position. After the map changes, the player visibly falls to Floor 1. Both phases recheck that the player has a clear landing below. The route avoids occupied spots and aborts onto the upper floor if no walkable landing remains. A checkpoint retains valid footing before and after the crossing.

Only the jumper changes floors. Local co-op uses the same separate-map camera and collision system as Floo travel, so explorers who stay upstairs keep their movement and their own minimap. The native walkthrough used keyboard and simulated controller Jump, and covered the screenshot’s West Balcony, the Library, movement on both floors, and checkpoint reload.

The numbered desktop shortcut `Wildbound Worlds (1.2.203).lnk` targets `Play Wildbound.cmd -BuildDirectory "dist\1.2.203\Wildbound-win32-x64"` with the normal save profile. The executable and manifest both identify 1.2.203. It was built from modified source on `a5537f3d36015b49f44f3073354d6e1d1329f98f`, and 2,217 runtime and asset files byte-matched the checkout.

The executable booted successfully into the lobby in muted test mode. All 48 focused tests and all 26 native checks in the exact package passed. A separate muted source walkthrough confirmed all 41 Floo invitation checks. Native captures and receipts are under `test-output/hogwarts-balcony-drop/`.

## Companions follow over the rail

The previous build relocated pets to the player’s position as soon as the player changed floors. Active companions now approach the takeoff point, cross the railing on staggered arcs, and descend onto separate walkable spots beside their owner. Their rendered floor follows their jump even if the owner’s co-op pane has already changed. Normal pet following resumes after touchdown.

Ground pets use their existing pounce or jump poses. Scooby has a leap on his native rig with a crouch, hind-leg push, tucked paws, and braced landing. Adopted owls, parrots, and free Snowy Owls from station cages render with their own wing poses. A checkpoint taken during the sequence retains clear physical footing beside the owner on the saved floor. The 1.2.203 baseline caught the previous missing upper-floor vault. The revised walkthrough covers the wolf, Ghost Tiger, Scooby, Snowy Owl from a cage, the Library’s adopted owl, and a separate upstairs player’s spider. Captures and test receipts are under `test-output/hogwarts-balcony-pets/`.

The numbered desktop shortcut `Wildbound Worlds (1.2.205).lnk` targets `Play Wildbound.cmd -BuildDirectory "dist\1.2.205\Wildbound-win32-x64"` with the normal save profile. The executable and manifest identify 1.2.205. This package came from modified source on `a5537f3d36015b49f44f3073354d6e1d1329f98f`, and 2,218 runtime and asset files matched the checkout. The actual executable booted into the lobby in muted test mode. The 50 focused tests and 41 exact-package Electron checks passed. Native controller input used simulation.
