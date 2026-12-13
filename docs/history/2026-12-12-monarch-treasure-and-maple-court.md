# Monarch treasure and Maple Court

Modified Wildbound_worlds source at 39f32ce2. No package, shortcut, save profile or Git changes beyond working files.

The garden monarch previously patrolled independently of the sapphire. The Villa and 16 new Wild Lands sites now share coordinates between digging and monarch patrols. The original garden-oaks save key survives. Discovery starts a two-second rising departure and suppresses the marker on subsequent visits. Player-released butterflies remain independent. Maple Court previously painted over holes and dropped items and filtered out critters. It now draws these on the neighborhood layer.

Replaced atlas rendering with the native house floor, roof, door, wall, window, vehicle, forest and garden painters. Closed neighboring exteriors use the collision footprints. Relocated two clipped western lots. Added forest cover, moving swings, reeds, creek glints, paving and a cached map. Kept the source atlas intact.

Muted isolated Electron source checks passed, with no renderer errors in the final runs.
- node scripts/verify-villa-wilds.cjs --treasures (63 checks, including all 17 drops, departures and a snapshot/restore round trip)
- node scripts/verify-wilds-board.cjs --final --court (30 checks, including eight door approaches and solo/co-op start). Day/night and park, woods, bridge and house captures in test-output/final-expedition/source. Reviewed door detail at 2x. No physical controller or packaged verification.
- Node suites monarch-treasure, released-critters, homestead-board, villa-interactions, villa-garden and wild-lands passed 43/44. Isolated failure at tests/villa-garden.test.mjs:56, baby_spider in the biome groups has no routineByKind entry. Enemy logic unchanged.

## Maple Court exploration

The neighborhood previously drew its full map and skipped discovery. Only the player house and party markers appear initially. Outdoor exploration shares the Wild Lands reveal radius across players, using separate finalGame.courtCells so the first roll does not transfer neighborhood coverage to the Wild Lands. Existing saves without this field start with no recorded outdoor visits.

Muted Electron source check via node scripts/verify-wilds-board.cjs --final --court passed 34 checks including initial visibility, restored coverage and map separation. Reviewed maple-court and maple-court-explored captures. No renderer errors. GPU command buffer warning at exit. All 20 Node tests across homestead-board, villa-interactions and monarch-treasure passed. No packaged build.
