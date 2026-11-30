# Split-screen train cutaways and movement

At the Homestead, a rider and a nearby player on the platform can now have separate views even when they fit inside the old shared camera. The onboard pane opens the occupied coach and reveals both coaches while crossing the gangway. The platform pane keeps the exterior. The wall renderer, rider masks, passenger visibility, distant car art, and reflections use the same pane’s roof decision. A companion affects the local cutaway while its owner rides the same service. The existing shared-camera preference still controls same-scene splitting.

The railway presentation samples between the last two fixed simulation steps. Car positions, short-arc angles, wheel travel, rider anchors, gangway geometry, attached drops, and camera targets use the same render frame. Boarding, changing seats or services, large position changes, and scoped portal transitions retain discrete gameplay boundaries. The camera follows at the actual render time step. Collision, boarding, item ownership, and saves use the simulation state.

Train prompts are scoped to their owner’s pane. Onboard passenger dialogue stays with the rider, including when the platform pane can see the same coach.

## Verification

The muted source replay uses a 1320 × 816 Wild Lands split view with dynamic dividers, service A moving at 96 px/s, a platform player at (8005, 7941), and a rider using keyboard input to cross from coach 2 to coach 3. It passed 36 checks. Across the scripted crossing the train moved 105.60 world units and the 22 gangway updates kept the rider exactly on the physical anchor. At each sampled update, the test checked render poses between the two simulation positions. The largest camera movement in a sampled crossing update was 1.25 world units. Three native captures show the approach, the gangway, and the arrival.

The broader train and camera regression suite passed 56 checks. The final focused motion and pane suite passed 25, including a wrapped-angle check and separation when a third player is in another room. The muted replay uses deterministic input and disables terrain streaming in its fixture. It verifies native drawing and simulated keyboard input. Visible display frame pacing and physical controller response remain unmeasured.

Run `node scripts/verify-train-split-motion.cjs` for the source replay. Set `WILDBOUND_VERIFY_APP` to a package’s `resources/app` directory for exact package verification. Raw results and images are under `test-output/train-split-motion/`.

## Desktop build 1.2.236

The exact 1.2.236 package passed the same 36 native split-screen checks with no renderer errors. Ten changed runtime files match the packaged app. The isolated muted executable booted to the lobby. The manifest and executable both report 1.2.236 from modified `Wildbound_worlds` source at `a5537f3d36015b49f44f3073354d6e1d1329f98f`.

`Wildbound Worlds (1.2.236).lnk` uses the normal save profile and targets `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.236\Wildbound-win32-x64"`. The running normal-profile game was left open. The packaged replay and three captures are under `test-output/train-split-motion/1.2.236/`.
