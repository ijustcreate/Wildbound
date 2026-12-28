# Legendary Frontier — native arcade

Original lane/castle tactics cabinet, inspired by the genre of side-view resource-and-troop defense. No external sprites, audio, source, or exact copied campaign design.

## Controls and loop
- Directional controls: left/right choose a unit card, up/down select one of the three battle lanes.
- A / Z deploy selected unit into the selected lane. X harvests an available ore crystal. On touch, tap a card to select, tap a lane to deploy, and tap its mine to harvest.
- Each lane can support one miner, which travels from the castle to its crystal and back to deliver 18 ore. Ore also accrues gradually; defeating foes grants extra ore. Units have a clear deployment cooldown and may not stack at the castle gate.
- Troops fight automatically within their lane. Vanguard is quick melee, Shieldguard absorbs pressure, Longbow hits at range, Runecaster uses splash magic, Miner supplies resources.
- Keep your castle alive and destroy the opposing castle. Every second sector also has a required named boss; a boss sector's opposing keep cannot finish falling until that boss is defeated.
- A advances from the sector-clear card. Veterans gain 5.5% damage/4.5% health per sector (display rounded to whole percent). Ten authored sector settings, five region palettes, five bosses with different ranged/melee/speed behavior.
- Paid once per new campaign through the existing cabinet credit service. Continue is free through character-scoped three-letter saves; end score uses existing local arcade records.

## Art direction
Native 384×216 nearest-neighbor pixel camera. The stage foreground is three separated warm paths, contrasted with cool hill/sky silhouettes and shaded crenellated keeps. Each keep has an inked perimeter, broad stone masses, two value planes, small chipped masonry seams and faction banner; no noisy texture. Five climate palettes share the same light direction and lane composition. Actual native Wildbound Alpine actor atlas at 0.83–1.42 scale, original class gear silhouettes and crystal icon, animated through the normal sprite frames; unique boss names and larger bodies. Enemy faction warm markers, friendly green, not just identical recolor. Original title illustration uses castle/troop silhouettes and stylized pixel type; no imported composition. Foley is original single-event mineral/wood/steel/masonry/transient noise and resonant rings, through the normal SFX mixer; no music added.

## Validation
Deterministic 60 Hz bounded simulation (70 units, 100 projectiles, 60 visual effects); per-lane actor queries avoid per-actor sort/allocation. Exact active-state checkpoint includes resources, workers, troops, projectiles, wave/boss state and PRNG. No persistent world inventory awarded.
