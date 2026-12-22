# Dreadmane lion directional layering

Task BUG-01055. Source checkout `Wildbound_worlds`, base commit
`a4561b1d2da885ef2d025831ace0fffbaa6617e3`. Modified source; no commit,
push, numbered package, or shortcut change was requested or performed.

The stock renderer sorted each entire leg, tail and torso at one depth.
Facial pieces used large positive offsets, and the skull always followed
the mane. This let moving paws change the depth of whole legs and let
the face show through the rear mane or disappear during profile roars.

The renderer now sorts the torso volumes, individual leg sections, paws,
tail sections and tuft independently. The mane uses its actual posed center.
The head's posed forward axis and camera elevation determine which side
of the mane contains the skull, with facial pieces attached to that skull.
Cheeks sort with the skull volume. New editable sections anchor to their
own joints. Existing whole-part paintings and explicit directional orders
remain supported; shared authored rigs and animation keys were not changed.

Review used the existing Dreadmane at its original scale, palette, pivot
and camera, plus local reference 169 (`e0fa91cd219e0628164916698c49cce5.jpg`)
for clear animal silhouettes. No lion-specific reviewed references were
found. The first pass exposed profile head/mane flips; the correction
kept the facial assembly together. A fresh refinement separated legacy
whole-part IDs from new segment IDs and corrected their Studio anchors.
Final contact sheets center the airborne poses without changing scale,
so the pounce does not overlap another review row.

Verification:

- Exhaustive raster test: all 49 clips, eight directions, every integer
  and half frame, including looping end interpolation: **26,000 poses**.
  Native integer pixels, finite geometry, complete unique part sets, and
  unchanged model data passed. The initial combined run passed 17/18 tests;
  its one failure was a test fixture moving a paw away from the camera.
  After correcting that axis sign, all three targeted layering/override
  tests passed. The exhaustive test and 14 existing combat/native-art tests
  had already passed; runtime code did not change after that sweep.
- `node scripts/verify-dreadmane-lion.cjs`: **2,352 Electron raster samples**,
  independent editable facial parts, isolated eye overrides, shared authored
  rig validity, and the real RigStudio component passed. Actual Game updates
  produced both claw hits, roar/stun, and pounce damage with save-safe hit
  bookkeeping. **Zero renderer errors**.
- `node scripts/render-dreadmane-lion.cjs`: 49 sheets, eight facings and six
  phases each, plus seven all-animation overviews. Visually reviewed all
  overview rows, detailed idle/run/claw/roar/death/sleep/pounce samples, and
  the actual encounter beside the player. This is sampled visual review,
  not a claim of manually watching every frame of every clip.
- Art resolution audit completed; native-art tests and scoped diff checks
  passed. No new asset grid or shared drawing path was introduced.

Local receipts: `test-output/dreadmane-lion/current/` and
`test-output/dreadmane-lion/verification/qa.json`, with `combat.png` and
`game-studio.png`. Both Electron scripts mute their windows before loading
and use isolated profiles. Legacy verification depended on a removed HTML
page and obsolete menu setup; it now uses `index.html` and mounts RigStudio
directly without saving edits.

The packaged desktop remains unchanged. Normal/preview player profiles,
save data and other concurrent checkout edits were preserved. Hardware
controller play and user visual acceptance remain unverified.
