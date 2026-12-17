# A terrain freeze caused by remote butterfly placement

## Reproduction

[The .81 maximum-distance run](2026-12-16-minimap-stall.md) lost the
stream counters, then spent 3,043 ms on ten updates while the native
world count rose from 1 to 75. That build did not record the failure
reason. We now have an independent reproduction of the 74-record burst.

The first exploratory probe held references to the lobby players.
Nonpersistent expeditions clone those players. That probe saw 73 records
from butterfly placement, one from movement and a later enemy placement
spike. Discard its timings for the world-ends case. The checked-in replay
moves the actual expedition actors after entry and asserts that the two
remain more than 24,000 units apart. The closest separation was 24,535.

Use Node 24 from the project root. Both inputs are the modules in the
numbered packages. No save, canvas or renderer participates in this replay.

```
node scripts/project/compare-stream-fallback.mjs alphav0.86 alphav0.88 3
node --cpu-prof --cpu-prof-dir=test-output --cpu-prof-name=patrols-paired.cpuprofile scripts/project/compare-stream-fallback.mjs alphav0.86 alphav0.88 0
```

The replay uses seed 273, an inert worker, two locally ready player cells
and the regular worker-failure path at tick 120. Timing covers the next
200 updates at 1/60 second. A separate untimed comparison for attribution
captures the insertion stacks. All 74 new world records came from
diagon-critters.mjs in one .86 tick, two updates into the fallback. The
terrain queue prior to the failure had 17 jobs in .86 and zero in .88.
The failure is injected. This does not prove what stopped the .81 worker.
The original game had further queue traffic from drawing both views.

## Change and results

