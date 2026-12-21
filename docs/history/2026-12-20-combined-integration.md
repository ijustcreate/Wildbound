# December 20 combined integration

Base Wildbound_worlds f939494705ad9690376d286c447a5ebc510748e5, modified checkout. The local catalogue remains private. See the separate indoor, outdoor, UI and Servo follow-up notes for location checks and visual limits.

## Integration

- Seed 27 could place a camp on the opening pad. Reserved the approach and tested the opening camera and campsite.
- A nearby fireplace took priority over the stable bucket. Check water interactions first. Travel fixtures now discover required Floo stops. Preserve short steps on sand and classic terrain while skipping inaudible expedition steps in the lobby.
- Give Maple snacks native inventory art and match the test stock to the free flavors. Checked both native sizes in muted Electron.
- Batch repeated crowd textures within the existing texture limit. Muted pixel comparisons matched at 8, 96, 100 and 500 instances. Checked fallback with 97 unique textures and subsequent recovery.
- Queue changed world records for the stream worker, retaining deferred collision updates. The focused integration pass covered 78 tests. Outline comparison between archived .98 and .99 matched across 208 cast and pose frames.

## Local candidates

Web alphav0.146 and normal desktop alphav0.147 used one frozen modified input. Both validated 1,868 runtime files and 7,930 relative imports. Staged stable and numbered routes booted in separate iPhone 13 WebKit contexts with correct manifest scopes and icons. Desktop product, manifest, launcher check and muted packaged lobby smoke passed. The versioned shortcut runs Play Wildbound.cmd -BuildDirectory "dist\alphav0.147\Wildbound-win32-x64" with normal saves. Later edits require new numbers.

## Gameplay evidence

The normal whale encounter changed the number of cameras during older long runs. Reject partial camera traces. The optional --hold-ocean-route switch holds off the encounter on benchmark actors only. Hidden, muted .147 at 1762 × 938, 120 intervals per route under concurrent test load. All three distant cases kept two cameras.

| Route | FPS | Median / p95 / worst ms | Three largest mean CPU costs in ms |
| --- | ---: | --- | --- |
| Far | 12.76 | 76 / 103.7 / 126.5 | stations and track 20.46, terrain 10.82, simulation 7.83 |
| Cemetery regional | 6.19 | 144.5 / 264.6 / 435.6 | subjects 64.18, stations and track 33.21, simulation 28.69 |
| Reedwatch regional | 3.85 | 220.05 / 533.6 / 739.5 | subjects 102.74, simulation 53.82, stations and track 44.5 |

Across thirds, cemetery draw averaged 105.21 / 101.64 / 139.27 ms while map work fell from 1.72 to 1.10 ms. Records ended each third at 4 / 4 / 27 and ready data at 6.42 / 15.05 / 16.14 MiB. Reedwatch draw averaged 204.30 / 143.44 / 174.03 ms with 21 records each third, 3.25 / 5.25 / 8.75 MiB ready, and 1.12 / 1.10 / 1.07 ms map work. Explored counts stayed at zero. Heap reporting was flat at 202.18 MiB. These short runs cannot establish a leak or exclude growth during exploration. Archived focused .99 ranked stations and track first at 15.94 ms far and subjects first at 172.42 ms regional. Different fixtures and load prevent a speedup claim.

Nearby single-camera .147 averaged 5.56 FPS, median 175.5 ms, p95 283.8 ms and worst 406.4 ms. Subjects averaged 97.71 ms, simulation 25.66 ms and track 20.63 ms. All four diagnostics completed with no renderer errors. The 30 FPS target and foreground acceptance remain open.

After .147, assign the nine stationary background residents separate phases under load. A 500-offset timing sweep checks at most one refresh in 33 ms and two in 80 ms. Recycle evicted idle canvases after removing their old keys and clearing pixels. The muted Electron --cast-check --idle-check comparison went from 160 distinct surfaces to 64 with identical PNG SHA-256. Use --check-reuse to enforce the bound in subsequent checks.

## Slot 40 and regression follow-up

User supplied the Medivh reference. Adapted the cowl, feathered mantle and Atiesh to the album rig and created native gear icons. Keep both retired IDs mapped to one Medivh unlock. The first pass obscured the face and clipped a wing. The corrected front arm holds the staff at the side. The raven uses the game bird's flight, landing and perch poses with its own render state. Walk, turn, stop and land were sampled in a muted Electron fixture. This does not create a new world spawn. The card stayed within its frame across 100 samples. Save restoration and merge tests passed.

Web alphav0.149 and desktop alphav0.150 include the above work. Both passed syntax and import validation (1,872 files and 7,946 static imports). Fresh iPhone WebKit contexts passed both local routes. Desktop muted smoke, version and shortcut checks passed. The normal launcher argument is -BuildDirectory "dist\alphav0.150\Wildbound-win32-x64".

The suite also detected stale crossing counts. Check complete banks on every forest deck row and allow the short connecting span between bayou landings. The gamepad test now subscribes to the native stub independently of earlier imports. A new screen occupied the Count's previous sleeping position. The first replacement fit the collision circle but stranded him. The open side of the coffin permits the three-floor circuit, return, dialogue and rewards. The rail verifier now samples the same water beat as the worker. Both latter fixes postdate .150.

