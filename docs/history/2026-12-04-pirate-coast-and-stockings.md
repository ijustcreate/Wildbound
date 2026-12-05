# Pirate coast and Homestead

The two-player live session was near the offshore ship at (14824, 8017) and (14674, 8016). A muted Electron replay captured 360 measured frames and three V8 CPU profiles at those positions and during a coastal crossing. On an Intel i7-1365U with Iris Xe, median drawing took 29.9–48.2 ms and median simulation took 4.4–6.4 ms. The worst first-visit frame took 865.6 ms elapsed, with 358.9 ms in terrain and 277.3 ms in scene subjects. The largest crossing hitch spent 167.9 ms in terrain. Recurring costs included water reflections, shoreline drawing, animated actors, and the ship and crew. The samples measure renderer elapsed time and do not establish presented FPS. The profiles and per-frame counters are in the ignored `test-output/coast-hitch/` directory.

Both pirate ships board by walking over the gangplank. The hull still blocks walking, and a jump that clears the rail transfers the player between the ship and shore. Greywake keeps its uphill switchbacks and lets explorers step or jump off downhill edges. The garage tree and supply chest moved outside with stable save IDs. The garage roof stays cut away until the car clears the opening. Both built-in Villa layouts place the piano against the right wall.

Tick-Tock uses the existing editable alligator rig with redrawn contours, jaw, legs, and scutes. The generated concept and prompt are in `assets/concepts/tick-tock/`. The giant drops Hook’s Shriveled Hand and the Tick-Tock Clock. Winding starts a one-minute tick and alarm. Aboard Hook’s ship, the active clock prompts the living captain to flee and Smee to scold and attack the clock holder.

The Homestead hearth has a mantel and a deeper solid firebox while keeping the Floo approach usable. Ember and Astral can claim the E and A stockings once per expedition. Other players see the stockings as decorations. The Christmas Train Ticket calls the nearest outdoor rail service when it can safely stage an empty train. It stops the first coach at the called point after five seconds of play. An occupied service refuses the request and keeps the ticket.

## Desktop handoff

Build **1.2.305** was packaged from modified source at `bbfb9f783e6b0df790e82644dd0acf1288bdbfc5`. The exact executable is `dist/1.2.305/Wildbound-win32-x64/Wildbound.exe`. The numbered Desktop shortcut invokes `Play Wildbound.cmd -BuildDirectory "dist\1.2.305\Wildbound-win32-x64"` and uses the normal save profile.

The executable passed the muted lobby boot, 26 runtime and art hashes matched, and the shortcut verified against the manifest. The isolated Electron gameplay replay passed 30 checks against both source and packaged files. The Floo and railway ticket suites passed all 11 checks, including the existing ten-second station ticket. A focused downhill test verified walking off an unmarked ridge without an upward impulse. Browser gameplay, physical controllers, and speaker output were outside these checks.
