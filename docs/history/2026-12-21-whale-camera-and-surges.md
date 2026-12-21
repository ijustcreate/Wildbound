# Whale camera and surges

BUG-01031 refines the wet chamber folds, waterfall transition, reflected lantern light, hull wake and fish schools. The camera favors the boat while keeping the swimmer in view. Full-screen and split-screen captures were reviewed in muted Electron. All 27 whale and native art tests passed. The packaged desktop build remains unverified.

BUG-01025, BUG-01027 and BUG-01028 move the stomach into the player camera and add coordinated water, boat and chamber motion.

The solo view fills the game canvas. Co-op separates the whale scene from the surface and other shared rooms. Dialogue and inventory remain available. Swimmers follow hull-aware currents toward the rear, including while their inventory is open. Fish travel with the surge and fade into the rear outflow. The left inflow builds during the warning phase. Water uses a native pixel texture, and the boat, chamber and walls have separate motion.

Checks included 24 whale tests, three native art tests, an isolated art audit and a muted Electron walkthrough of mixed panes, cabin, Wild Lands and shore return. Five simulated swimmer routes reached the rear during a surge. Electron captures are in `test-output/whale-camera/`. Physical controller playtesting and a packaged desktop build remain unverified. No saves were migrated or published.
