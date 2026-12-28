# Dreamember water-elemental jet refinement

Base: Desktop Alpha 294 source, bc7cde21531dbc1cf1cf3cfe0adc7e58d82c217e.

The raw pre-grade canvas used purple water even inside the Dreamember restore mask. Water now draws the ordinary palette clipped to the exact local world-space light union, with the existing final mask feathering the effect at the rim, and violet everywhere outside. The same per-camera owner scope drives the warnings and wet drips. No change to collision, hit timing, movement or damage.

Artwork refinement (native water spirit palette and articulated trail as reference): connected undulating jet with travelling highlights, tapered raised body contact, short sequential spray crowns, broken ripples and airborne foam. A cool gradient replaces the orange windup for the water channel; it remains strongest near the creature and fades toward its original reach. The CC0 sound bank already had generic splash footsteps; this pass adds an original deterministic short noise-shaped water spray cue with bounded cooldown and spatial attenuation.

Checks: elemental-water-channel, elemental-spirit, enemy-roster-combat and the native real-world camera renderer; standard ordinary and Void tests plus the new Dreamember crossing test. Native isolated pixels demonstrate both palettes simultaneously and distance-fading alpha; hit reach and HP match across all three modes. Actual Windows game renderer screenshots with isolated temporary profile and sound muted. Physical user playtesting remains pending.
