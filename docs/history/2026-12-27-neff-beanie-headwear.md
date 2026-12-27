# Four Neff knit beanies

Base: clean detached release source `80e453ed437ac34394525fda245396fac5cd7a54` (Desktop Alpha 285 / Web Alpha 286). This is an isolated source patch, not a packaged or published release.

## Gameplay

- Olive, Charcoal, Marigold and Plum are ordinary nonstacking, wearable head items (Armor +1, 0 sockets). Their IDs are `neff_beanie_olive`, `neff_beanie_charcoal`, `neff_beanie_marigold` and `neff_beanie_plum`.
- Madam Malkin's clothing shop in Diagon Alley sells each for 16 in-game gold. Existing expedition stores append the new offers once, without replacing their previous stock. The standard head slot, backpack, item drop/collect and character profile paths handle the new IDs. These supply-only items do not dilute unrelated combat loot.
- The original code-native artwork is a short knit cap with soft crown and folded cuff instead of a brim, a few deliberate wool stitches and a plain woven tab. No third-party graphic or logo source is included. The olive finish matches the requested Felix character look.

## Native art workflow

Reference: the existing Linen Cap and Santa Hat skull anchors and current project-native character rig. Five hand-fitted view geometries turn to all eight facings with constant screen-space upper-left light and a front tab that disappears around the rear. Inventory uses separately authored 48px artwork and a reduced 24px ground icon; not an enlarged worn stamp. No authored custom artwork was overwritten.

Initial visual review beside the Linen Cap showed the cuff projected too far like a brim. The first correction widened/lengthened the scalp-fit crown and removed the ledge; the second softened the folded seam and tuned the cuff ribs so the hat reads as knit cloth without sacrificing face/head clearance. Final native character sheet shows all colors and directions, long/curl/mohawk hair while walking and gameplay-scale running. Cloud visual review used the actual shipped `loadProjectRigs`, humanoid asset load, and `drawPlayer` renderer rather than an external likeness mockup.

## Verification

- 14/14 focused `node --test tests/neff-beanie.test.mjs tests/equipment-actions.test.mjs tests/wizarding-shop-goods.test.mjs` pass: variants/slots/swaps, material and native-resolution icon, all directional anchor translations and dyes, old-shop append/no duplicate, normal merchant purchases and transfer, actual ground drop/collect, profile capture/load/assign, and equipment regressions.
- Muted isolated Chromium (131) canvas fixture using true authored project rig revision 1 and gameplay scale 0.75728: 72 displayed review poses, plus 960 sampled render poses (all 4 colors × 8 facings × idle/walk/run/jump-air/slash/sleep × 5 phases). At least 94 matching cloth pixels per sampled frame, all four actual inventory canvases 48×48, no page errors. Use `tests/neff-beanie-native.browser.html` in an isolated served checkout; `tests/verify-neff-beanie-native.cjs` for muted Electron once available.
- Art resolution audit ran with its output outside the project; all four inventory IDs are Native 48×48. The audit is from the sparse development checkout, not a complete project-wide asset count.
- Existing `tests/gear-art.test.mjs` and `tests/native-art.test.mjs` were compared against a distinct copy of exact pristine base files. The same three pre-existing failures occur before and after: fractional pixel assertion from Grey Alien head, pink hockey skate cuff on side-facing idle, and stale legacy inventory classification list (unrelated recent item IDs). New beanies are explicitly excluded from the fallback classifier and separately validated. No unrelated tests relaxed.
- The Windows desktop/Electron package, actual physical controller, and full installed mobile Safari release remain unverified. Do not claim a release before the parent integrates and runs the matching native and web publication workflow.
