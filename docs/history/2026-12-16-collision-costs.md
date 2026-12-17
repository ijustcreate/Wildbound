# Collision work and the desktop frame budget

## Reproduction

Build alphav0.80 comes from modified source at 42689d8388a133656f40f0ad339c00668e54dc6b.
The normal desktop shortcut runs Play Wildbound.cmd -BuildDirectory
"dist\alphav0.80\Wildbound-win32-x64". The launcher, manifest, executable metadata
and six changed runtime files were verified. The packaged gameplay harness
matches .79. A concurrent change supporting zero-zombie diagnostics in the
working copy came after packaging. Further siege-sheet work in the live
checkout is outside this build. Use packaged files to reproduce the results.
The 144 focused tests passed, followed by 21 targeted test passes after
the worker request change. Those sets overlap. The full suite was not run.

- Run `node scripts/project/compare-house-ticks.mjs alphav0.79 alphav0.80 3`
  from the repository root. The benchmark uses the same seeded 810 updates
  per build and compares a SHA-256 digest of player and enemy positions, motion,
  health, combat fields, random state and train travel at each warm-up tick.
  It checks final positions, combat outcomes and explored cells on timing runs.
  The second build goes first on alternate trials. Each 30-tick block also
  reverses order to reduce bias from changing system load. This replay excludes
  graphics and uses Node's synchronous terrain path.
- Run `node scripts/project/compare-region-queries.mjs alphav0.79 alphav0.80`
  to time 200,000 collision region probes across four loaded cells. The test uses
  a stub worker and the actual scheduler. It counts hits and verifies that
  the request queue stays empty. It excludes worker preparation and image drawing.
- Run `node scripts/project/run-desktop.cjs alphav0.80` for six packaged
  scenes and add `home-combat` for the route with two fights. Only count
  focused, muted results with a matching build and no renderer exceptions.
  Exit status 1 can also mean that frames missed the budget. Check the reports.
  Use `node scripts/project/run-desktop.cjs alphav0.80 --resume` to retry
  interrupted scenes. It preserves matching full-length results and writes
  their original modification times to retained.jsonl in the run archive.
  For an entirely fresh comparison omit that option.

## What changed