## Integrated checks

The 15 Node groups reported 3,692 tests, 3,682 initial passes and 10 failures. All ten passed after fixes or reruns. In particular the lazy-creature boot case requires a fresh process. The 75-test and 73-test follow-ups overlap these counts. Vehicle handling and its test changed during the run. The sources were modified concurrently, so these totals are not one clean frozen-revision pass.

Native .151 web and .152 desktop passed boot and package checks. The 1522 × 754 offscreen northern rail check at (14924, -3270) gave median / p95 / worst frame times of 12.7 / 23.2 / 29.5 ms, 5.0 ms median draw and 1.8 ms median update. All ten wave frames matched. Desktop .152 hidden 1762 × 938 results below. Each run covered 120 intervals and had no renderer errors.

| Route | FPS | Median / p95 / worst ms |
| --- | ---: | --- |
| Far | 21.17 | 48.8 / 59.3 / 74.5 |
| Cemetery regional | 14.35 | 67 / 96.1 / 126.2 |
| Reedwatch regional | 13.17 | 71.35 / 138.6 / 187.5 |
| Nearby | 19.42 | 49.9 / 94.3 / 124.9 |
| Nearby with two level 50 characters | 12.49 | 78.55 / 106.2 / 141.5 |

The geared case averaged 30.45 ms on subjects and 13.77 ms in simulation. A previous .150 geared run had timed out. No claim of focused FPS or hardware controller testing. The 30 FPS target remains open.

After .152 the extended Electron cabin walkthrough found that stale shore coordinates could trap both survivors and washouts. Recheck the saved landing before changing rooms, fall back to the same ground search as first entry and cache the actual arrival. All 15 whale tests passed including both blocked-landing paths. Muted Electron verified the climb, cabin, fishing and living escape. Native whale art is included. Unapproved image studies, local captures, profiles and feedback data stay out of the candidate.

## Replacement builds

Web alphav0.154 and Windows alphav0.155 were packaged from one modified snapshot of f939494705ad. The frozen source passed 104 targeted tests, including the shore regression, and 1,877 runtime files plus 7,959 imports passed validation. Fresh local iPhone-sized WebKit sessions booted /Wildbound/alpha/ and /Wildbound/releases/alphav0.154/ with matching versions, correct icon responses and separate manifest scopes. No live deployment was performed.

Use the Wildbound (alphav0.155) shortcut to Play Wildbound.cmd -BuildDirectory "dist\alphav0.155\Wildbound-win32-x64" with normal saves. Verified product, shortcut, launcher --check and muted lobby smoke with no renderer errors. The packaged resources passed the extended isolated whale walkthrough through living escape. Card and pet source files match both packages. Later outline and chess editing in the shared checkout is outside this snapshot.

## Recommended local desktop and release hold

The unbundled .155 terrain worker missed its first reply twice during a heavy warmup. Package alphav0.156 uses --bundle-terrain on the same modified frozen input as web alphav0.154. A paired comparison matched regional metadata and terrain images. First job 7.71 seconds original and 3.04 seconds bundled in that pair. The first hidden equipped run completed. Use **Wildbound (alphav0.156)**, normal profile, pointing at Play Wildbound.cmd -BuildDirectory "dist\alphav0.156\Wildbound-win32-x64". Manifest, executable product, launcher, shortcut and muted packaged smoke passed. The isolated packaged whale walkthrough passed including living escape. No physical controller or phone was used.

One initial foreground warmup lost focus and was excluded. The eight subsequent focused, muted captures passed movement, timing, focus, viewport, zoom, shadows and applicable camera, train and house combat checks. Screen 1762 × 938. The three held distant scenarios use the benchmark-only whale cooldown. No renderer errors. These are shared-machine measurements.

| Scene | Intervals | FPS | Median ms | p95 ms | Worst ms | Over 16.67 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| near-progressed | 120 | 12.19 | 83.5 | 113.1 | 144.2 | 120 |
| near | 360 | 15.88 | 64.0 | 92.3 | 142.8 | 360 |
| far-held | 120 | 27.28 | 36.4 | 56.8 | 78.2 | 118 |
| near-regional-held | 120 | 14.74 | 65.7 | 98.4 | 115.3 | 120 |
| cemetery-pair | 120 | 25.70 | 33.3 | 76.2 | 103.6 | 120 |
| cemetery-pair-regional-held | 120 | 21.37 | 45.5 | 59.2 | 83.0 | 120 |
| train | 120 | 10.31 | 75.4 | 203.2 | 253.7 | 120 |
| home-combat | 333 | 19.85 | 47.0 | 89.5 | 128.5 | 333 |

The equipped scene spent 38.01 ms on subjects, 12.71 ms on track and station drawing, 7.75 ms on simulation and 0.66 ms on the map per frame. Train subjects averaged 67.41 ms of the 78.41 ms draw. The 30 FPS target is unmet. Further outline rendering work and chess changes are in the shared checkout after the snapshot. Repeat the focused checks after integration. Publication to the source branch and Pages remains held for the historical performance report. No change to user saves or system sound settings.
