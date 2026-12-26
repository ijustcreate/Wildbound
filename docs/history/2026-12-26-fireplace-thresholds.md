# Fireplace thresholds — December 26, 2026 (BUG-01270)

The old shared Floo collision specifically made the recessed opening traversable. The arcade copied that behavior, and the lobby deliberately left the center available to the fireplace soccer ball. This let explorers step into the rendered flames. Existing Greyhaven and Hogwarts furniture already blocked the body, but the castle tile mask could allow a few additional pixels of intrusion.

- Shared native body footprint now ends at the rendered front lip (stock +3, arcade +5, inn +1); use the existing circular actor radius. Already-embedded players can separate where the movement path supplies a previous position. No teleport or authored hearth relocation.
- Arcade and Brinebell exterior approach coordinates follow the new stops. Floo prompts remain reachable at the threshold; custom safe side approaches and existing arrivals remain unchanged.
- Lobby avatar locomotion collides with the closed firebox, while the original soccer ball goal, projectile, and other fixture checks remain usable.
- Whale room uses the shared hearth footprint; the ordinary cabin bounds and interactions are unchanged. Hogwarts castle keeps the existing mask and adds an exact front lip, while Divination's non-Floo hearth and Greyhaven's solid furniture continue to use their existing footprints.
- Homestead and three-broomsticks, Nocturne, Brinebell, Hogwarts tunnel/library, arcade and whale all use current authored anchors. No art, player save format, destination costs, party consent, or effects changed.

## Verification

4 new focused Node tests passed: footprint and retreat, actual lobby actor movement and ball slot, all ten linked surface/room hearths including clear arrivals and prompts, and actual whale cabin motion/retreat. Existing Floo/arcade/ball/room tests passed (25 unique tests); all six-player main network arrivals and unanimous/declined party travel included. Two unrelated legacy whale knowledge tests expect zero available destinations despite the now-public Arcade destination; the other 14 whale tests passed.

27 native muted Electron checks passed, no renderer errors. Actual player movement against the library, arcade and lobby lips; library→homestead→library→arcade→homestead travel, arrival, prompts, correct powder consumption and free arcade return; green flame effects. Native screenshots visually inspected for the library, arcade and lobby. Physical user devices and every non-Floo decorative fireplace were not individually hardware tested.

Files: src/floo-footprint.mjs, src/floo-travel.mjs, src/diagon-alley.mjs, src/expansion.mjs, src/train-test.mjs, src/felix-arcade-layout.mjs, src/lobby-practice.mjs, src/whale.mjs, src/brinebell-layout.mjs, src/wild-lands-world.mjs, src/hogwarts-castle.mjs; tests/fireplace-threshold.test.mjs, tests/floo-travel.test.mjs, scripts/verify-tunnel-library-floo.cjs.