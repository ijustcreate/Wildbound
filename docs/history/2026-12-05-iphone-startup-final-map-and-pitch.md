# iPhone startup, Final minimap, and pitch scoreboard

Web 1.2.310 uses clean source commit `35afdd386df1da92fc93757178cc8697d22c24a2`, based on the published Brinebell source. It uses browser storage and keeps the existing touch, controller, and Home Screen entry points.

The iPhone reported a GitHub Pages rate limit followed by an interrupted module import. The standard web build now bundles the main module graph, game workers, and styles. It retains module-relative art URLs and omits the Node-only eager rig initialization from the browser bundles. A fresh iPhone-sized WebKit boot reached the touch title in 39 requests with one JavaScript module request under a simulated 120-request allowance. The old release failed the same simulation. The allowance models the failure and is independent of any actual Pages limit.

Final mode paints only explored terrain and discovered landmarks, reserves room under the map for the day meter, and adds four nearby discovery cells while retaining prior discoveries. The map and meter clear the phone action buttons. The pitch's physical scoreboard moves down beyond the southeast edge. Team scores and match status also have a compact footer that clears the touch controls.

Twenty-eight focused Node tests and 24 muted Electron browser and visual checks passed. Electron covered the browser's versioned URLs, terrain worker, Wilds entry, scoreboard coverage and Final map alpha/clock placement. Physical iPhone checks remain pending.

The numbered link is `https://ijustcreate.github.io/Wildbound/releases/1.2.310/`. Pages Alpha and Latest also point to this release.
