# Overhead chat readability

BUG-00130 and BUG-00131. Modified Wildbound_worlds source at 2d01cb2e. Run npm start for the normal Electron profile. No package or shortcut changes.

Large world scaling and fresh layout choices during pans made text hard to follow. Shared speech now uses smaller type, padding and zoom limits, prefers overhead placement and retains a bounded screen position while the tail follows the speaker. Maple Court uses the shared renderer. Paired Alley lines last three seconds each.

53 focused Node tests passed. Muted Electron script scripts/verify-speech-camera.cjs booted the game with isolated data and tested canvas pans at 800 and 300 pixels, vertical motion and Twilight separation. No console errors. Full gameplay readability remains for player review.
