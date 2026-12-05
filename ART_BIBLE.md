# Wildbound art bible

## The walking figure

Judge a destination from the approach a player takes. Keep a standing traveller in the reference frame with both feet visible. At walking zoom 1.00 the humanoid rig receives 43 world units. The gameplay canvas has one logical unit per two CSS pixels, so the nominal rig size is 86 CSS pixels. The opaque figure occupies only part of that box. Compare the same pose, equipment and facing when measuring the silhouette.

| Situation | Gameplay camera target |
| --- | --- |
| Walking, walking aboard a train, standing in a room or driving seat vacated | 1.00 |
| Occupied train seat or vehicle driver | 0.85 |
| Quidditch pitch | 0.78 |
| Two or more people sharing a view | Keep the usual scale until their positions need more room. Fit both until the split policy separates them. |
| One person in an established split pane | Use that person's ordinary walking or travel scale. |

Zonko's Shrinking Candy acts on the figure. Keep the camera steady so people can see what the candy did. The lobby's authored coordinates and rig are doubled together. The old well uses a half-sized actor with a doubled tile projection. Compare their final on-screen size. An atlas overview, editor camera or portrait has its own framing.

## Build beside a known object

| Reference in native units | How to use it |
| --- | --- |
| Expedition terrain tile, 32 units | A standing rig spans about 1⅓ tiles in nominal height. Keep walkable tile boundaries authoritative beneath painted edges. |
| Greyhaven tower stairs, 52 × 24 | Check the approach, visible tread, landing and transition from both floors. |
| Great Hall feast table, 38 × 156 | About one figure wide and 3.6 figures long in plan. Preserve the chair clearance. Lift the tabletop art from the blocking footprint. |
| Halloween workshop, 108 × 54 layout units, doorway 26 wide | The town expands authored geometry by 2.24. The opening is about 58 world units wide. Apply that transform to the building and its collision together. Paint visitors in world coordinates. |
| Halloween shop windows, 18 × 26 and 20 × 28 layout units | At the town's projection these are about one rig wide. Keep the sill and lintel aligned to the wall while varying the two panes. The chapel's narrower 16 × 35 pointed windows identify it from the street. |
| Mature Forest tree, typically 88–145 units before the tree-size setting | Two to three nominal figures tall is a starting point for the canopy mass. Keep the root pivot at ground contact. Use the species' own trunk and crown geometry for the silhouette. |
| Feast-table candle, roughly 12 units from base to flame | Keep the flame small beside a plate. Project the spill from the candle's position on the runner. |

Use feet, roots and the bearing edge of masonry as depth anchors. Paint the upper face first and reserve a darker front or right face for height. Attach tabletop items to the tabletop. A repair can interrupt one edge of a symmetrical object while the room around it keeps its formal rhythm.

## Material references

| Material | Native swatches, from shadow toward light | Application |
| --- | --- | --- |
| Forest vegetation | `#365744` · `#557346` · `#94a358` | Group cool shadows under the canopy. Keep the shoulder tufts warmer and lower than the understory. |
| Earth and riverbank | `#776b4c` · `#9a8155` · `#c3ab73` | Show erosion on the exposed face. Interrupt its rim with moss and stones. |
| Greyhaven stone | `#373e3a` · `#575e56` · `#666963` | Let broad planes separate walls from floors before adding chips and mortar. |
| Oak | `#482d21` · `#684630` · `#755338` | Run grain along the plank. Break it at joints, fixtures and worn edges. |
| Brass | `#413223` · `#b48445` · `#e4c180` | Reserve the smallest bright marks for rims, hardware and the side facing a flame. |
| Water | `#246779` · translucent `#8fe5c58c` · `#f8efce` | The water shader or fallback owns the surface. Shallows and bank foam follow the actual wet mask. |

Forest daylight uses large, world-anchored patches. Greyhaven uses cool recesses and warm, local fixtures. Halloween Town uses plum and dusty violet for ground shadow and pumpkin orange for inhabited landmarks. Keep the brightest warm accent close to the object that emits it. Walkable paths need an identifiable middle even when leaves or grass encroach on their shoulders.

## Pixel and performance checks

Inspect at walking zoom, then enlarge with nearest-neighbour sampling. Use one-world-unit marks for threads, blade tips and wax. Group them into larger shapes for silhouettes. Bake seeded ground litter and fixture reflections once. Keep time-dependent flames and actor-dependent occlusion in their existing passes. Use a separate compositing surface when transparency must expose a player behind a multi-part object.

Compare equal viewport, seed, camera, clock and warmup. Record median and 95th-percentile draw time. Draw submission, displayed frame time and controller playtesting are different measurements. The [comparison atlas](docs/art/direction/index.html) includes the benchmark captures at their original resolution.
