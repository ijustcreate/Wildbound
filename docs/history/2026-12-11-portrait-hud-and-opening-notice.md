# Portrait lobby HUD and opening notice

The mobile lobby applied a 78px extra roster offset, while the canvas opening notice used the bottom of the screen behind touch actions. The lobby roster now starts at the safe top edge. On narrow portrait phones the lobby utility row moves below the card. Portrait touch train notices measure the top DOM HUD and render beneath it; desktop, landscape and split-pane placement retain their existing path.

Muted Electron geometry checks passed at 390x844, 320x568 and 844x390. Portrait lobby card top was 12 CSS pixels. Portrait notice bounds began at the measured HUD clearance (96 and 97 canvas pixels). Syntax and targeted whitespace checks passed. Screenshots did not establish a completed world-render visual pass; physical iPhone/Safari verification remains pending.

Source-only changes in the existing modified Wildbound_worlds checkout, HEAD bbfb9f783e6b0df790e82644dd0acf1288bdbfc5. No package, shortcut, save profile, commit, push or published web release was changed. Test profiles and receipts are under ignored test-output/portrait-hud.
