# Victory chest artwork — BUG-01056

Requested a better victory chest visual. Replaced the flat front and detached
floating lid with native walnut planks, shaped brass straps, a teal lock plate,
short feet, a recessed treasure well and a hinged lid with wine-red lining.
Coins and gems disappear when empty; three restrained glints mark unclaimed loot.
The board, homestead, TV and victory report retain their existing shared painter.
Rewards, prompts, world anchor (800,919), 48 × 22 collision footprint, height and
inventory behavior are unchanged.

Reference library: study 26 informed broad wood planes and short grain clusters;
study 176 informed curved lid contours and selective brass highlights. No matching
chest, wood or treasure review pins were returned. Existing in-game board, floor
and player provided scale and projection references. Authored on a native world
grid: 50-pixel body, rasterized into 64 × 64 transparent pose canvases.

Review passes:

- Baseline: flat bands dominated the body; the open lid visibly floated above it.
- First implementation: corrected body depth and lid attachment. In-context review
  found the raised lid still read as its exterior.
- Correction: added recessed interior lining, quiet brass lozenge and hinge barrels.
  Checked front/behind player ordering and normal gameplay framing.
- Fresh refinement: fractional report scaling exposed seams between drawn rows.
  Cache at most 66 native poses and scale the complete raster without smoothing.
  Final report no longer has those seams; open and empty views remain distinct.

Verification:

- `node scripts/verify-victory-chest-art.cjs --stage=final`: isolated, muted Electron;
  six assertions cover actual inventory opening, animation opening and closing,
  original ground collision/jump clearance, and the real victory-report painter.
  Inspected closed, partial/open, empty, player behind/front, five animation poses,
  gameplay scale and report images in `test-output/victory-chest-art/final/`.
- 58/58 tests passed across `native-art`, `chest-transfer`, `expedition-polish`,
  `homestead-board` and `tv-wildbound`.
- Art resolution audit regenerated; native chest entry added and output inspected.
- Syntax checks for both chest modules and the Electron verification script passed;
  `git diff --check` passed.

Source-only on `Wildbound_worlds`, base commit
`a4561b1d2da885ef2d025831ace0fffbaa6617e3`. No package, launcher/shortcut update,
commit or push. Normal saves were untouched; verification uses isolated profiles
under `test-output`. Full TV/homestead scene visual review and physical controller
testing were not performed. Existing unrelated untracked art and a concurrent
change to `scripts/render-dreadmane-lion.cjs` were preserved.
