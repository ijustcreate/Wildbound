# Maple Court household yards

BUG-00208 and BUG-00209. The lots repeated one patio and residents went straight home from town. Each of the eight lots now has its own equipment, work positions, pixel art and timed activities. The return walk uses cached routes around the house and furniture plus live obstacle checks. The player and residents share the chair occupancy rules.

The Vale kids ride and play ball, the Parks rally, Rafi repairs a bike, Sylvie reads, the Reeds tend mint, pick lemons and play hopscotch, Moe writes, Inez bakes and Otis feeds birds. The equipment is for resident routines. Players can talk and sit, but cannot ride the bikes or operate the equipment.

Reviewed the top-down neighborhood and two sets of eight active yard renders. Corrected the bicycle scale, held book, fence planting and patio placement. Muted Electron source verification via node scripts/verify-wilds-board.cjs --final --court passed 153 checks. Seven Node test files passed 41 tests. The final focused yard, walking and resident rerun passed eight tests. No manual controller or packaged testing.

Modified source on Wildbound_worlds at e8e9ed35fad7221ebf6d80785b5010d9c986fc52. Run npm start at the repository root for the normal desktop profile. Verification used the isolated test harness. No package, shortcut, profile or build version changes.
