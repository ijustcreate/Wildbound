# Benchmark art and gameplay scale, desktop 1.2.281

Build 1.2.281 came from a fixed copy of the modified working tree based on `17c883788fcd0096ef7fe855dfd7513015d6ddb3` on `Wildbound_worlds`. Later live edits, including changes to the desktop island and portal backdrop, postdate that copy. No commit or push was made.

Launch the versioned desktop shortcut `Wildbound Worlds (1.2.281).lnk`. It targets the checkout's `Play Wildbound.cmd` with arguments `-BuildDirectory "dist\1.2.281\Wildbound-win32-x64"` and uses the normal save profile. The installed executable is `dist/1.2.281/Wildbound-win32-x64/Wildbound.exe`. Its version, build manifest and shortcut target were checked. The packaged executable passed its muted boot smoke test using an isolated test profile.

The [atlas](../art/direction/index.html) pairs before and after views for Forest trail shoulders, the Great Hall feast table and the Halloween Town return arch. It includes four sky phases for each benchmark and 149 staged walking-scale views. The [progress record](../../ART_DIRECTION_PROGRESS.md) identifies the affected art modules and outstanding regional work.

All 2,923 automated tests passed on the fixed source copy. Desktop scene checks covered Greyhaven, all five Halloween districts, the pitch and the Mystery Machine. In Electron, walking, dismounting, the train aisle, regrouping and established split panes measured 1.00×. The train seat and driver measured 0.85×. Separated players sharing a camera measured 0.839× in the staged case, and Quidditch measured 0.78×. The renderer passed 144 pixel-grid checks. Physical multiplayer controllers and every route between survey sites remain unverified.

## Draw timings

The first matched capture used 45 draws per scene. Values below are median / 95th percentile milliseconds for JavaScript draw submission. See the [baseline](../art/direction/before/measurements.json) and [package results](../art/direction/after/measurements.json).

| Scene | Before | Package | Change |
| --- | --- | --- | --- |
| Forest | 15.9 / 19.9 | 14.4 / 24.2 | −1.5 / +4.3 |
| Great Hall | 4.3 / 24.1 | 1.6 / 16.6 | −2.7 / −7.5 |
| Halloween Town | 18.5 / 21.2 | 6.9 / 10.2 | −11.6 / −11.0 |

A second comparison used the packaged resources for both variants, restoring the four benchmark art modules from the base revision for the control. Each run measured 180 draws per scene. Run order is shown left to right.

| Scene | Control 1 | Release 1 | Release 2 | Control 2 |
| --- | --- | --- | --- | --- |
| Forest | 4.3 / 7.4 | 12.2 / 19.6 | 5.8 / 8.5 | 5.7 / 9.2 |
| Great Hall | 1.2 / 11.7 | 4.0 / 26.0 | 2.3 / 19.8 | 1.2 / 12.6 |
| Halloween Town | 6.5 / 10.3 | 15.0 / 21.5 | 7.8 / 16.5 | 9.4 / 17.5 |

Forest and Halloween results varied between runs. Great Hall's release 95th percentile exceeded both controls on both repeats. The cause remains unresolved. These measurements cover renderer submission on this machine. End-to-end frame pacing and a performance budget remain open.

Regional rollout awaits review of the three benchmark pairs. The inventory in the atlas supplies repeatable viewpoints for that work.
