# Homestead siege yard

BUG-00463 and BUG-00464 on modified Wildbound_worlds source over 42689d83.
The siege skipped grass and outdoor shadows, replacing directional shadows
with contact ovals. Keep normal grass, canopy, sun, leaf and cloud passes.
Use projected shadows for batched zombies when enabled and let locally lit
siege actors use the lit renderer. Retain distant reflection and particle limits.

Run `node_modules/electron/dist/electron.exe . --mute-audio --gameplay-fps-test --play-siege=50 --check-yard`
from the root with a disposable profile. The original grass flag went on/off/on.
At 1762 × 938 and 1× the revised grass and player shadow checks passed before,
during and after a forced clear. Reviewed the front walk and side lawn.
71 focused Node tests passed. Both 60-frame probes lost focus. FPS, night
lighting and a natural clear remain unverified. No package or shortcut change.
Play Wildbound.cmd still targets alphav0.86 with the normal profile.
