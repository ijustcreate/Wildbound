# Frog Crossing

A small original Wildbound arcade game: overcome four traffic lanes and four
river lanes, fill five pond nests, then survive faster traffic and currents
through three stages. Move using four-way controls; A hops forward. Three lives,
35 seconds per crossing, score bonuses for reaching nests and clearing stages.

The grid directional boundary logic and rotating log/vehicle lane pattern are
adapted from Ania Kubow's [Frogger](https://github.com/kubowania/Frogger/tree/3c72a07db9b785f99dd4f5cc77589c699a5a79c3)
(verified README MIT license at that revision). Exact notice retained in
`docs/third-party/frog-crossing-kubow-license.md`. All current graphics, continuous
lane motion, swept hop timing, nest goals, levels, scoring and effects are original.
No upstream images, music, or audio were used.

Run `node --test tests/felix-arcade-frog-crossing.test.mjs`. Six focused tests
exercise bounds, moving platforms, pause, timeout, real hazard collision and a
complete 3-stage/15-nest run through ordinary update inputs without mutating
engine state. iPhone-sized Chromium canvas review was captured at title and play.
