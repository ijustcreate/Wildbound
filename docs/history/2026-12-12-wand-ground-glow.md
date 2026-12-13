# Wand ground glow

The shared magic renderer drew darts 16 pixels above the floor without using their glow values. It now paints a stepped pool in the bolt colour at floor level, fading with the shot. Excalibur remains unchanged.

On modified source at 39f32ce2, 43 spell visuals, pixel trail, healing and Imperio tests passed. Muted isolated Electron ranged-origin verification covered 80 launches with zero origin error and no renderer errors. Reviewed overlapping blue and fire shots before and after. No numbered build or full-scene lighting review.