Each treasure clue tried up to five collision positions once per second
until it could be placed. Blocking a point can build several complete
regions when streaming stops. The animal already slept beyond its activation
distance, but placement ignored that distance. As in [Factorio's discussion
of unnecessary updates](https://www.factorio.com/blog/post/fff-421), the
first question was whether anything could use the result.

The revised scheduler keeps the site and phase until either player approaches
a possible stop or a camera can show one. It allows for the largest patrol
offset and the existing 40-unit drawing margin. Both split cameras can wake
sites independently. The original collision test, first legal stop, sprite,
motion, capture and departure logic still apply. Other discoveries cannot
shift the phases of sleeping butterflies. A blocked site keeps its one-second
retry. Camera-only placement can still trigger region work on a distant
camera jump. A full overview can make many sites visible simultaneously.
Changes to collision obstacles before first approach may affect which stop
is legal. The fix does not evict visited regions.

The first tracing pair is excluded. The three timed pairs alternate order.
All times are milliseconds on a shared i7-1365U system. Raw local records
are in test-output/patrols-paired.jsonl.

| Trial | Tick 121 .86 / .88 | Worst .86 / .88 | p95 .86 / .88 | 200 updates .86 / .88 |
|---|---:|---:|---:|---:|
| 1 | 1444.53 / 1.99 | 1444.53 / 4.83 | 3.17 / 2.73 | 1813.07 / 326.80 |
| 2 | 1321.73 / 2.69 | 1321.73 / 10.44 | 3.39 / 5.84 | 1747.92 / 639.40 |
| 3 | 1125.11 / 3.44 | 1125.11 / 7.92 | 2.13 / 4.22 | 1379.94 / 507.95 |

The affected tick fell from a median 1321.73 to 2.69 ms. All 74 records
were avoided. The total fell from 1747.92 to 507.95 ms at the median.
The ordinary tick median and p95 regressed in two pairs. Neither these
timings nor the isolated CPU profile can establish desktop FPS. The
separate profile counted 1014 inclusive samples in tickDiagonCritters
in .86 and 2 in .88. In .88, 41 of 550 game update samples included
setStat. Do not add overlapping parent and child sample counts.

## Fidelity checks

The digest for all 320 updates matched across the paired runs. It covers
player and enemy position, facing, health, state, movement, attack, IDs,
train travel and random state. This is a selected state comparison, not
a serialization of the whole simulation. The muted, hidden Electron test
used both packaged sets of modules with the native patrol and pixel recipe
drawing code. It rejected the first stop at alternate sites and checked
two camera views per pair, player approach, movement and a discovery.
All 400 frames and 8,294,400 pixels matched, including 29,043 nontransparent
reference pixels. See test-output/patrols-yotWDS/result.json.

```
node_modules\electron\dist\electron.exe tests/compare-monarch-patrols.cjs --mute-audio alphav0.86 alphav0.88
```

74 targeted tests passed, including camera margins, second-player capture,
respawn, blocked retry, phase preservation and stream failures. .88 passed
1,805 runtime syntax checks and 7,628 relative import checks. Its manifest,
launcher, shortcut and three changed file hashes were verified. Built from
modified 42689d8388a133656f40f0ad339c00668e54dc6b using the .86 opt-in
worker configuration. The same optional hunter gear warning remains.
The normal profile shortcut targets Play Wildbound.cmd -BuildDirectory
"dist\alphav0.88\Wildbound-win32-x64". No focused .88 FPS is claimed.
The previous full-game measurements and remaining checks are tracked in
[the work ledger](../WILDBOUND-CHECKLIST.md).

## Gear calculations in .89

The CPU profile above flagged setStat. Each request built a progress
display for every one of the 13 sets, including arrays of group checks
and a fresh Set of equipment each time. The game now indexes the fixed
bonus rules by stat at module load. It reads the current equipment on
each query. A second weapon in the same group cannot count twice. The
group scan ends as soon as success or failure is certain. This assumes
the gear definitions stay static after module initialization. Inventory
and equipment changes do not require an invalidation protocol.

43 targeted tests passed, including every subset of each set's groups,
duplicates, alternate items, simultaneous sets and removal in place.
The 14,000-query comparison checks full stat results across 14 outfits
and 10 keys, with sockets and a relic bag. It excludes the first pair,
then alternates execution order seven times. .89 won all seven pairs.
Median time fell from 189.42 to 22.15 ms. See test-output/equipment-paired89.jsonl.

The 810-update house split-combat replay also won all three timed pairs.
Median total time fell from 2778.863 to 2500.637 ms. Median tick time
fell from 2.602 to 2.307 ms and median p95 from 6.601 to 6.195 ms.
State hashes matched and both builds issued 5,610 movement and 5,358
projectile probes. One trial had worse p95 and another had a worse peak,
125.438 to 136.483 ms. See test-output/house-ticks89.txt. These are
simulation measurements only. The shared checkout also changed Brinebell,
meadow, tree clearance, northern geography and sand modules between builds.
The combat comparison alone cannot assign every timing change to gear.

```
node scripts/project/compare-equipment-stats.mjs alphav0.88 alphav0.89
node scripts/project/compare-house-ticks.mjs alphav0.88 alphav0.89 3
```

Desktop alphav0.89 uses the same modified source revision and opt-in
terrain configuration as .88. Checked 1,805 runtime files and 7,629
imports. Manifest, executable identity, shortcut, launcher, and hashes
of the equipment, critter, camera and benchmark modules passed. The
normal profile shortcut targets Play Wildbound.cmd -BuildDirectory
"dist\alphav0.89\Wildbound-win32-x64" with assets/wildbound-icon.ico.
The .86 to .89 muted patrol comparison again matched all 400 frames
(test-output/patrols-2lYmMF/result.json). No full test suite or foreground
FPS is claimed. The .83 player session was running during this work.

The final .89 check matched all 384 zombie silhouette bounds exactly.
The .86 to .89 forced failure replay (one tracing and one timed pair)
again fell from 74 to zero new records. Tick 121 took 824.94 and 1.43
ms respectively in the timed pair. Median tick time increased from 1.37
to 1.81 ms. p95 fell from 4.68 to 3.81 ms and the .89 peak was 8.04 ms.
See test-output/patrols89.jsonl. The next physical test should run
node scripts/project/run-desktop.cjs alphav0.89 and then the same command
with home-combat, in a clear foreground session. Preserve the .86 control.

