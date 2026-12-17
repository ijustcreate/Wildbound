# Quidditch pitch and Gazette

Source checkout Wildbound_worlds at 42689d83 with local modifications. No package, shortcut, profile migration or push. Verification used scripts/verify-quidditch.cjs with isolated temporary Electron user data and muted audio.

The renderer hid the Quaffle after its reset deadline. Clear the deadline, relaunch at midfield and allow nearby riders to grab loose balls. X or controller West grabs and throws. The free Snitch ignores altitude. Opponent steals still require level flight. Match dash contact slows a rider to 56% for five seconds and rolls a 15% dismount chance. AI remounts after 1.35 seconds. Human landings use the existing loaner or inventory path. Bludgers steer in opposite arcs and separate on contact.

Native references were pixel-meadow.mjs, drawForestTree, holiday-mist.mjs and cemetery-night.mjs. The first pass crowded the back row and left a hard blur seam. Reworked the seating, layered slate roofs and feathered the tree line. The shared camp texture obscured the record page. Scoped the paper design to the board, moved it south and checked the full portrait and control legend at both sizes. Recovered the Nov 30 request for eight stats, a moving rider, notices and cup progression. New practice distance is excluded from the match average. Older records cannot split past practice from play.

36 Quidditch and broom tests and 124 muted source Electron checks passed. Captures under test-output/quidditch-match/source include overview, stands, east-edge, newspaper, small-gazette, notices, center-reset, boost, impact and trails-6. Simulated controller inputs only. No physical co-op, FPS benchmark or packaged-game check.
