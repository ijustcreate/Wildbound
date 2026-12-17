# Thirteen ways to draw Wildbound faster

These are proposals and experiment results. The papers and developers tested other systems. Their speedups do not predict our FPS.

## First remove repeated work

1. **Keep two drawing boards.** Give tall hats a 432-pixel board and ordinary outfits a 288-pixel one. Keep both and share one GPU output. [Factorio's texture streaming work](https://www.factorio.com/blog/post/fff-264) shows why allocating graphics storage repeatedly is costly. Our test alternates sizes and checks for old pixels around the smaller figure.
2. **Keep the puppet.** When a joint moves, update only the affected geometry. [Godot's animated polygon demo](https://godotengine.org/article/rendering-cpu-optimizations/) went from 28 to 83 FPS after changing how it updated the mesh. Test idle villagers before moving on to sword swings.
3. **Remember unchanged clothes.** Compare a boot's local drawing instructions, material, pose, scale and subpixel offset. On a match, move its finished pixels. Guard against hash collisions with an exact check. [Rendering Elimination](https://arxiv.org/abs/1807.09449) used signatures to identify redundant tiles.
4. **Paint a crowd in one trip.** Send the graphics chip a list of pieces and their placement. Keep the original order wherever pieces overlap. [Cold Bytes Games](https://www.coldbytesgames.com/blog/sprite_pipeline/) compared ways to send sprite data. [Godot's 2D batching tests](https://godotengine.org/article/gles2-renderer-optimization-2d-batching/) explain which draws can share work. A first Wildbound layer sheet changed pixels and failed.
5. **Skip the blank corners of a sword.** A diagonal blade occupies a few short strips in each row. Store only those runs when they cost less than a rectangle. See the [ETH Zürich sparse strips thesis, 2025](https://ethz.ch/content/dam/ethz/special-interest/infk/inst-pls/plf-dam/documents/StudentProjects/MasterTheses/2025-Laurenz-Thesis.pdf) and [Linebender's 2026 implementation update](https://linebender.org/blog/tmil-25/).
6. **Check only possible edges.** Mark outline candidates around coverage, material and part changes, including the two-pixel halo. Keep color changes inside one part, such as facial details. This extends the same sparse-strip idea. Compare the cost of marking edges against the saved shader work.
7. **Skip fully hidden cloth.** A belt pixel behind a completely solid coat contributes nothing under normal source-over blending. Keep it whenever alpha, filters or special blending make the answer uncertain. [Semantics for 2D Rasterization, 2026 preprint](https://arxiv.org/abs/2603.23696) explains why the conditions on a graphics rewrite matter.

## Share work across views and time

8. **Share one pose across cameras.** Reuse the unlit character only when both views need identical art. Apply local light and clipping separately. [Stable Sample Caching, 2025](https://diglib.eg.org/items/73945a41-55dd-4a5d-8491-7909e08d20da) separates visibility and shading across views in a different rendering system.
9. **Let the water borrow the actor.** Extend the existing single-pose reuse to several overlapping reflection donors. Look up the exact pose before rippling it. [ReFrame, ICML 2025](https://proceedings.mlr.press/v267/liu25a.html) studied reuse of neural renderer layers. Its approximation is unsuitable for our exact-pixel goal. Test only exact input matches.
10. **Use the tracks as a forecast.** Request images for the upcoming bend while the train is still on the straight. Keep both possible routes near a switch until the choice is known. [Disney's SIGGRAPH 2025 streaming paper](https://www.yiningkarlli.com/projects/gpuptex.html) separates the full texture library from what the GPU needs now.
11. **Stagger heavy deliveries.** Prioritize both visible views, then use spare time to upload future scenery. Keep a synchronous correctness fallback for a visible miss. Track worst frame and missing imagery together. [Factorio's streaming experiments](https://www.factorio.com/blog/post/fff-264) describe the risk of a stall when a sprite first appears.
12. **Store neighbors together.** Keep the objects from one train stop in nearby memory, process them together, and preserve the final painting order. [LIBRA, MICRO 2024](https://webs.um.es/jlaragon/papers/tomas_MICRO24.pdf) studied locality-aware scheduling in graphics hardware. Wildbound can test the idea in its own data layout.
13. **Make the old renderer the referee.** Run both versions on the same moving characters, warm both first, and count every changed pixel. [The 2026 rasterization preprint](https://arxiv.org/abs/2603.23696) uses formal reasoning to check replacements. Our image comparisons are empirical and can miss rare cases.

## Two useful game developer reports

- [Factorio's 2.0 optimization notes](https://www.factorio.com/blog/post/fff-421) report reducing the time for one subsystem from 1 ms to 0.025 ms per tick in a playtest save by letting idle structures wait for events. Apply that idea to appearance data. Changes to dyes, equipment or editor revisions can wake up the relevant cache. Keep animation clocks running.
- [Mira's game development log](https://mirasantalucia.com/devlog-the-epic-quest-for-optimized-bullets-and-grass/) reports going from 18 FPS to a stable 60 using GPU instancing and simpler collision math. For Wildbound, test repeated decorative shapes and sprite instances before touching gameplay collision rules.

## Measured local experiments · BUG-00385 and BUG-00384

Use the local Electron binary with scripts/paint-lab.cjs --mute-audio dist/alphav0.71/Wildbound-win32-x64/resources/app/src/explorer-outline.mjs src/explorer-outline.mjs. This routes the real player painter to each module only in an isolated test window. Warm it twice before scoring, rotate the order, test ten Reedwatch residents, compare RGBA and write raw stage samples to test-output/paint-lab.json. The first identical-code control differed by 24 pixels until shared caches were warm. Cold-start correctness needs separate tests. End time includes readback. Submit time ends when the CPU submits its work. Neither equals gameplay FPS.

A paired seven-round test of the retained version measured median end time 34.2 to 31.3 ms for ten actors, CPU submission 28.1 to 24.6 ms and outline setup plus finish 7.3 to 2.1 ms. Art itself rose from 14.1 to 15.2 ms. Stage medians are not additive. Fixed large boards, a single large layer sheet and an incorrect viewport origin changed pixels. Separate WebGL contexts would spend more context slots. The retained approach keeps native-size 2D boards at both sizes and one fixed GPU output, sampling only the correct lower-left viewport. The extra 288 × 288 layer, ID and color buffers cost about 0.95 MiB before driver overhead, plus keeping the 432 output warm.

## Build and testing · BUG-00379 and BUG-00273

Windows Electron alphav0.72, modified source at 42689d8388a133656f40f0ad339c00668e54dc6b. Normal profile shortcut Wildbound (alphav0.72).lnk targets Play Wildbound.cmd -BuildDirectory "dist\alphav0.72\Wildbound-win32-x64". Verified hashes of renderer, animation, main entry and gameplay probe, executable metadata and launcher. Focused tests passed 22/22 and 1786 runtime files passed syntax checks. The full suite was not rerun. The 176-pose sheet and 80 synthetic comparisons against alphav0.70 matched exactly. Untested poses and hardware may differ.

Run tests/summarize-gameplay.cjs with Node and one or more reports from the executable's test-output folder. The script rejects unfocused or errored reports and identifies the worst draw interval and dominant stage. The residual other category includes all time outside timed draws and simulation. All cases use the live game loop, muted isolated profiles, a 1762 × 938 canvas, 1× zoom, Intel Iris Xe and shadows. Short tests sample part of a route. Timing includes scheduling between draws but excludes warmup and does not measure physical screen scanout.

| Scene | Intervals | FPS | p95 ms | Peak ms |
| --- | ---: | ---: | ---: | ---: |
| Reedwatch nearby | 360 | 10.79 | 133.5 | 148.9 |
| Reedwatch distant | 120 | 12.54 | 126 | 137.9 |
| Cemetery nearby | 120 | 34.38 | 42.4 | 58.9 |
| Cemetery distant | 120 | 32.66 | 44 | 51.7 |
| Opposite ends of the moving train | 120 | 10.91 | 161 | 207.5 |
| Opposite world edges | 120 | 37.10 | 36.5 | 44.2 |

The near Reedwatch result improved from 8.97 FPS over 360 intervals in alphav0.71. Short trials are not directly comparable with the previous 360-interval runs. 959 of 960 intervals missed 60 FPS. The worst train interval included 184.6 ms drawing subjects. The next high-value experiment is removing repeated work inside articulated part painters. Separate pose calculation from rasterization and verify cache hits using exact commands.
