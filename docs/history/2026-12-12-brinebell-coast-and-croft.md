# Brinebell coast, croft and interactions

Wildbound_worlds, modified 39f32ce278a4057dea6d8e0bf4afa95a1cc7ac39. Standard build alphav0.37 includes existing local work. Desktop Wildbound (alphav0.37).lnk targets C:\Users\New User\Desktop\Wildbound\Play Wildbound.cmd with -BuildDirectory "dist\alphav0.37\Wildbound-win32-x64" and uses the normal profile. Existing game left running.

- The surveyed brook, separate water mask and opaque ground paint produced duplicate waterways and rectangular seams. The banks now define one tidal channel with the native water renderer, scaled shallows and dry planting checks. Rounded lane geometry also guides the road edging.
- The croft, gate and pasture moved together. Older default flocks shift once while editor targets remain in world coordinates. Flight clears the fence at height 32. Moving sheep now request the walk gait through the creature router. The stock walk uses distance-driven hoof contacts on the existing native rig.
- Wildflowers part per stem and use grass melee range and cut effects. Cut IDs persist with the expedition. The bell renders from the rim upward and the Beacon Tower scope opens the shared observatory.
- 59 focused Node tests passed. 471 checks passed in muted isolated Electron loading packaged resources with no console errors. See test-output/brinebell/packaged including the eight-facing 26-frame walk sheet. Minimum sampled rail gap 191.55. Verified launcher check, shortcut, manifest, executable metadata and all 11 changed runtime files. Full suite and physical controller untested. No commit or push.
