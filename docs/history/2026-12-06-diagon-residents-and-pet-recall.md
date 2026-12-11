# Diagon Alley resident rendering and companion slots

The Alley shares identical skeletal pose samples within a draw pass, combines pixel spans that land on whole device pixels, and skips light occlusion queries below the visible contribution threshold. Residents retain their live animation timing, lighting, wardrobe layers, and draw order.

| Scene | Median CPU draw before → after | p95 CPU draw before → after | Worst before → after |
| --- | ---: | ---: | ---: |
| South, Ember’s reported position | 45.2 → 41.4 ms | 81.8 → 71.8 ms | 113.1 → 92.1 ms |
| North, Mage Garden approach | 51.4 → 43.1 ms | 87.6 → 67.8 ms | 107.9 → 76.2 ms |

The muted Electron comparison ran 110 warmed samples per location and variant on the Core i7-1365U with Iris Xe. Each run had one explorer, one view, dynamic shadows, and a 1524 × 780 canvas. All 40 paired animation captures matched pixel for pixel. The first cold south draw still took about 850 ms. The report contains CPU timings and no display FPS measurements. Raw data and profiles are in `test-output/diagon-resident-optimization/paired/`.

Each explorer now has one active summoned or tamed companion and one shared slot for a normal charm or Ritual Dagger companion. The debug Friendship Wand supports six additional charms per explorer. Extra legacy companions are kept in reserve when their slots fill. Distant companions and ones that stop making progress blink back to a clear position. Recall also transfers eligible companions from stored expedition scenes.

The 94 focused tests passed. The packaged art passed 164 muted Electron resident checks with no renderer errors. Ember’s current expedition checkpoint restored in an isolated session and kept the active companion through three game updates.

Desktop build `1.2.356` was packaged from modified source at `bbfb9f783e6b0df790e82644dd0acf1288bdbfc5`. All touched runtime modules match the package by SHA-256, and the exact executable passed the muted boot check. The normal-profile shortcut `Wildbound (alpha_v0.1) [1.2.356].lnk` targets `Play Wildbound.cmd -BuildDirectory "dist\1.2.356\Wildbound-win32-x64"`. The active game and save were left open and untouched.
