# Garden Villa scale

The saved bedroom had a 96 × 112 bed beside an explorer roughly 35 world units tall. The desktop default used an 80 × 112 bed and even wider doors. Both now use a 44 × 56 bed, 36-unit pedestrian openings and 52-unit gates. The garage opening and car retain their dimensions.

The gameplay copy uses src/house-scale.mjs after Wilds assigns persistent IDs. Matching furniture footprints and chairs move together. Walls extend to the new jambs. The standalone Villa uses finer navigation cells so enemies can find the openings. The editor library and drafts retain their original geometry.

Muted source Electron with an isolated copy of the local Villa verified the bed, wake-up, and closed, open and traversable horizontal door, vertical door and gate. Reviewed gameplay crops of the bedroom, dining set, doorway and gate. Tests cover both default layouts, wall continuity and save IDs. The garage test needed to close the chest panel before driving, also reproduced with the original geometry.

Modified source based on 39f32ce2. No package, shortcut or player profile changed. No hardware controller or nighttime visual check.
