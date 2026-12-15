# Tunnel mysteries — December 15

The three investigations previously supplied the solution and used the same combat ending. Each now has a linked story, reviewable evidence, location hints, a deduction with specific retry feedback and an interactive catch. Fred offers replay after rewards are claimed. The claimed flag preserves access to later cases during replay. Old chase saves default to the first cue. Combat still works.

Source only, modified checkout based on 2d01cb2e. No build allocated, packaged launcher or player profile changed.

- 15 tests passed across scooby-tunnel-cases, scooby-pet and scooby-snack-boost, including pursuit, wrong choices, knockout recovery, mid-chase reload, full inventory and replay.
- node scripts/verify-case-dialogue.cjs passed 60 muted Electron panel checks in an isolated profile with keyboard and three controller label sets. No renderer errors.
- Gameplay tests reposition the player between points. Full traversal, physical controllers, co-op and packaged play remain unverified.
