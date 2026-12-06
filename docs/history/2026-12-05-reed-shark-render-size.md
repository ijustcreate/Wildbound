# Reed Shark size and grass rendering

The displayed rig sizes are Great White 46, Mako 32, Leopard 30, and Streamer 24. The existing matriarch multiplier preserves the largest and smallest species across school members. Collision, movement, health, and attack values are unchanged.

The field renderer draws the same full rig for patrol, bite windup, and pursuit. The foreground grass supplies cover. The previous package switched to a clipped-fin drawing for concealed sharks. The new renderer check reproduced the old issue against 1.2.353 and passed in source and in the new package. All 108 muted Electron checks and 20 grass and wake tests passed. Before-and-after captures are in the release checkout's `test-output/reed-sharks`.

Windows build 1.2.354 packages modified source based on `b9a99010c987226751032bd622001b3e7d2e5fcf` from `dist/reed-shark-size-test`. The executable is `dist/reed-shark-size-test/dist/1.2.354/Wildbound-win32-x64/Wildbound.exe`. The `Wildbound (alpha_v0.1) [1.2.354]` shortcut targets that checkout's `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.354\Wildbound-win32-x64"` and uses the normal save profile. The exact executable passed muted lobby boot and its four changed runtime files matched the release checkout.
