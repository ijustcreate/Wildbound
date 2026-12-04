# Coastal tree shadows and renderer verification

The Wild Lands sun pass used broad foliage volumes for coastal cypresses and a single extruded ellipsoid for palms. The native beach assets use five individually drawn cypress fans and nine arched palm fronds. The outdoor pass now projects the painter’s cypress fan outlines, forked limbs, palm collars, and leaflet samples from their estimated heights onto the ground. Ordinary procedural woodland trees use their seeded trunk, branch and crown form. Winter deciduous trees cast a bare-branch silhouette. Custom light geometry keeps its authored shape.

The world-aligned shadow mask unions overlapping spans. The per-tree cache retains projected spans as the light moves, with rebuilds staggered across the grove. Daytime shadows shorten at midday, lengthen toward evening, and reverse direction. A weaker moon cast fades through the nighttime interval. Both Wild Lands shadow settings use the new tree silhouettes outdoors. The close coastal art retains its own painter at overview scale.

A muted Electron comparison rendered the native beach ground, cypress, and palm at sky times 18, 120, 245 and 375. In a separate 32-tree, 160-frame test, shadow-pass CPU submission went from 4.9 to 0.7 ms median and 7.0 to 2.0 ms p95. Fourteen focused shadow and forest tests passed. The original comparison and four-light contact sheet are in `test-output/tree-shadow-review/`.

## Trees, freshwater and railway

A muted 240-tree test following a slow zoom and fast pan reduced scenery-cache storage at the end of the pan from 9,781,696 to 38,880 bytes. Zoom p95 went from 23.9 to 13.4 ms and fast-pan p95 from 84.3 to 1.0 ms. Shared species and season stamps blend into the general scenery renderer between 0.55× and 0.49× zoom. The Wild Lands overview transition uses 0.30× to 0.26×.

Across a 90-frame freshwater pan, closed contour construction fell from 22,922 to 6,906 and p95 from 5.7 to 3.8 ms. The worst frame went from 6.8 to 14.4 ms. The bank and highlights share tile contours rendered into world-anchored blocks. In 4,403,160 common-area pixel comparisons at equal animation phases, six pixels changed by more than eight color levels (eight before).

The moving two-player approach and gangway replay passed 36 checks. Masks requiring composition fell from 856 to 740 across 111 draws. Exterior poses use projected coverage from the coach painter; partially covered passengers draw behind the glass and doorway. The focused native layer probes passed 188 checks, including 21 doorway poses compared pixel-for-pixel to unconditional painting. Full split-scene p95 varied from 220.4 to 282.7 ms across the last two replay runs versus 227.4 ms in the baseline. These measurements establish reduced mask work but do not establish faster display FPS. Twenty-five additional focused renderer tests and the muted shoreline replay passed. Capture and timing receipts are under `test-output/render-three/`. Measurements are from modified source at `17c88378`.
The native gameplay replay positioned a solo explorer at (1315, 662.5) between the generated cypress at (1430, 660) and palm at (1200, 665). It captured morning, midday, evening, moonlight and the simplified shadow setting in an isolated Electron profile. A second pass captured 48 frames of the moving sky in that scene. The accelerated gameplay capture is `test-output/tree-shadow-review/coastal-shadow-day.gif`.

## Desktop 1.2.291

The normal-profile Windows build was created from modified source at `17c883788fcd0096ef7fe855dfd7513015d6ddb3`. All twelve rendering modules in the package match the checked source by SHA-256. The exact executable passed its muted isolated-profile lobby boot. The packaged coastal gameplay replay matched all 48 source time-lapse frames pixel for pixel. The verified “Wildbound Worlds (1.2.291)” desktop shortcut targets `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.291\Wildbound-win32-x64"`.
