# Lobby TV touch D-pad glide (Dec 27)

Source base: public `Wildbound_worlds` Alpha282, `2dae9962488896632b9f675337ba6d332d5e7dfc`. Desktop Alpha284 was unavailable during this cloud-only fix.

Felix reported that iOS's new slide-up D-pad in the lobby TV minigame looked right, but he had to lift his thumb between directions. The four arrows previously each captured their own pointer and never resolved the pointer position after it slid.

The same four 44px arrows retain their art and animation. The active cross now owns the pointer capture and interprets the latest coordinates in its live three-by-three layout: adjacent diagonals combine, the center and beyond the cross are neutral, and moving back into the cross resumes direction without another press. A separately held jump/attack remains independent. A stationary quick tap still gets a short existing pulse; a drag/release never reasserts a departed direction. Capture loss, cancellation, resize, blur, visibility changes, and leaving the TV clear held input.

Verification in an isolated disposable cloud fixture, with exact non-audio base assets:
- 6/6 focused event-sequence tests pass. The original code fails four of the six new tests: glide up-to-right, quick drag release, concurrent action glide, and independent pointer capture loss.
- 33/33 existing Lobby TV gameplay regression tests pass.
- Added `tests/verify-lobby-dpad-touch.cjs` for a real Chromium-emulated iPhone-sized mobile touch regression at the actual TV entry, including movement, diagonals, simultaneous jump, release and pause. **Not run to completion here:** installed Chromium wrapper's binary was absent, Playwright shell download failed HTTP 403, and the cloud browser could not reach the isolated loopback server. Physical iPhone/Safari and Windows desktop/package verification remain for integration.
- No changes to live play, device saves, or artwork; no build/publish from this checkout.

Run the focused suite with `node --test tests/touch-controls-dpad.test.mjs tests/lobby-tv.test.mjs`; the live browser regression requires Playwright Chromium installed (or set `QA_CHROMIUM` to a usable executable).

## Additional trusted mobile browser check

After the first source patch, a working Chrome 158 headless binary became available. A focused fixture loads the actual `src/touch-controls.mjs` and original CSS and dispatches trusted Chromium CDP touch events in a 390 × 844, iPhone 13-emulated viewport. **16/16 checks passed**, with zero browser errors: hold up, slide to right/diagonal/neutral/left/down/outside/back without another down, release with no stale pulse, simultaneously hold jump and direction, switch direction while still jumping, touch cancellation, context transition and ordinary tap. Assertions wait for browser event delivery rather than sampling before pointermove processing. Reproduce using `node tests/verify-lobby-dpad-dom-touch.cjs` with Playwright Chromium or `QA_CHROMIUM`.

The full source game's startup loader did paint and begin the app module import, but the full graph did not reach the lobby within the bounded two-minute wait on this concurrent cloud instance, so the full actual route test in the previous section remains unverified. No new production source changes were needed. Physical iPhone/Safari and desktop package remain unverified.
