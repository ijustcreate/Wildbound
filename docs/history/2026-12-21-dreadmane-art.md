# Dreadmane lion art refinement

Task BUG-01070. Builds on BUG-01055's eight-direction layering correction.
Checkout `Wildbound_worlds`, base commit
`a4561b1d2da885ef2d025831ace0fffbaa6617e3`, modified source. No commit,
push, package, shortcut change or player-profile migration was performed.

The prior lion had a circular mane, thin cylindrical limbs, conspicuous
torso seams, broad cream jaw and bright round eyes. The revised native
art has fuller chest/haunch volumes, tapered muscular limbs, shaded far
legs, oriented paws with small claws, a tapered tail tuft, layered mane
locks and a continuous dark neck ruff. Shaped cheek/muzzle volumes,
a smaller chin, triangular nose, restrained fang reveal, smaller ears
and head-oriented amber eye slits improve the face.

The existing one-pixel model grid, root/paw anchors, 37 joints, 49 clips,
collision footprint and timing are preserved. Stock palette colors upgrade
when old shared rigs load. Custom colors, painted parts, explicit orders
and animation keys remain intact. The old authored rig can also be drawn
directly without mutation. Neither `authored/rigs.json` nor the generated
motion-data module was edited.

Reference review: no matching lion/animal review records. Local reference
128 (`bd58f193c57f9ccf0cc7ceebccad5e11.jpg`) informed restrained eyes and
consistent ear/tail silhouettes through turns; reference 43
(`4a1195c39da14563374749bdb401a589.jpg`) informed broad light/shadow groups
and separation from the grass. Existing Dreadmane captures beside the
player set the actual scale. These are study references, not user approval
of this revision. No whole-sheet proportion target was inferred from the
unrelated animal species.

Internal review and corrections:

1. First implementation: stronger anatomy and mane facets. Eight-view
   review found overly pointed locks and an oversized lower jaw.
2. Correction: shortened the locks, split the muzzle, reduced the chin,
   and increased far-leg shade separation.
3. Fresh refinement: joined the mane through the neck, rotated brows with
   the head and added a small open-mouth fang accent. Actual gameplay
   exposed a flat dark side, so selected fur facets received broad warm
   accents. Final daylight views keep these readable at gameplay scale.

Verification:

- `node --test tests/dreadmane-layering.test.mjs tests/dreadmane-lion.test.mjs`:
  **16 passed**, including **26,000 integer/half-frame poses**, all eight
  facings, all 49 clips, native-grid geometry, head/mane ordering,
  independent moving paws, legacy paintings/orders, stock/custom palette
  upgrade, unchanged animation data and combat behavior.
- A final palette-only fur accent was checked in Electron; the old-model
  palette fallback was separately checked with the palette migration test.
- `node scripts/verify-dreadmane-lion.cjs`: **2,352 raster samples**, editable
  facial/limb parts, isolated sprite override, RigStudio, real claw combo,
  roar/stun, pounce and save-safe hit registry passed; **zero renderer errors**.
  Eight daylight game views were captured beside the player. Isolated test
  profiles and audio-muted Electron windows were used throughout.
- Final render: 49 six-phase sheets plus seven all-animation overviews.
  Reviewed all overview rows, detailed idle/run/claw/roar/death/sleep/pounce
  samples and actual gameplay. This is sampled visual review, not a claim
  of manually watching every animation frame.
- Native-art suite: **3 passed** on the final rerun. An earlier run briefly
  flagged eight concurrent Rainwright inventory additions; that work was
  preserved and the final shared check passed.
- Art audit regenerated and inspected: dedicated native Dreadmane entry.
  Scoped diff checks passed.

Local receipts: `test-output/dreadmane-lion/current/`,
`test-output/dreadmane-lion/verification/qa.json`, `combat.png` and
`daylight-0.png` through `daylight-7.png`. Prior art/code snapshots are in
`test-output/dreadmane-art-baseline/`. The numbered desktop package remains
unchanged. User visual acceptance and hardware play remain pending.

## Shoulder-mane correction from the marked roar sheet

The user requested that the mane extend back down between the shoulders.
Their attached `1-Photo-1.jpg` is the direct shape reference. The previous
head collar and narrow neck ruff still exposed short gold fur at the shoulder
junction, especially with the head raised. Local reference lookup again
returned no lion review records; the existing reference studies above and
the native game view continue to set pixel density and lighting.

`src/dreadmane-lion-pixels.mjs` now carries the mane through the posed neck
into a chest-anchored shoulder mantle. Broad, tapered locks follow the
head-to-shoulder direction and retain native one-pixel edges. The existing
chest/neck part IDs and anchors are preserved, including whole-body sprite
overrides and the previously corrected independent limb ordering.

Internal passes: first extended the neck and shoulder fur; the eight-angle
review exposed the rounded short-coat torso painting over the rear join.
The correction ends that volume inside the ruff. A fresh refinement adds
restrained ridge highlights so the extended mane reads as fur at game scale.
No joints, clip timing, combat dimensions or authored rig data changed.

Final verification for this correction:

- Lion layering/combat and native-art suites: **19 passed**, including the
  complete **26,000** integer/half-frame, eight-facing, 49-clip native-grid
  sweep; authored overrides and animation data remain intact.
- Final muted Electron verification: **2,352 sampled poses**, Rig Studio
  parts/overrides, actual claw combo, roar/stun, pounce and hit serialization
  passed with **zero renderer errors**.
- Rendered all 49 six-phase sheets; inspected all seven overview sheets,
  detailed idle/roar/pounce poses and final daylight game captures beside
  the player, including rear and side views. This is sampled visual review,
  not a claim of manually inspecting every frame.
- Art audit regenerated and Dreadmane's native entry inspected. Scoped
  diff checks passed. No new build was requested or produced.

Receipts use the same local paths listed above. The pre-correction roar
sheet is `test-output/dreadmane-art-baseline/roar-before-shoulder-mane.png`.
The desktop package remains unchanged; all captures use isolated, muted
Electron. User visual acceptance remains pending.
