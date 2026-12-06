# Final Game board travel and split-screen panels

Player menus use their shared-screen dimensions and scale proportionally to fit the owning camera pane. This also keeps the adjacent gameplay visible and clickable. The desktop verifier covers horizontal and diagonal splits, concurrent menus, independent controls, and regrouping.

In Final Game, a Board arrow points home once the table is offscreen. The minimap labels itself Map and connects the home and arrival areas with a dark area that stays unexplored. Follow uses the Portal control, P or D-pad Up by default. Jumping onto the tabletop also starts the suction animation. A fallen player keeps their turn until revived, with a waiting message and a pulse around their minimap marker.

Desktop build 1.2.347 packages the modified checkout at `bbfb9f783e6b0df790e82644dd0acf1288bdbfc5`. The normal-profile shortcut `Wildbound (alpha_v0.1) [1.2.347]` points to `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.347\Wildbound-win32-x64"`.

All 59 focused tests passed. The 75 muted Electron checks passed on source and the packaged runtime. The package booted to the lobby in a muted test profile and wrote a passing report. The isolated smoke-test process required cleanup after reporting. Controller inputs were simulated.
