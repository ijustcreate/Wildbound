# Rally outskirts, steering and race completion — December 26, 2026

- Replaced the invisible road corridor with a collidable, visible perimeter fence. All twelve chassis stay within the boundary at all headings. Players can leave the course and drive back; AI recovers when genuinely stranded.
- Native layered trees and exterior ground details use the local pixel-art tree/canopy reference (#56), with distinct forest, frost and ember color ramps. The seeded layout keeps trunks out of the racing corridor and clear of landmarks. Fast physical impacts topple trees from their rooted base, spawn bounded debris, and persist the fallen state in saved races.
- Hold X/secondary to brake to a standstill and then reverse; steering naturally follows negative longitudinal motion. Automatic AI braking never reverses. Backward gate passage invalidates skipped progress without permitting checkpoint farming.
- Two arrow strips per course provide a real directional speed boost. Rounded mud pockets alter grip/speed, produce dirt particles and leave a clean driving lane. CPU and player cars leave short fading paired marks during hard braking or drift.
- A valid third lap ends the player race immediately, using the penalty-adjusted time for results. AI finishers show ordinal badges with their car silhouettes. A player behind the entire field can still complete their final lap; the HUD states the remaining lap count.
- Legacy saves migrate the earned checkpoint watermark and fallen tree list. Current saves preserve both, without replaying the particles or temporary skid marks.

## Verification

- 8 focused Node physics/environment checks passed.
- 13 integrated Rally Node checks passed, including all 36 car/track playable race combinations and the three-round Cup.
- 24 native, muted Electron checks passed with no renderer errors, using an isolated profile. Keyboard X, cabinet touch hold and owner gamepad X all entered negative physical velocity; native scenarios covered fence contacts, boosts, rounded mud, tree impact, both classes of tire marks and the formerly stuck finish result.
- Native 384 x 216 captures inspected across the three track themes, including falling/fallen trees, actual road markers, AI finisher badges and the immediate final result.
- Physical controllers and user devices were not intercepted; controller verification used native cabinet input simulation. No hardware-performance target is claimed.

Files: src/felix-arcade-rally-environment.mjs, src/felix-arcade-rally.mjs, src/felix-arcade-cabinet.mjs, tests/felix-arcade-rally-environment.test.mjs, tests/felix-arcade-rally-environment.browser.html, scripts/verify-rally-environment.cjs.