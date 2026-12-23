# Hockey puck placement, contact and goal feedback

- The actual inventory Use action places one puck near the player on nearby intact ice, not at a distant active rink. Existing puck is retained on failure, and an off-rink puck survives rink expiry. The charm remains in inventory.
- Native melee contact aligns the puck with the intended swing direction, with a small offset and skating momentum. Velocity, drag and rebound follow the physical feel of the lobby ball while retaining ice-specific pace, trail and goal scoring. Floor-aligned shallow disc pixel art restores perspective.
- Goals have swept back/side collision and one bounded fireplace-style glow in the net, lasting 1.2 seconds, plus a spatial scoring sound. Rear hits cannot score, and a sunk or expired net stops blocking.
- Verified actual native inventory, Wilds travel, eight-direction stick hits (centered 163 speed and direction dot 1), both goal backs and scoring mouths, non-silent sound, sunken nets and rink expiry. Nine adjacent unit checks passed; no native console errors. No live save edits.
