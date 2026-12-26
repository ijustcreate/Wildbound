# Squirrel forest habitat and canopy movement

Felix approved the remade squirrel skin and asked for squirrels around trees,
running up trunks, perching in branches and hopping to nearby trees.

- One deterministic sparse habitat slot per 480px cell. Wake only near living
  outdoor players and a real procedural forest tree, at most 3 local/12
  active squirrels; spawn at most two per 0.75-second scan. Classic uses its
  spatial scenery index; Wilds uses the accepted native collision buckets.
- Existing woodland squirrel identity, stats, interactions, and mouse
  animations remain. The squirrel seeks a clear trunk approach, runs up the
  actual tree's projected stem, walks out onto its branch, pauses/grooms, and
  can leap to a close branch using a short vertical arc; it later climbs down.
  If no route is available, existing ground wildlife behavior remains.
- Branches are sampled from the exact oak/birch/pine/maple tree form and shared
  native transform, not an arbitrary screen-space height. Classic and Wilds
  render paths sort perched squirrels in front of their support trunk while
  retaining ordinary foreground occlusion. The scamper clip turns vertically
  only during climbing; gameplay height is maintained independently.
- Tree destruction/felling/burning and impairment cause controlled drops to
  safe ground. Charm, player control or death clears the perch state.
- Distant actors hibernate into the existing saved Wilds biome progress or
  Classic fauna state; native JSON snapshots preserve the state and health.
  The ordinary room/reality scopes remain in charge of co-op scenes.
- Focused deterministic Node tests passed: native branch anchors; complete
  ground/climb/perch/hop/descend cycle; tree removal/charm; blocked fallback;
  camera-independent streamed population, local caps, JSON restore and room
  isolation. Actual full in-game renderer and very large redwood-specific
  branch assets still require desktop integration verification.

Base: beaab62838d1b7074627eb2afbcc5a1f5592d8b5, apply after approved squirrel/skunk art.
