# Rowan Tide in Brinebell

Wildbound_worlds, modified source at 39f32ce278a4057dea6d8e0bf4afa95a1cc7ac39 with existing uncommitted work. Standard desktop alphav0.38. Verified Wildbound (alphav0.38).lnk targets C:\Users\New User\Desktop\Wildbound\Play Wildbound.cmd with -BuildDirectory "dist\alphav0.38\Wildbound-win32-x64" and uses the normal profile.

The town previously had 15 residents. Rowan is a chartmaker east of the bell during the day and stays at the Copper Gull. The supplied sheet in assets/brinebell/rowan-reference.png feeds the native rig via brinebell-chartmaker.mjs. Five source views plus mirrored angles provide eight facings. The foot baseline anchors the pullover, silver fringe, sleeves and boots. The existing custom outfit option can switch to explorer art. Town config v2 accepts old v1 definitions and expedition town state v4 adds the missing actor once.

30 focused tests passed. A simulated day reached work, inn, bedroom and work again. 485 muted Electron checks passed with packaged resources, including interaction, dialogue and checkpoint restore. Reviewed the 18-frame walk in eight directions, turnarounds and Bell Square in test-output/brinebell/packaged. All seven character runtime files matched. Full suite and hardware controller untested.

## Side-by-side Wildbound version

Standard alphav0.39, modified source on 39f32ce278a4057dea6d8e0bf4afa95a1cc7ac39. Verified Wildbound (alphav0.39).lnk targets C:\Users\New User\Desktop\Wildbound\Play Wildbound.cmd with -BuildDirectory "dist\alphav0.39\Wildbound-win32-x64" on the normal profile.

The first chartmaker used the supplied sheet. It remains on the left. The right-hand version uses a new original joint-driven pixel renderer in src/brinebell-native-chartmaker.mjs. Both have independent Studio IDs, interactions and schedule anchors, spaced 35 units apart at the square, inn and sleeping area. Config v3 accepts both prior cast sizes. Session v5 adds missing actors only.

30 focused tests and 500 muted Electron checks using the packaged files passed. Verified both conversations, 8 directions, the 18-frame walk, older state migration, round-trip checkpoint and simulated daily positions. All eight character files matched. See test-output/brinebell/packaged/rowan-square.png and rowan-pair.png. Full suite and physical controllers untested.

## Rowan outfit revision

The sleeves hid the sweater and the skirt blended into the legs. Reworked native Rowan's sleeve layering, curved chest stripe and ribbing and added a separate charcoal pleated skirt with stride movement. Left the original unchanged. Reviewed the pair in Bell Square and the eight-direction walk sheet.

Standard alphav0.40 from modified 39f32ce278a4057dea6d8e0bf4afa95a1cc7ac39. Wildbound (alphav0.40).lnk targets C:\Users\New User\Desktop\Wildbound\Play Wildbound.cmd with -BuildDirectory "dist\alphav0.40\Wildbound-win32-x64" for the normal profile. Verified launcher, executable, eight runtime file hashes, 30 focused tests and 500 muted Electron checks on both source and packaged files. Full suite and physical controllers untested.
