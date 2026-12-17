# Ordinary Wild Lands performance

BUG-00273 remains open. Modified source at 42689d83, no new package or shortcut.
Run `node_modules\electron\dist\electron.exe . --mute-audio --gameplay-fps-test --ordinary`
from the repository root with a disposable test profile. One player, seed 273,
1762×938 at zoom 1, shadows on, editor closed, ten game seconds south with
obstacle steering and no extra spawns. This route did not trigger combat.

Profiles showed repeated lighting composites and character drawing. Under load,
reuse bounded lit scenery and repeated poses, stagger sky refreshes and avoid
generating separate wind poses for static bare trees. Leave simulation timing alone.
84 targeted tests passed including changes of gear, damage, light and streamed art.

Early focused measurements were 9.65 FPS before and 15.11 in an intermediate
actor probe, both near real time. Some repeats never received grass tiles during
the timed window. The harness now waits for terrain or the synchronous fallback.
Concurrent Electron jobs, lost focus, changes in terrain streaming and the revised
warmup prevent a reliable percentage comparison. A loaded but unfocused repeat
gave 6.17 FPS at 96% speed. Exclude unfocused runs from acceptance.
A second loaded run averaged 7.42 FPS at 99.75% speed with two detours and no stops. It also lost focus. A further launch produced no fresh report. Retest on an idle desktop with exclusive focus and identical terrain warmup. The 60 FPS target remains unmet.
