# Maple timelines: era-correct terrain, vehicles, and wildlife

The Western scene no longer gives modern vehicles a wagon sprite while retaining modern seats, ladders, roof support and collision. Its actual horse teams and wagons remain; the DeLorean belongs only to its current timeline. The modern fleet retains identity and positions, and is usable again on return. Mixed-era panes keep the same date-aware filter. Western homestead floor and period props now render over the prairie without the rectangular modern grass/water overlay. The native Wilds meadow and short-grass artwork uses a baked autumn palette; deciduous trees use existing amber/rust or bare forms with pines retained. Reed Farm uses cached native Wilds wheat sprites, retaining the existing harvest interaction.

The ocean fish fix excludes underlying coastal fish from the town overlay in both dates, validates fish released in real creek water and prevents recovery to dry land. Existing creek fish remain.

QA: 74 prior Maple unit regressions, 14 combined Maple/cavern/fish checks, and native actual time travel with no RV prompts/roof support and modern restoration. New targeted timeline tests and packaged audits validate the combined candidate. No live saves or existing builds touched.
