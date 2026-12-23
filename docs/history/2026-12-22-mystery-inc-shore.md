# Greywake beach beside Mystery Inc. — December 22, 2026

Source baseline: exact packaged desktop Alpha196, source commit 4a27997fc8ce62c7bcea0144b0fe8192d96d1301 (modified source). User described the shoreline near the Scooby gang as looking bad without a specific screenshot; the native views establish the visual defects, not a claim to know the user's precise objection.

## Native review and refinements

- Before: rapidly repeating teeth and high-frequency bends along the broad beach, angular dark damp-sand peaks, relatively uniform dry sand, and exposed dark rock shapes along the western surf.
- First correction: replace the high-frequency sine saw with long, uneven banks and gentle small variations. Monotonic interpolation carries the original authored coastal anchor points into a single precomputed world-space profile used by terrain queries, depth tint and cached sand. Fine/coarse world-locked texture, a dithered drying band and tiny sparse shell/pebble fragments improve readability at player scale. No new props/colliders, no changes to gang positions.
- Second refinement: the cached lower mountain rock toe protruded into the water on the west. Clip that fixed raster paint to the same dry bank so it cannot overpaint swimmable shelf. The live overview uses the refined profile rather than independent chords. No runtime per-frame geometry generation.
- Visual reference: actual Greywake, existing Wilds beach material and moving ocean wash (no matching reviewed shoreline pin in local reference library). Reviewed the same native gameplay camera and player size at the Mystery Inc. group, wide beach, west entrance path and east shoreline before and after.

## Verification

- 42 of 43 focused and adjacent Node tests passed; the sole failure in old wild-mountain quest dialogue was independently reproduced on exact Alpha196 source: the old expected Scooby snack line `/^Ranks for the snack/` conflicts with the already-established friend-before-Shaggy dialogue. No changes were made to this unrelated quest or its stale test.
- New tests pass: monotone bounded shore profile, ordered dry/shallow/deep transitions, exact native 2px water-mask parity near seams, all five Mystery Inc. positions on clear sand and Shaggy interact prompt.
- Muted isolated native Electron audit passed (5 checks, no renderer errors): all 5 visitors found; dry and unblocked feet; Shaggy prompt; actual player walking into shallows then swimming; actual swim back onto dry sand. Native screenshot set visually inspected. Cached sand-specific warm draw median was below the 0.1ms timer granularity, p95 0.1ms in 120 samples on both exact Alpha196 and the candidate. This is not a full-scene device frame-rate claim.
- Native capture receipts are private ignored staging outputs under `test-output/scooby-shore`. Script can be run in a later stage with `WILDBOUND_VERIFY_APP` set to the packaged resources/app path via Electron in isolated/muted test mode, no user profile loaded.

Final scoped files: `src/wild-mountain-shore.mjs`, `src/wild-mountain-art.mjs`, `tests/scooby-shore.test.mjs`, `scripts/verify-scooby-shore.cjs`, this note. Ready for integration/source-only; numbered package, shortcut and physical user playtest handled separately.
