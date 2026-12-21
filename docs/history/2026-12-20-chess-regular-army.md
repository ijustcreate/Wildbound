# Regular chess greeting and Wizard army option

Source: f939494705ad9690376d286c447a5ebc510748e5, modified checkout on Wildbound_worlds. Existing unrelated and chess work preserved; no commit or package produced.

Regular chess new games skip the opening ceremony. Leaving Wizard mode clears any running greeting and refreshes turn status. Each Wizard army can select Regular set; its saved flag uses the same original carved sprites, shared across board, shadow, card and spectator rendering. Fixed original palettes hide the dye control. Piece picking uses the carved silhouette for this army.

Review: reused the existing 17-pixel-wide carving grid and original palette without redrawing. The local chess reference lookup returned no matches. Inspected mixed armies in the Electron board at its real scale. Correction pass repaired shared carving shadow references and mode-exit status; refinement pass matched pointer hit shapes to carvings and hid ineffective dye controls. Final screenshot and exact-pixel comparison of all 12 pieces verified unchanged carving artwork.

User clarification: regular and regular Wizard Chess retain normal pawn movement and forward-only diagonal captures. Interim backward-capture edits were removed. Endless rules are unchanged.

Checks: 58 focused chess tests pass; explicit both-color forward/backward pawn and check-direction assertions pass. Muted isolated Electron verification in scripts/verify-chess-regular-army.cjs passes regular restart, Wizard opening, mid-opening mode exit, both army selectors, save/reopen, pixel identity, cycling back to Medieval, a legal e2-e4 move and regular-army AI reply. Final internal captures are under test-output/wizard-chess. No physical controller, full-game playthrough or packaged-release verification in this pass. Existing desktop shortcut/build unchanged; this is source-only work.
