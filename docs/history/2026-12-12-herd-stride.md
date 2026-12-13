# Herd scale and stride

The Homestead gave both species a size of 43. The stock elephant was crouched and the zebra's body was short relative to its stride. The shared game sizes are now 64 and 44. Stock rigs get new rest joints and editable idle, walk, run and charge keys in memory. The renderer follows actual stampede distance, with a four-beat elephant gait and a zebra gallop. Custom bind poses, IK and edited stock clips skip the fit. No authored file or gameplay damage changes.

Reviewed eight views and full charge loops with scripts/review-herd.cjs. The slow-motion GIF in test-output/herd uses two elephant cycles and three zebra cycles for comparison. 15 focused tests passed, including fractional leg length and bend, ground contact, wrap, and stored rig migration. Muted isolated Electron passed 14 house stampede checks with no renderer errors. The unrelated hunter half-pixel assertion documented in the previous art note remains outside the focused run.

Wildbound_worlds at 39f32ce278a4057dea6d8e0bf4afa95a1cc7ac39 plus uncommitted source. No package, shortcut or player profile changes.

## Elephant knee and foot correction

The shared solver applied the zebra hock direction to both species. Elephant rear knees now use a forward rest bend for walk, run and charge. Unedited first-fit elephant rigs upgrade in memory. Flat soles and mirrored toes share a pixel anchor. The temple color continues through the ear root. Verified eight views, a 48-frame walk/run preview, nine herd motion tests and fourteen muted Electron stampede checks. Source only, same base revision and no package or profile changes.

## Elephant profile layering

The three tail segments crossed the body depth independently. Tiny projection differences also sorted the right-facing head below the torso. The tail now starts at the rump and stays together behind the profile, with explicit head and ear depths on both sides. Compared both profiles across walk, run and charge in scripts/review-herd.cjs. Ten herd tests passed, including half-frame layer checks through idle and locomotion. Muted isolated Electron passed 14 house stampede checks. Source only on the same base revision. No package, shortcut or profile changes.

## Elephant joins, ground projection and running pose

Separate outlined segments left dark caps in the trunk and tail. Overlapping interior fills now join them while keeping the Studio parts separate. Stock run and charge keys pitch the head down six degrees. The new floor pass projects the posed joints along the light direction into one silhouette and trails a few dust pixels from each hind toe-off. It replaces the oval contact and generic elephant caster. The preview shows all eight running directions at one fixed light angle.

13 focused herd and split-shadow tests passed. The isolated muted Electron house crossing passed 14 checks with no renderer errors. Reviewed the eight-angle sheet and the house capture. Source only on Wildbound_worlds at 39f32ce278a4057dea6d8e0bf4afa95a1cc7ac39 plus uncommitted work. No package or player profile changes.

## Marked elephant turnaround

The rear and rear-quarter views reused the pink inner ear panels. Added gray ear backs and a folded rim, blended the thighs and tail into the rump, and sorted the far tusk behind the trunk in the front quarters. Preserved the existing motion keys. Reviewed the updated eight-angle run. Fourteen motion and shadow tests passed, including ear palettes and tusk order. No package or profile changes.

## Second marked elephant pass

Rounded the ear rims and folds, moved diagonal tusk roots, exposed the far eye on stock front diagonals and separated the camera-side upper leg from belly shadows. Reviewed the 24-frame eight-angle GIF and checked eye counts across idle, walk, run and charge. All 18 focused Node tests and 14 muted temporary-profile Electron stampede checks passed. Same source base, no package or profile changes.
