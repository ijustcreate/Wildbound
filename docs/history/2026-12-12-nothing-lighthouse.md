# The Nothing and Northern Lighthouse, December 12

Desktop alphav0.36 was built from modified 39f32ce278a4057dea6d8e0bf4afa95a1cc7ac39. The Wildbound (alphav0.36) shortcut runs Play Wildbound.cmd -BuildDirectory "dist\alphav0.36\Wildbound-win32-x64" in the normal profile.

The lake used to hide its Windows region during camera motion and reapply it after 150 ms, allowing desktop clicks and disturbing the frame. The canvas now clips a cached Windows wallpaper to the lake. Live desktop icons and open apps are absent. A missing wallpaper leaves the dark particle effect. Combat seams are drawn by the existing overlay. The witnesses now face their travel tangent. Ghosts only engage on the desktop floor. All window platforms share one height, reached by jumping or holding Jump with flight wings. Explorer scale follows elevation from half to full.

The lighthouse has a grassy shore, larger walkable dock, relocated native rock and open gallery. The gallery uses the redwood blur with a cached island and sea view, not a second simulation of surface actors.

59 focused tests passed. The muted packaged --nothing-smoke-test verified four camera positions, five window offsets, HUD overlays, excursion recovery, scale progression, dock, rock, three levels and beacon. Captures and report are in the package test-output/nothing-game. A 120-frame offscreen development replay at 1442 by 818 measured median/p95/worst intervals of 49.6/68.4/121.4 ms before and 36/47.6/79.2 ms during development. This isolated drawing and desktop sync, without simulation. No manual title-bar drag, physical controller test, multiple-monitor test or full suite run.
