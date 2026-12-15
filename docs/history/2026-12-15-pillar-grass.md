# Meadow grass on ruins

BUG-00092 on modified source at 2d01cb2e. The grass caps had their own striped sprout pattern. Forest art now draws the shared meadow tones and tuft geometry at rest using meadow-art.mjs. Stone edges, vines, snow and sand retain their existing renderers.

29 grass-field and forest tests passed. In muted isolated Electron, compared two staged pillars with the player in a seed 42 forest at two zoom levels. At 600 by 360, 4336 pixels changed inside the cap regions and zero outside. Captures in test-output/pillar-check. No desktop package, shortcut or save changes.
