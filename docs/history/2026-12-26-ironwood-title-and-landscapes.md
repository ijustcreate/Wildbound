# Ironwood Siege — arcade art and four fantasy stages

December 26, 2026 — Alpha270 staging; BUG-01253 and BUG-01259.

## Art direction

Original 1980s heroic arcade-box composition: the muscular Wildbound explorer with amber scarf, green tunic and silver blade, surrounded by skeleton, specter, imp, wolf and crowned stone king. The cover uses an original generated illustration converted to a 384 x 216 indexed pixel bitmap with 128 colors; the visible beveled pixel lettering, start plaque and instructions are drawn natively. No third-party cover art or audio was used. Reviewed the local art guide, established native cabinet viewport and existing reference-review catalogue (no prior arcade artwork-specific critique found). The cover is 50,987 bytes; SHA-256 87301d691fd0eb6563381e10461874c9a49619e26f288121a56a342901a3e298.

Native stage painters give Bramble Road a forest horizon with pines and deciduous branches; Ruined Crossing a river and masonry arches; Roots of Night twisted trees, subdued purple light, crystal and mushroom highlights; Ironwood Keep a fortified keep wall, banners, portcullis and torches. Cached distant/middle/near fixed-pixel strips scroll at different speeds; ground and gate follow the actual world camera. Existing gate geometry, movement, collision, combat, audio and save logic are unchanged by the art pass. Actor lanes are deliberately brighter than the silhouettes and free of misleading terrain obstacles.

## Changes and review

- `assets/felix-arcade/ironwood-siege-cover.png`; `src/felix-arcade-ironwood-art.mjs`; isolated import/load/title/backdrop changes in `src/felix-arcade-ironwood-siege.mjs`; title-only hitbox CSS in `src/felix-arcade-cabinet.css`.
- Refined subtitle plate and raised PRESS START prompt to avoid clipping; aligned invisible interactive hit area with the visible plaque. Hero selection remains independent and opens normally.
- The final native screenshots were inspected for title hierarchy, visible control deck, actor contrast, stage environment consistency and distinct silhouette horizons. The first portrait capture had an offscreen Electron compositor resize mismatch; recaptured in a fresh portrait-sized window instead of cropping the desktop render.
- `tests/felix-arcade-ironwood-art.browser.html` and `scripts/verify-ironwood-title-art.cjs` use muted Electron, isolated profiles and disposable game fixtures. All eight checks passed, including desktop and portrait 16:9 screens/deck, press-start alignment, actual selection/start flow, all four different stage hashes and changes during camera motion, and no renderer errors. Four stage PNGs, raw cover-title and full cabinet screenshot receipts under `test-output/ironwood-title-art/`.
- 21/21 focused Ironwood Siege, enemy animation and hero tests passed. Existing `native-art.test.mjs` has an unrelated stale inventory icon ID fixture (books/hockey/other items) and was not modified. No user save, current installation, package or publication changed.