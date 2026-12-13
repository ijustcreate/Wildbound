# Explorer preview, gear and Greyhaven

## Front view and Dracula follow-up

The south-facing whip now has its own wrist-relative spline drawings. Other facings still use the original depth projection. Dracula's arms used to sort beneath the cloak from the front and his legs could appear over the fabric from the back. His native layers now follow a fixed order per facing. His book gesture follows the resident activity clock and uses the standing hips and legs.

The muted Electron gear check now compares the visible body and costume order across ten idle, walk and interaction samples per direction (240 total). It passed, along with the 16 focused Dracula, Greyhaven and UI tests. The motion preview uses slowed animation frames. No new package.

Source checkout 39f32ce2 on Wildbound_worlds with local work. No numbered build, launcher, player saves or shared rig edits.

The lobby stand was a separately scaled CSS layer. The new canvas stand shares the boot pivot, and the chooser uses the live idle clock, eight facings via arrows, Q/E or shoulder buttons, and independent facing per owner. An encoding failure during editing required reconstructing playable-lobby.mjs from the Git version and the earlier observed shadow changes. The shadow call sites and line positions matched the earlier reads. No original byte comparison was available.

The previous front view hid props behind the torso or foreshortened them. Reuse the resident arm fitter for explorer idle, preserving authored parts and the 1.0.48 diagonal bow. Cursed Axe art, continuous scythe shading, both whip icons and spline paths, the raised-foot sole sprite and cape shoulders are procedural. Review the turnaround, movement, icons and all 86 hand-slot definitions with scripts/verify-explorer-gear.cjs.

Count Dracula uses the humanoid rig and wearable Nightcourt cloak and waistcoat. Knock on the coffin in Greyhaven's southeast second-floor room during daylight. Dusk brings him to the banquet room, early night to the east gallery and late night to the High Solar. Pip follows the inventory item. The count offers the two garments once per character.

Muted isolated Electron checks used scripts/verify-character-select.cjs and scripts/verify-explorer-gear.cjs. Controller input was simulated. The lobby group passed 121 tests. The gear and castle group passed 83 of 84 including tests/dracula.test.mjs. The succubus loot test also failed with the earlier art sources loaded. It expects every set item while the game rolls a reward pool. Loot rules were left intact.

The rear head layer obscured Dracula's shoulders. Draw the shoulder folds above the nape and below the swept collar. Cape corners lift along a segmented curve with matching binding and five small points on Nightcourt. The pointed cape keeps its single tip. All 22 focused cloth, headwear, Dracula and forest tests passed. Muted Electron verified stable layers in 240 frames across eight directions. Source only, no new package.
Shoulder revision in src/dracula-art.mjs and src/player-motion.mjs removes the outlined shoulder panels and bright stripe, tapers the fabric toward the clasp and follows the sleeve on diagonals. Rechecked five turnarounds, the native rear walk loop, 240 frames of layer ordering in muted Electron and 22 focused tests. Source only.
Nightcourt rear and diagonal collar corners now join the projected sixth interval of the moving cloak to remove the pinched dark gaps. Reviewed a native walk loop, checked 240 frames of layer ordering in muted Electron and passed 22 focused tests. No package change.
Supersedes the shoulder revision. Removed the Nightcourt yoke entirely and kept the clasp on the collar. Muted Electron confirmed the yoke is absent across 240 frames with scripts/verify-explorer-gear.cjs checks. Source only.
Nightcourt hair fix in src/player-motion.mjs clips both hair passes at the raised collar in shoulder space. The main hair pass previously drew below the collar. Muted Electron verified hair recoloring above and below the shoulder line across eight directions and four walking poses, ordinary cape control, and Dracula layer order across 240 frames. 22 focused tests passed. Source only.
