# Finding your way around Wildbound

Use `npm run project` to see all areas. Add a name, as in `npm run project -- train`, to list its entry points and exact tests.

If only Node is on PATH, use `node scripts/project/areas.cjs train` to inspect or `node scripts/project/areas.cjs --test train` to run. For the project check run `node --experimental-vm-modules scripts/check-syntax.cjs` and `node --test tests/project-layout.test.mjs`.

## Technical director · follow a frame

Start at [main.cjs](../main.cjs) for Electron and [app.mjs](../app.mjs) for the game loop.
The [train scene](../src/train-world-art.mjs) coordinates the world passes.
Keep placement, camera, input and simulation in their owning systems. Put local painting details next to the area they serve.

| Area | Begin here | Detailed drawing |
|---|---|---|
| Characters | [Animation](../src/animation.mjs) and [outline](../src/explorer-outline.mjs) | [Face and crop helpers](../src/rendering/characters) |
| Reedwatch | [Composition](../src/reedwatch-art.mjs) | [Marsh, buildings, shrine and water](../src/regions/reedwatch) |
| Sister temple | [Composition](../src/sister-temple-art.mjs) | [Stone, inlay, relics and shared drawing primitives](../src/regions/sister-temple) |
| Cemetery | [Lighting](../src/cemetery-lighting.mjs) | [Doors, spirits and trees](../src/regions/cemetery) |
| Train | [Streaming](../src/railway-stream.mjs) | [Gangways and exhaust](../src/rendering/railway) |
| Grass | [Field renderer](../src/grass-field.mjs) | [Chunk indexing and GPU batches](../src/rendering/grass) |

## Technical artist · follow an asset

1. Start with [the art workflow](../.agents/skills/wildbound-art/SKILL.md), [reference and review material](art) and [player sources](../art/player). Compare at native camera scale before changing authored content.
2. For motion use the [rig guide](../RIG_WORKFLOW.md) and shared [rig definitions](../authored/rigs.json). Local drafts and saves belong to the selected profile. Preserve them separately.
3. Keep shipped files in [assets](../assets) and procedural drawing in the relevant source area. Edit source, never a numbered package. Run `npm run test:area -- content characters` and inspect the result in muted Electron.

## Release engineer · follow the evidence

- Run `npm run check:project` for syntax, relative static imports and navigation checks. Dynamic paths, workers and visual output need runtime checks.
- Run `npm run test:area -- reedwatch cemetery train grass` for a focused subset. Use `npm test` for the full suite.
- See [desktop handoff](DEVELOPMENT_HANDOFF.md), [release reports](releases/README.md), [current checklist](WILDBOUND-CHECKLIST.md) and [measurement history](history/2026-12-16-paint-experiments.md).
- Compare gameplay with the same hardware, canvas, scene, players and settings. Keep generated reports under ignored `test-output`. Include failed trials and the fraction of frames over budget.

### Reproduce the six-scene desktop report

From the repository root, use the shortest check that exercises the change.

| Question | Command |
|---|---|
| Did the clothing mesh emit the same painted rectangles? | `node tests/compare-robe-mesh.mjs dist/alphav0.74/Wildbound-win32-x64/resources/app` |
| Did the moving characters and their shadows match the reference? | `node_modules\.bin\electron.cmd tests/compare-moving-cast.cjs --mute-audio alphav0.74 source` |
| Which actors cost the most near Reedwatch? | `node scripts/project/run-desktop.cjs alphav0.77 near` |
| Does the numbered build meet the gameplay budget in all six scenes? | `node scripts/project/run-desktop.cjs alphav0.77` |
| Can two players leave the house, separate, fight and keep moving? | `node scripts/project/run-desktop.cjs alphav0.77 home-combat` |
| Where does the time go across thirds of each run? | `node scripts/project/frame-budget.cjs dist/alphav0.77/Wildbound-win32-x64` |
| How does that change during the house run? | `node scripts/project/frame-budget.cjs dist/alphav0.77/Wildbound-win32-x64/test-output/gameplay-fps-home-combat.json` |
| Do continuous and tiled terrain queries match the old game? | `node tests/compare-coast.mjs dist/alphav0.76/Wildbound-win32-x64/resources/app` |
| Are injured enemies duplicated on return? | `node --test tests/coop-retention.test.mjs` |
| Which frames stalled, and where on the train route? | `node scripts/project/slow-frames.cjs dist/alphav0.78/Wildbound-win32-x64/test-output/gameplay-fps-train.json` |
| Are the train idle gestures still identical? | `node_modules\.bin\electron.cmd tests/compare-moving-cast.cjs --mute-audio --aboard alphav0.77 alphav0.78` |

The actor probe in .75 and newer uses 18 ready warmup draws and 48 measured intervals. It instruments individual actor calls and writes a separate file. It cannot certify FPS. Use `train`, `cemetery-pair`, `near-regional`, `cemetery-pair-regional` or `far` for another probe.

Append `--repeat` to a single scene command to use its normal duration. The extra house test always runs a full scripted journey. It uses an unlocked expedition with map discovery active and two staged board slimes. After 30 ready warmup draws it follows both players for at least 810 fixed simulation ticks. See the route records for areas, terrain, distance and combat. A failed route must be reported separately from a missed FPS budget.

The frame report groups intervals by count. The map is part of draw time. The subjects stage includes more than character art. The gap includes work outside simulation and draw. The half and zero subject columns subtract hypothetical savings with all other costs fixed. They do not predict how simulation catch-up or GPU scheduling would change. For a single archived report pass its JSON path. Retention counters start with .77.

For .78 pass `alphav0.78` to the same commands. The slow-frame report shows a train travel offset from the start of the test, including warmup, or a simulation tick on the house route. With a matching JSON.cpuprofile beside a profile run, it also ranks sample time by function. The profile start and renderer clocks are approximately aligned. Instrumentation changes the timings. Keep those reports separate from the normal FPS measurements.

The full runner starts the packaged game once per scene, sequentially, with fresh temporary profiles. It saves prior and new reports separately in a unique directory under `test-output/runs`. Keep the game focused and avoid other heavy workloads. Each row reports the worst interval, dominant stage, missed frames and elapsed test time. A nonzero exit indicates an invalid run or one or more late intervals. Look for the final late count to distinguish these cases.

With an allocated build, use the numbered executable and `--gameplay-fps-test --mute-audio`. This mode selects a temporary profile. Run one scene at a time with the game focused. The six additional argument sets are `--near`, `--cemetery-pair --quick`, `--train --quick`, `--near --regional --quick`, `--cemetery-pair --regional --quick` and `--far --quick`. Preserve previous reports before repeating a scene in the same build. Omit `--quick` to extend the short cases.

Run `node scripts/project/desktop-report.cjs dist/alphav0.74/Wildbound-win32-x64 --require-60` from the source root. The check requires the scene metadata introduced in alphav0.74. It rejects incomplete coverage and exits unsuccessfully for any late post-warmup interval. Cold draw duration includes the first draw. Warmup gaps measure intervals between completed draws and therefore exclude that first draw. Neither is included in steady FPS.

Run `node scripts/project/compare-stream.mjs dist/alphav0.72/Wildbound-win32-x64/resources/app` to compare simulated cache pressure and time patch membership in isolation.
