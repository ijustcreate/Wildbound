# The Nothing in desktop 1.2.275 and web 1.2.276

On Windows 11, the game window's region had the right shape while the system backdrop filled the visible hole with charcoal. The desktop game now turns off that window's system backdrop on Windows builds that support it. The area inside the stone rim reveals the live window or desktop behind Wildbound. The Empress's islet and the HUD stay opaque.

A jump that descends over the open lake now registers from the world contour even when the HUD covers the landing point. Windows projects the fall from the explorer's camera pane onto their monitor. In the browser, the same jump lands the explorer beneath the dark opening. The surface camera stays near the bank. Movement below is bounded by the explorer's pane, including diagonal co-op dividers. Interact returns the explorer to the bank, or to the Empress if they carry her Pearl. Saving below records a dry surface position.

## Verification

- The packaged desktop game passed the muted bank jump, walking beyond the Windows frame, safe checkpoint, Field Kit Recovery and Pearl return. An isolated test changed the window behind the game between two known colors. Physical screen samples matched both colors at three camera positions on one Windows display at 125% scaling. The rim and islet stayed opaque.
- Chrome loaded the numbered web package and verified a visible explorer below an opaque dark opening, movement, a dry checkpoint after reload, and both return destinations. A two-player replay followed the diagonal divider and kept the explorer inside the view after shrinking the browser to 790 × 590.
- The two new browser regression tests run with `node --test tests/wildbound-nothing-below.test.mjs`. The Windows color check is in `scripts/verify-nothing-desktop.cjs`. The playable desktop replay is `--nothing-smoke-test`. Local screen captures and reports for both builds are in `test-output/nothing-fall/`.

Both packages came from modified source on `Wildbound_worlds` at `17c883788fcd0096ef7fe855dfd7513015d6ddb3`. The desktop content check matched all 2,407 checked files. The normal-profile shortcut `Wildbound Worlds (1.2.275).lnk` runs `Play Wildbound.cmd -BuildDirectory "dist\1.2.275\Wildbound-win32-x64"`. The local browser entry point is `dist/web-1.2.276/index.html`. Public deployment is separate.

## Moving aperture after the rune addition

The saved 1.2.261 package painted the lake and its rim together. By 1.2.270 Windows was again applying a separate window region for each camera position. The rune stones are outside the opening. The desktop renderer now uses the same-frame wallpaper while the projected contour moves and opens the live view after its pixel coordinates have held steady for 150 ms. Edge breaches and desktop movement still use their original geometry.

The muted Electron regression replay moves the explorer to four distinct camera positions, checks the native region during movement and after settling, then exercises HUD coverage. A separate 30-frame canvas replay found zero sampled wallpaper pixels outside the rim tolerance. Physical screen samples at three settled views on one 125% display matched both colors of a changing window behind the lake. The islet and rim stayed opaque.

Those checks passed against desktop 1.2.279, built from modified source at `17c883788fcd0096ef7fe855dfd7513015d6ddb3`. Its normal-profile shortcut runs `Play Wildbound.cmd -BuildDirectory "dist\1.2.279\Wildbound-win32-x64"`. The launcher identity check passed. The duplicate rebuild was stopped after verifying the existing package, so this pass has no full-suite result.
