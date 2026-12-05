# Desktop inventory in wide split-screen

In horizontal split-screen, an inventory could stretch across the entire shallow camera pane. On a 1906 × 1050 display, that also pushed the last backpack rows below the visible grid. Electron now docks the inventory at its normal width in wide, shallow panes with a single inventory owner. The area outside the dock remains visible and can receive input. The in-pane inventory fits all four rows at the reported resolution. Shorter panes retain the existing scrolling behavior.

Build 1.2.337 packages the modified local checkout based on `bbfb9f783e6b0df790e82644dd0acf1288bdbfc5`. The executable is `dist/1.2.337/Wildbound-win32-x64/Wildbound.exe`. The `Wildbound Worlds (1.2.337)` shortcut targets `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.337\Wildbound-win32-x64"` and uses the normal save profile.

The exact package passed the muted native boot and 57 muted Electron layout checks, including selection of slot 32, close-button hit testing, stable cameras and independent menu ownership. Twenty focused inventory, camera and controller tests passed. The broader suite was stopped before it completed. The browser build was outside this release.
