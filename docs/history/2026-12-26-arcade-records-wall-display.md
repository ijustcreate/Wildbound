# Arcade records wall display

The local records board occupies y1–33 of the rear wall (floor starts y34), retaining all thirteen live record summaries; Underhold marquee moves 21 pixels higher, with a small horizontal adjustment to avoid adjacent decoration. Interaction and room collision data remain unchanged.

The detailed panel uses native cabinet art and a brass/charcoal digital-score fixture. Scores come from the existing local record store; all thirteen titles, exact scores, named rankings, scrolling, and owner-specific controller routing are retained. Portrait uses one touch-sized column.

Files: src/felix-arcade-room-art.mjs, src/felix-arcade-leaderboard.mjs, src/felix-arcade-leaderboard.css, tests/felix-arcade-room.test.mjs, tests/verify-arcade-records-wall-native.cjs.

Verification: 12/12 room checks, 7/7 actual muted Electron native checks covering both real world interaction and desktop/portrait record routing; zero renderer errors. Before/after captured in test-output/arcade-records-wall with board, Underhold sign, desktop and portrait overview/rankings. Native visuals reviewed. No package or deployment by this worker.
