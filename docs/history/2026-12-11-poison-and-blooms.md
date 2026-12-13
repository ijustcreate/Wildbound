# Poison expiry and purple plants

Source changes on 39f32ce2, Wildbound_worlds. No package or shortcut changes.

Expeditions applied poison while skipping the Classic hazard countdown. Both loops now advance the same player timer and clear damage state on expiry. The new poison-expiry tests cover both modes. The poison pod and orchid use src/purple-bloom.mjs with the existing night rigs and layer overrides. The yellow maw keeps its previous art.

Muted isolated source Electron with synchronous world setup (Worker disabled for the fixture) registered a pod barb at 3.95 seconds remaining and no poison at 4.55 seconds of game time. Reviewed all eight directions, idle and windup samples on green at native and 3x size. No packaged playtest. Across poison-expiry, night-rigs, night-enemies, beach-wild-fauna, new-release and gameplay-fx, 90 of 91 passed. Hunter skull half-pixel assertion also fails with the original modules from 39f32ce2.
