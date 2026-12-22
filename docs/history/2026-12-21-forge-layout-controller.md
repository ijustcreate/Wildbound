# Mirror forge layout and controller access

Tasks BUG-01061 and BUG-01062. User called this Dana's forge; the existing
character and feature are Old Daka's mirror forge. Source changes on
`Wildbound_worlds`, based on `a4561b1d2da885ef2d025831ace0fffbaa6617e3`.
No commit, push, package, shortcut or personal-profile changes.

## Latest correction: compact clipping reported in screenshot

Reopened BUG-01061 and BUG-01062 after the user's screenshot showed the blade
preview clipped, only six colors visible and naming hidden at 640 × 480.
Earlier checks verified the selected action, not the entire solo layout;
their compact-layout coverage was insufficient.

The preview now sits outside the scrolling controls. Compact landscape uses
a narrow preview column, smaller panel chrome and tighter control spacing;
portrait uses the available window height. All eleven colors, naming, Back
and Create fit without scrolling in the checked solo sizes. Four-player panes
keep the preview and Create fixed while controller focus scrolls controls.

Review found a clipped Back button in the first correction, then insufficient
portrait height and four-player material visibility. Dedicated correction and
refinement passes addressed these. Final desktop, 640 × 480, portrait
(Electron reported 392 × 740), and four-player captures were inspected.

The final muted isolated source Electron run passed 523 assertions with no
renderer errors. New checks require every solo control to fit, keep the full
preview above the footer, and keep its position fixed throughout controller
navigation. Screenshot capture now waits for presented animation frames.
Scoped diff whitespace checks passed. Controller input was simulated;
physical hardware and a rebuilt package remain unverified. This section
supersedes the compact-layout claims in the earlier revision notes below.

## Previous revision: less chrome, advice in conversation

User follow-up reuses BUG-01061 and BUG-01052. Removed Daka's portrait,
the “Shape your light” introductory row, the Getting essence button and all
guide pages from the forge. The desktop panel is now capped at 820 × 640,
60px shorter. Materials, colors, naming, creation and controller access remain.

When the player has no Legendary Essence, Daka's normal pre-forge conversation
explains disenchanting in character. Activating the empty essence slot, labeled
“Missing · Ask Daka”, returns to that conversation. “Return to my blade”
restores the pending core, color and name. An owned essence is placed normally.
Missing essence after a previous placement also triggers the explanation;
completed forging retains the completion line instead of repeating advice.

The new line describes freeing old power from a Legendary weapon or armor,
collecting the essence at the player's feet, and permanent loss of the vessel.
It contains no button sequence or tutorial pages. The shared overworld
disenchanting line uses the same in-character wording.

The correction pass fixed the chat's clipped replies by sizing this advice
conversation to its text. The second refinement shortened the forge and made
the missing-slot invitation explicit. Final desktop, narrow chat and compact
forge captures were reviewed in the native temple camera.

Validation after this revision: 30 tests passed across saber forging and
Reedwatch; 319 muted isolated Electron assertions passed with zero renderer
errors. Checks include conditional advice, empty-slot activation, return and
recipe preservation, owned/lost materials, every controller action, naming,
creation, desktop/small/narrow layouts and two/four-player panels.
Scoped diff whitespace checks passed. Source-only and hardware/package limits
below still apply. The following sections describe the earlier layout pass;
its portrait header and paged guide have been superseded.

The desktop forge now uses an 820 × 700 maximum panel with a dedicated blade
preview beside numbered materials, crystal and naming sections. It retains
the shipped parchment, wood and jade UI kit and native item renderers.
Materials show placed/missing state, backpack counts and the two-material
recipe total. Create and controller-family hints stay visible. Compact
panels stack the preview and keep the selected crystal's bonus in the footer.
Two opposing player panels use the available height; stacked panels retain
their assigned cells.

Directional navigation follows the rendered rows at each panel width.
Left/right visits every action; up/down chooses the nearest control in the
adjacent row. The pale cursor is distinct from the green chosen crystal.
Placement and naming retain their selection, returning to dialogue and
finishing creation select a valid choice, and controller keyboard completion
returns to Rename. The guide has three readable pages with controller
navigation and preserves all selected materials, color and name.
The transaction still consumes materials only after creation succeeds.

## Review and refinement

Baseline: the earlier kit forge at its actual temple camera, with the player
and Daka visible, in muted isolated Electron. Baseline captures are retained
in ignored `test-output/saber-forge-layout-before/`.

First review found the lower utility buttons clipped on desktop and oversized
material cards using too much of narrow co-op panels. The correction increased
the desktop height, reduced spacing and compacted the co-op material row.

The second refinement keeps crystal effects visible when compact content
scrolls, restores controller focus after naming, and resets the selection
when leaving the forge. Compact guide checks caught the global nav
`height:100%` rule stretching the guide controls; the guide now explicitly
uses its natural height. Final guide and forge captures were visually checked.

## Verification and limits

35 focused Node tests passed across saber forging, Reedwatch, controller
inventory and dialogue timing. These cover raw physical-button mappings
through the adventure input loop, placing/removing materials, close without
consumption, guide paging, naming state, wrong-owner rejection, full packs,
single transactions, item transfers and persistence.

Muted isolated native verification is `node scripts/verify-saber-forge.cjs`.
The final run passed 342 assertions with no renderer errors, including two-
and four-player panels. Reviewed final desktop, compact, guide and multiplayer
captures. Physical controller input was simulated, not hardware-playtested.
Receipts and captures are in ignored `test-output/saber-forge/`.
It checks every action's visibility, row navigation, all colors, live names,
controller keyboard apply/cancel and ownership, Xbox/PlayStation/Switch
labels, creation and inventory naming, desktop, 640 × 480, 390 × 740,
compact guide pages and independent multiplayer panels. Syntax and scoped
`git diff --check` pass.

Physical controller hardware, published WebKit and a new packaged desktop
build remain unverified. Run `npm start` from
`C:\Users\New User\Desktop\Wildbound` for source Electron using the normal
profile. Automated checks use a separate temporary profile and muted audio.
The existing `Play Wildbound.cmd` package/shortcut has not been rebuilt and
does not include this source revision.

Other work was already present and continued concurrently, including separate
Reedwatch wardrobe changes. Those edits were preserved; this note describes
only the forge work.
