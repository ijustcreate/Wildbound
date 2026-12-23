# Frostmere lodge and trail shores

Reproduced both of Felix's exact annotated screenshots in the Alpha216 native renderer. The western lodge (7200,3700) has an ordinary procedural winter basin (6832,3648) clipped by the forest transition, exposing water in odd patches under the trees. The eastern lodge's separate pond (8432,3648) overlaps the diagonal dirt trail's paint.

In the native region generator, replace only the first basin's ice with snow using a bounded elliptical apron. Existing native forest/snow transition art blends the materials, and both worker terrain and collision share this immutable terrain. Preserve every other pond. At the second basin, retain the water and use a narrow surveyed trail clearance with slight local edge noise to replace only the near-trail surface with snow. Existing native ice stencil scallops the edge; no transparent road paint lies over water. Main authored northern lake and rail/platform water remain untouched. Only two generated regions do additional terrain checks; no per-frame scan/cache expansion.

- Unit: 5/5 including new area samples, preserved lodge/core, actual rail swim/covered station and Three Broomsticks regressions.
- Native Electron: baseline 2/2 actual annotated locations (screenshot exact), candidate 9/9, 0 renderer errors; actual torch held and walking across former west fringe remains dry; hits cannot crack it, and second pond/rail/main lake remain functional.
- Native before/after screenshots: `test-output/frostmere-lodge-fringe/{before,after}/{01-western-lodge,02-eastern-lake-path}.png`; inspected exact images after changes.
- Scope: `src/wild-native-biomes.mjs`, `tests/frostmere-lodge-fringe.test.mjs`, `scripts/verify-frostmere-lodge-fringe.cjs`. No live saves or web/GitHub.
