# Broom stardust trails — BUG-01067

Flying brooms leave a short world-space magical trail from their bristles:
violet/lilac for the Witch's broom, icy blue/silver for Nimbus 2000, and
gold/rose with violet flecks for Firebolt. Stars and small haze clusters drift
outward, twinkle and fade. Boosting stretches the trail along the flight path;
coasting continues to emit until the broom settles. Astral Steed is excluded.

The new `src/broom-trail.mjs` samples the rendered pelvis and directional broom
tail at the existing 43-pixel actor scale. Native integer clusters span 1–7 world
pixels. Both regular expeditions and the train/Wild Lands renderer sort particles
into scene depth. Simulation updates once per tick, independent of camera draws.
Distance-based emission keeps density consistent at 30/60/120 Hz. Histories are
bounded to 96 motes per player, isolated by expedition room/reality, cleared on
teleports/world changes, and kept in a WeakMap outside saved player data.

Reference review: the local library returned no matching magic, particle or star
review pins. Study 264 (`Particles and animation timing/mr8PgW.png`) informed
compact luminous clusters and selective white glints. Studies 70 and 86 were
inspected but did not fit this effect. Existing broom art, actual player scale,
native sword/shield standards, and the cemetery flight camera guided integration.

Review passes:

- First native scene review confirmed bristle alignment and flight height, but
  repeated stars formed too regular a dotted line.
- Correction: irregular glints, outward dust drift, restrained color ramps and
  distance sampling. Rechecked all three variants and all eight directions.
- Fresh refinement: soften particle birth and reduce ordinary dust halos while
  retaining larger star glints. Keep rider silhouettes and nearby scenery clear.

Verification receipts: `test-output/broom-trail/` (ignored).

- 11/11 broom trail/mount Node tests pass, including teleport cleanup, idle fade,
  dismount, co-op room isolation, save separation, frame-rate density, pet perches,
  boost behavior and existing inventory/profile semantics.
- The native-art suite initially passed 3/3. The later shared-checkout run passes
  2/3 but rejects eight concurrently added `rainwright_*` inventory IDs. This is
  outside the broom change; no legacy exemption was added.
- Art audit regenerated and its Native Effect entry inspected.
- Final muted Electron run passed 26 checks with no renderer errors. Inspected
  all three flight/boost variants, the eight-direction sheet and the Wild Lands
  cemetery flight capture. Broom particles remain in world space through turns;
  camera redraws do not advance them, and idle/dismount fade completes.
- Syntax checks passed for the effect, verifier and all three integration modules.
  Scoped `git diff --check` passed. Other work continued concurrently in the
  checkout (including fox encounter changes in `core.mjs`); it was preserved.

Source-only on `Wildbound_worlds`, base commit
`a4561b1d2da885ef2d025831ace0fffbaa6617e3`. No package, launcher/shortcut change,
commit or push. Electron verification uses a new temporary profile and is muted
before loading. Normal saves and the user's running game were not changed.
Physical controller play and packaged-build verification were not performed.
