# Fast travel rendering

Modified desktop source based on f939494705ad9690376d286c447a5ebc510748e5. No package or launcher change. The muted Electron benchmark uses temporary profiles.

The previous subjects total hid scenery, train bodies, NPCs and passenger compositing. Run the local Electron executable with `. --gameplay-fps-test --mute-audio --diagnostic-hidden --quick --train --travel-profile=train`. For a solo route omit `--train` and use `--travel-profile=car` or `--travel-profile=broom`. The car fixture stages an already deployed museum hovercar, boards it and drives using normal input. The broom uses the mounted item. Use `node scripts/travel-costs.cjs test-output/hidden/gameplay-fps-train-travel-train.json` to summarize, or pass the corresponding gameplay-fps-travel-car.json and gameplay-fps-travel-broom.json paths.

The opt-in clock sums active camera CPU intervals. Rider surfaces, roof tests, matte creation, compositing and copy are charged to masks. Actor painting resumes the NPC or player timer. NPC time includes draw-time actor effects. Environment covers weather, sunlight, wind, flocks, clouds and exhaust, with grass, sun shadows and lighting reported separately. These are subdivisions of existing phase totals. GPU execution can happen later. Scene complexity and time in simulation vary across runs.

Scenery used to spread the whole game for each live prop. Reuse one shallow snapshot per biome per view. Distant scenery checks now compute an object's footprint once per overlap search. Reject intact station rasters outside the camera using the painter's own padding. Preserve direct painters, debris, damage, editor views and distant split-screen batching.

## Initial comparison

Muted offscreen Electron at 1762Ã—938, 90 warm draws followed by 120 measured intervals. Concurrent machine load varied. Both riders stayed aboard. Inspected captures of each mode. A train pane showed plain ground during streaming and the ending queue held 299 jobs with no reported worker errors. No visual parity or hardware FPS guarantee.

| Route | Scenery mean ms | Scenery p95 ms | Frame interval median / p95 / worst ms |
| --- | ---: | ---: | --- |
| Train before | 23.16 | 35.4 | 123.25 / 185.5 / 658.5 |
| Train after | 18.37 | 25.3 | 117.8 / 190.7 / 705.4 |
| Broom before | 18.42 | 30.2 | 55.55 / 89.5 / 120.8 |
| Broom after | 16.05 | 24.6 | 58.15 / 83.6 / 111.8 |
| Hovercar single run | 61.68 | 92.3 | 177.65 / 286.7 / 553.1 |

The train skipped 18.58 station objects per frame on average. Across two cameras the means were 8.45 ms NPCs, 9.77 ms players, 5.89 ms masks, 1.63 ms environment, 4.76 ms sun shadows and 3.17 ms grass. The hovercar drove 3330 units with NPCs averaging 31.41 ms. No car baseline. The broom covered roughly 1080 units both times. Scenery improved in these samples. Overall train throughput stayed close to 7.6 offscreen frames per second. The 30 FPS goal remains open.


## Redwood arrival

A new terrain breakdown found 535.5 ms in ground details around rail distance 11694.94. The Redwood painter generated a 656 × 605 raster synchronously on first approach. A single module worker now uses that same painter within 2400 units of the site. The views share its transferred bitmap. Immediate arrivals or missing worker support use synchronous painting if needed.

A muted Electron pixel comparison of the two floor outputs had zero differing RGBA channels. The first worker replay measured 4.0 ms total terrain at distance 11694.92 versus 541.7 ms at 11694.94 before. Redwood ground peaked at 0.6 ms. Full frame intervals were 86.65 / 149.3 / 203.8 ms median / p95 / worst, 10.47 offscreen FPS. This run traversed fewer units during the measured window, so neither overall FPS nor time savings generalize to other machines or routes. The map still had 209 queued jobs. The compositor screenshot was incomplete, so the diagnostic now saves the finished game canvas after the last draw.

211 tests passed across train, station, scenery, destruction and profiling before the worker change. All 14 targeted Redwood, scenery and profiling tests passed after it. The wider dirty checkout includes unrelated edits and pre-existing trailing whitespace in structure-destruction.mjs. Normal desktop saves, settings and shortcuts were left alone.
Final direct canvas check confirmed both players and both train views with no reported renderer or worker errors. Visible terrain detail still varied by tile. This shorter route segment covered rail distance 8899 to 11638, before the same Redwood crossing. Frame intervals were 127.4 / 213.2 / 393.8 ms at 7.86 offscreen FPS. The queue ended at 194 jobs.
