# Repeatable Nightsister trials and the mirror forge

Tasks BUG-01050–BUG-01053. Modified source on `Wildbound_worlds`, based on
`eddb34fa00272705a7b989627d90af14216a7a80`. No commit, push, package or shortcut
changes. Run `npm start` from the repository root for source Electron in the
normal profile. The existing packaged `Play Wildbound.cmd` output does not
include these changes until rebuilt. Tests used a separate temporary profile.

The lifetime `npcQuests.reedwatch.saber` flag previously prevented another
reward. New Wild Lands worlds now reset the personal shrine chain, including
characters joining later; resumed worlds retain their progress. Other quests,
inventory and equipped gear remain intact. Forge completion belongs to the
personal trial room, allowing one new custom saber per game.

After the five lessons, return to Ventress for the red Old Acolyte Saber. Its
only special bonus is Respect of the Nightsisters: carrying or equipping it
opens the temple. It has ordinary 18 damage / 66 reach and no burn or terrain
scorch effect. A full pack leaves the gift available; repeated claims cannot
duplicate it. Existing temple entry paths remain compatible.

Defeating the mirror awards one Shadow Kyber Core. Daka keeps it available if
the backpack is full. The forge requires one core and one Legendary Essence,
explicitly placed in two recipe slots. Placement reserves the choice; materials
stay in the backpack until the complete transaction succeeds. Closing loses
nothing. Creation checks the resulting pack capacity after consuming costs.

Eleven clothing-style swatches show the native saber preview, default name,
color tradition, flavor text and a distinct equipment bonus. Optional names are
normalized, stripped of control characters and limited to 18 characters. They
live in item roll metadata, survive equip/unequip, storage transfers and saves,
and appear in inventory, chest labels and tooltips. Daka explains Legendary
salvage, the second hold within six seconds, and picking up the essence.

Red: Crimson Oath, +6 damage. Orange: Ember Pilgrim, +12 reach. Yellow: Sentinel
Dawn, +3 armor. Green: Grove Whisper, +0.6 health/sec. Blue: Guardian Vow, +18
health. Purple: Twilight Accord, +20 mana. Teal: Tidewalker, +6% speed. Lime:
Wildlight, +35% poison resistance. Pink: Heartfire, +25% incoming spell healing.
White: Quiet Star, +0.8 mana/sec. Black: Eclipse Oath, +4 spell damage.

Visual review used the approved native sword renderer and existing inventory
icons in the actual temple camera. The local reference lookup had no saber
review matches. The new 48px core has a faceted purple crystal in a broken
emitter; both it and the acolyte saber classify as Native in the art audit.
First review found compact-dialogue CSS squeezing controls and stretching the
portrait. The correction isolated those styles. The second refinement removed
the oversized dialogue border, corrected swatch label/chip layout and contrast,
kept Daka as the speaker, and prevented narrow-window color-name wrapping.

Verification: 67 distinct focused Node tests passed across Reedwatch, forge,
energy blades, native art, chest transfers, inventory ownership, salvage,
dialogue timing and Wild Lands checkpoint/home-start suites. This includes real
melee proving the acolyte saber does not burn targets or terrain. Syntax checked
1,916 runtime files and 8,101 relative imports. `git diff --check` passed.

`node scripts/verify-saber-forge.cjs` passed 127 assertions in muted, isolated
Electron with no renderer errors: all colors, native UI clicks, missing and
placed materials, live naming, controller keyboard and navigation, creation,
inventory naming, 640×480 and 390×740 windows, and two independent forge panels.
Receipts and internally reviewed captures are in `test-output/saber-forge/`;
the fresh audit is in its `art-audit/` subdirectory. The older Reedwatch native
walkthrough's final forge assertions were updated, but that entire walkthrough
was not rerun. Full-suite testing, physical controller play, manual combat
balance, published WebKit and a packaged desktop build remain unverified.

## Wildbound UI-kit revision

User requested the shipped UI kit instead of the flat prototype styling.
Reused `assets/ui-parchment` directly: carved wood/parchment panel, jade header,
dark preview and material sockets, pale recipe/name slots, normal/selected/
pressed/disabled buttons, and the kit close icon. No asset images were modified.
The existing kit atlas and chest nine-slice settings were the visual references.

First review found the thicker frames pushed guidance below the desktop fold.
The correction increased the desktop forge height to 720px, still clamped to
the window, and added a small-window scroll cue. The final refinement dims
unplaced material icons and retains readable missing/placed labels. The create
button stays pinned at the bottom. Screenshot capture now waits for the final
resized compositor frame, eliminating stale small-window captures.

Repeated the full isolated muted Electron forge check: 127 assertions passed,
no renderer errors. Reviewed final desktop, 640×480, 390×740, missing-material,
and two-player captures in `test-output/saber-forge/`; original prototype
capture retained in `test-output/saber-forge-ui-kit/before.png`. Diff whitespace
checks passed. Same modified-source commit identity and packaging limits above;
no package, shortcut, profile, commit or push changes.
