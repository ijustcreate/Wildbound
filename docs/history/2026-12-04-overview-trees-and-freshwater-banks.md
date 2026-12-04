# Wild Lands overview trees and freshwater banks

Below 0.30× zoom, ordinary procedural trees use shared quarter-scale crown rasters keyed by species, seed variant, season, biome and forest art settings. Placement uses each tree’s root and size. The split-pane scenery cache distinguishes overview and detailed bands. Two-tier oaks, palms, special trees and trees being harvested keep their existing drawing paths.

Freshwater banks merge adjacent cardinal highlights on the two-pixel sample grid. Each cached view retains the latest highlight paths and samples motion at 12 Hz. The fixed bank and ocean wash retain their existing painters.

In a muted source Electron drawing probe, 36 trees at 0.25× took 18.1 ms before and 11.0 ms after at the median of eight fresh raster caches. Warm medians were 0.6 and 0.5 ms. A view of 320 real shoreline samples near (7360, 7904) went from 1.1 ms median to below timer resolution, with p95 moving from 1.5 to 1.3 ms. These samples time Canvas command submission. Full-frame performance, zoom-transition appearance in play and display FPS remain unmeasured. Before and after sample captures are under `test-output/lod-bank-review/`.

The existing pane-specific coach cutaways and seated passenger culling already cover the proposed coach behavior. The muted Electron split-motion replay passed 36 checks across approach, gangway and arrival. The shoreline effects replay also passed. The source checkout was modified at revision `17c88378`. No numbered package was requested or created.