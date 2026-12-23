# 2026-12-22 — Ground-depth house roofs

## Bug
Both Wilds/Maple (home roof pass after the world actor queue) and Classic (full roof painted after exploration fog) rendered roof/dormer/light pixels over every subject, including RVs and double-size mushroom characters standing in front of the house. Roofs must obscure subjects behind the exterior wall but not foreground actors.

## Implementation
- Shared roof subjects use ground front wall depth (floor.y + floor.h + 0.5), preserving the per-floor visibility, open garage vehicle cutaway, damage/support mask, roof geometry cache, and tie order. Roof surface, attached trim, Christmas wires and attic window highlights paint at the same depth.
- Wilds/Maple queue adds homestead roof subjects after neighborhood-specific filtering. Existing separate interior fixture lights and detached roof fragment effects remain.
- Classic queue adds roof subjects before sorting. Instead of repainting opaque roofs above fog, remove fog only across intact visible roof polygons with the same damage-hole clip; hidden floor and broken roof holes remain governed by exploration. This also avoids a late light-decal pass painting over foreground actors.
- Existing preview/standalone roof rendering remains available; no change in collision, movement or saves.
- No new full-screen render target or actor redraw. Geometry is prepared once for each view instead of separately for roof and decal passes. One painter-queue sort when there are visible roofs in Wilds. Exact FPS is not established.

## Verification
- 43/43 focused and adjacent Node tests (house roof depth, damage/fog masks, garage cutaways, house architecture, presentation, vehicle behavior, Maple homes).
- Actual muted native Electron audit in real home/Maple and Classic: 16/16 checks, zero renderer errors. Trace actual cached roof canvas, RV raster and native actor rendering; screenshot inspection of front/behind RV, foreground and background giant, interior cutaway. Normal real movement verified. The same audit on Alpha192 failed all six foreground ordering cases (roof painted last), while the candidate passed them all. Behind and cutaway cases passed both.
- Screenshots and JSON report in test-output/roof-occlusion/source and baseline. Use scripts/verify-house-roof-depth.cjs with the native Electron executable; set WILDBOUND_VERIFY_APP to target a packaged runtime app directory, and WILDBOUND_EXPECT_ROOF_BUG=1 only for deliberate baseline tests.
- Physical player check remains pending.

