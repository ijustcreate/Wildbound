# 2026-12-22 — Wilds railway ice cover and Hogsmeade floors

## Change
- Separate native immutable lake substrate depth from breakable surface cover. Frostmere ice can retain deep connected water beneath rail tracks and station hardscape without declaring those surfaces breakable.
- Under-ice swimming now retains depth, consumes breath, continues across the actual railway footprint, and cannot jump or fracture through that overhead. Adjacent uncovered ice retains the ten-press escape mechanic. Established train bridge reveal shows the submerged swimmer separately from the solid track. Dry walkers and collision queries preserve the support layer even if a neighboring dynamic melt cell overlaps it.
- Actual wooden floors in Three Broomsticks, Zonko's, and the Shrieking Shack are excluded from native melt/fatigue and surface water even though those buildings occupy the same map layer.
- Draw native connected ice water, frost and cracks immediately after the ground water pass, before Hogsmeade ground, stations, and rail tracks. Native snowy lips remain preserved; fine cells are eligible if they contain at least four 2px hard-ice samples.
- Route-cell broad phase is a weakly keyed bounded spatial index. Ordinary dry walkers do not query substrate depth; only actual swimmers or existing openings do.

## Verification
- On exact Alpha199 overlay, 29/29 targeted adjacent tests and 3/3 railway ice cover tests pass. The fine-cell combined suite subsequently passed the actual rail tests and tiny-puddle regression.
- Native muted disposable-profile audit uses the real Wilds route at travel sample 7632: input swims from an uncovered opening beneath the actual rail, repeated jump presses leave the covered water unchanged and consume breath, travel reaches the other side, ten further input presses break uncovered ice, and breath recovers on the surface.
- Actual Frostmere platform forced underlying melt fixture verifies deck is dry/supportive with submerged swim beneath. Before/after screenshots visibly showed opening and ripples around the opaque deck, with deck pixel patches unchanged. Three Broomsticks actual torch remains on without water or crack state.
- No live saves or previous builds modified. Physical player hardware not verified.
