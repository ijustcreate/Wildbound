# Fossil Hollow

Fossil Hollow is on the northeastern continent, northeast of Northwind Harbor at world coordinates (14520, -6730). Its two realities share a footprint. The ordinary world contains the giant antlered skeleton and an expedition camp. The Void holds the sleeping Moonveil Familiar. The original DALL·E composition study is in `void-moonveil-concept.png`.

## Asset inventory

| In-game asset | Construction and behavior |
| --- | --- |
| Woodland clearing | Native trees around the perimeter, exposed soil, chipped stone, grass tufts, an open approach and a fossil minimap glyph. |
| Giant skeleton | The jaw, grounded limbs, tail bones and rib tips have collision. The gap in the foreground ribs admits the player and the Wraith. Rear bones and front ribs fade independently when their painted pixels cover the player. |
| Little camp | Three pitched canvas tents with lines and pegs, two cut logs, charred wood and a stone ring. Particle flame, smoke, and sparks stay above the stationary hearth. |
| Giant living familiar | The reclining Runebound Cat breathes, blinks and follows the player with its eyes. The resting body, grounded tail, legs and jaw block movement. Its coat fades when it covers the player and returns to full opacity when the player steps clear. |
| Void dialogue and portrait | A nose boop wakes the familiar. Ask about its bones, accept the ritual, listen to its heartbeat to recover health, or return with the shard. The portrait uses the existing Honey rig. |
| Shrine encounter | Reuse the native Moonveil Circle and white cat. Its death summons the Cinder Wraith. The quest Wraith can cross water while following the player. Killing it outside the ribs allows another attempt at the stones. |
| Awakening | Defeat the Wraith core within the ribs to change the bones' palette, raise motes, and drop one collectible Cinder Shard at the exact death location. |
| Cinder Shard and Moonveil Familiar Crystal | Two inventory icons compiled from editable pixel recipes in `assets/pixel-recipes/`. Turn in the shard at the giant's nose for a persistent crystal. |
| Moonveil Kit | The existing walking Honey rig at a smaller scale with a lavender Void coat, luminous eyes, an ivory plume and antlers. Using the crystal summons or dismisses the pet. |

## Desktop capture

The automated muted Electron check used the real interaction, dialogue, death, loot, inventory, and Wild Lands checkpoint methods. It staged positions, combat damage, and realm membership. It advanced the Wraith AI along a guide route from the circle to Fossil Hollow, and checked pickup, turn-in, summon, dismissal, and quest checkpoint restoration. The fire check exercised lighting, a sword poke, and expiry. Taper starts with 30 seconds left and the final ten seconds flicker more rapidly. Players see the fire and its interaction prompt.
