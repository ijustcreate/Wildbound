# Primary touch jump button

Updated `src/touch-controls.css` to match the requested phone layout: Jump uses the large lower-right button; Attack uses the small button immediately to its left; Guard sits above Jump. Renamed the large-button size variable to `--touch-primary`. Input mappings remain attached to their named actions.

Muted Electron checks in an isolated profile confirmed relative placement, viewport bounds, and separate Jump/Attack input responses at observed 394×852 and 852×394 viewports. The requested 320px viewport was not observed because resize delivery lagged the check; physical iPhone touch remains unverified.

Source-only change in the existing modified Wildbound_worlds checkout. No build, deployment, commit, or shortcut change.