[Factorio's roboport optimization](https://www.factorio.com/blog/post/fff-421)
skipped work on inactive objects. Wildbound applies the same idea to unchanged
coordinates and completed region requests. [Godot's Polygon2D work](https://godotengine.org/article/rendering-cpu-optimizations/)
reuses storage when geometry permits. Here the reusable data is the list
of possible colliders. Only the measurements below pertain to Wildbound.
The other candidates remain in the [rendering inventory](2026-12-16-paint-experiments.md).

Movement now checks only axes whose clamped coordinates change. The exit
route required 5,881 movement probes instead of 7,033. There were still
5,358 projectile probes. Trees, ruins and coastal scenery use the original
rounded footprint, with an early miss on either axis. Only overlapping corners
need a length calculation. Chipped rocks still shrink and strict tangency
still permits passage. A station validates the geometry fields directly
instead of allocating joined strings every time.

Combat reuses a bounded set of 128 nearby wall, door and furniture lists
per house. A new combat scope validates object identity and geometry, including
in-place edits. Live openings, damage and elevation still determine actual
collision. The structure revision continues to invalidate lists within a scope.
Objects moved by a new system during a combat scope must keep reporting a
revision, as with the prior per-scope index.

Ray samples no longer submit a duplicate worker request in Wild Lands.
The scheduler remembers one cell key per stream. It checks readiness every
time and skips queue and eviction work only for a completed boolean flag.
Losing that flag, entering another room or changing cells causes a fresh check.
Bitmap and geometry payloads still have their normal eviction policy.

## Controlled measurements

The initial whole-route trials were noisy. The straight-axis change alone
reduced probe count but lost one of two timings. With structure reuse,
the median across five pairs was 4,140 versus 4,127 ms, too close to interpret.
Interleaving the same two simulations every half-second of game time then
gave the following medians over three timed pairs. The candidate won each
timed pair on total simulation cost. The final worker shortcut only applies
when a worker exists and is measured separately.

| Metric | .79 | Candidate |
|---|---:|---:|
| 810 updates, ms | 3656.74 | 3248.67 |
| Movement probes, total ms | 1648.26 | 1437.60 |
| Projectile probes, total ms | 180.29 | 135.50 |
| Median tick, ms | 3.25 | 2.72 |
| p95 tick, ms | 5.93 | 5.14 |
| Mean tick over last 270, ms | 3.95 | 3.07 |
| Worst tick per run, median ms | 700.23 | 784.78 |

The peak got worse. A faster typical tick does not establish stable pacing.
The ready-region microbenchmark took 107.14 versus 4.37 ms for 200,000
checks across 11 timed samples. The acceleration applies to that operation
alone. The actual frame benefit depends on the number of region probes.
A separate repeat loading both numbered packages measured 198.69 versus
13.06 ms (15.2×). The large absolute timing variation is another reason
to report these paired tests separately from desktop FPS.

## Rendering experiments rejected

The .78 train CPU profile spent about 45% of its measured samples under
outline layer assembly. The window was unfocused. This suggests a target
and cannot establish FPS. The .77 house profile also showed collision
work under movement and combat. The last accepted .79 renderer remains
in place. Four smaller scratch surfaces changed 46,663, 20,763, 1,111 and
118 pixels in the ten-resident lab. Delaying disjoint part copies removed
only two of 423 image copies and changed seven pixels. None of those
experimental renderers was packaged.

## Packaged results

Muted Electron at 1762 × 938, zoom 1, shadows on, two players, Intel Core
i7-1365U and Iris Xe. Each valid test held focus. The six used 960 intervals
after warm-up and the house used 230. **All 1,190 exceeded 16.67 ms.**
These are draw intervals, not hardware display presents. Separate concurrent
tests caused some retries. Both sides saw varying load, so these observations
cannot establish how much of a change was caused by the collision patch.
Electron emitted a GPU command buffer warning around teardown on the two
Reedwatch runs. Neither reported an in-game exception.

| Scene | .79 FPS | .80 FPS | Median ms | p95 ms | Peak ms | Mean subjects ms | Mean sim ms | Peak distance |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Reedwatch | 4.61 | 9.84 | 97.5 | 138.3 | 208.7 | 65.77 | 11.87 | 179 |
| Cemetery | 9.93 | 7.53 | 132.4 | 167.5 | 193.1 | 75.65 | 33.91 | 195 |
| Train, cars 0 and 4 | 4.31 | 6.26 | 146.2 | 314.3 | 396.7 | 99.53 | 9.88 | 1271 |
| Reedwatch distant | 5.41 | 7.36 | 140.7 | 165.7 | 183.4 | 74.32 | 15.42 | 16197 |
| Cemetery distant | 11.06 | 13.16 | 74.8 | 119.8 | 133.0 | 28.99 | 16.71 | 17983 |
| World ends | 13.04 | 17.21 | 57.5 | 79.0 | 134.4 | 0.90 | 7.00 | 24683 |
| House split combat | 7.91 | 17.12 | 54.3 | 87.0 | 133.0 | 23.04 | 11.60 | 2302 |

**Priorities from these runs**

1. Drawing subjects used 283.8 ms of the train's worst interval. Even a
   hypothetical zero cost for subjects leaves 60.16 ms of mean interval
   time there if all else stays constant. Test the layer copies against a
   GPU trace with the original filters, outlines and blend order.
2. At opposite world edges, terrain used 95.2 ms in the worst interval.
   Another 21.40 ms per frame on average fell outside timed draw and
   simulation. A compositor trace could separate queue waits from OS
   contention. Cold draws still reached 2,562 ms in Reedwatch.
3. Simulation averaged 33.91 ms in nearby Cemetery. Time catch-up ticks
   separately from the cost of each tick. Retest that regression under
   alternating controlled loads before attributing it to any change.

House combat finished at tick 811. Both players started at (8200,7050),
took opposite exits, and defeated the two staged slimes on ticks 454 and
414. The southern player reached beach ground. The northern path reached
the north wilderness waypoint while still classified as house ground.
In thirds of the draw count, FPS was 16.94, 18.35 and 16.21. Mean simulation
time per tick was 2.83, 3.71 and 3.39 ms. Mean subject time rose from 20.08
to 26.05 ms from middle to end, while the minimap went from 0.23 to 0.25 ms.
The minimap averaged 0.28–0.88 ms across all seven scenarios. Ready stream
data grew from 1.9 to 25.5 MiB on this traversal. Growth while entering new
areas alone does not prove a leak. A return loop and eviction trace are
needed to test retention.

The retained six reports are in test-output/runs/alphav0.80/resume-H234gY
and combat is in repeat-cDBF3P. Run tests/compare-moving-cast.cjs in Electron
with --mute-audio --aboard alphav0.79 alphav0.80. All 18 frames matched
pixel-for-pixel. Run tests/review-undead.cjs with --mute-audio alphav0.80.
Across four variants, eight headings, four poses and three zooms, all 384
cached silhouette bounds matched the live rig with zero pixels of deviation.
The latter compares edges, not every interior pixel. The Bellkeeper uses its
own larger rig in this package.
The staged homestead preview in test-output/undead-alphav0.80-scene.png
shows the player, three ordinary zombies, the red-scarf runner and the boss.

