# Jungle Jump | BUG-00419

Source work on 42689d83 in an already modified checkout. No package, shortcut, or profile changes.

The 256 x 144 TV game had static runners and little depth at pit edges. Reference 359 informed cool distant silhouettes and warm turf highlights. Kept the original feet and collision dimensions, red and green slots, and both courses. Added short hops, queued landings, stomp chains, collectible gem routes and party shields. First review found hard sky bands, a clipped arc coin and unequal shield timing. Smoothed the sky, inset trails and synchronized timers. Second review covered bonus pipe cues and the flower sequence. Flowers never finished emerging, lobby run omitted fire, and shots lacked dimensions. Fixed all three.

53 tests passed across lobby-tv, pocket-console and tv-wildbound, including geometry checks on 28 layouts. Muted scripts/verify-lobby-tv.cjs checked the opening run through the first gap, shared rewards and flower shot. Reviewed native run cycle, cabinet, enlarged courses and finish views. No physical controller or full continuous two-course playthrough. No new build.

## Route and shell pass | BUG-00426 through BUG-00428

At 60 Hz a full jump rises about 37 pixels. The old generic pickups overlapped scenery and ignored later pits. Reauthored 28 sections using surface-relative coin lines, every-gap arcs, accessible boxes, and clear bonus rows. Both runner sizes can hit each box. Tests jump every arc at walk or run speed with enemies isolated.

At native 256 x 144 scale the dark pit strip and repeated silhouettes obscured depth. Continued parallax below ground, varied skyline, added landmarks, built lit three-tower keeps and simplified runners while preserving foot anchors. First review found an obscured turtle face and repetitive roof. Moved the face forward, tapered formations and lit doorways. Second pass varied the castle profiles and clouds, separated six enemy and coin starts, checked the warning loop and added carry control. Original shellbacks tuck for five seconds. Run carries, release throws, Down on release drops, stomp stops a slide. Ricochets can hurt the kicker.

Source 42689d83 plus local edits. 61 focused tests passed across jungle-jump-routes, lobby-tv, pocket-console and tv-wildbound. Muted isolated Electron verify-lobby-tv covered opening play, shell tuck and kick, flower shooting, team gems and captures of all sections. No hardware test or uninterrupted two-course run. No package or shortcut change.
