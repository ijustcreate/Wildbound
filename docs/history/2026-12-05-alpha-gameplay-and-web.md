# December Alpha gameplay and web updates

- Reed Shark size is fixed per species, with Great White largest and Streamer smallest. The Creature preview and Rig Studio include donor swim, swim idle, run and hurt plus native jump and a lion-style pounce. Pounces telegraph their landing and commit before striking.
- One ambient Anaconda can inhabit the Bayou. Its 20-minute cooldown is stored with the spawn, and leaving the region preserves the current snake. The Homestead pool reflects companions. The stock Villa board stays on its left-side woven rug after furniture and save metadata changes.
- The Homestead draws and collides against the same furniture. The stock piano and couch are smaller. Landing dust uses small rising puffs. Vertical fences are depth-sorted along their length, and flying players clear small rocks.
- The Hunter survives a completed two-minute pursuit and retreats. Named equipment sets roll one piece per player on a guaranteed boss reward, with a 70% missing-piece preference where both outcomes are possible. Enemy-exclusive items are excluded from the shared gear pool. Victory chests have one Common, Rare and Legendary piece per game.
- The Moonveil ritual keeps the same Cinder Wraith in the world and in saves. It pursues through world transitions, navigates around obstacles, and returns to the circle when it loses the party. Companion AI ignores it.
- Browser play uses portrait orientation, an on-demand map and a Storage Portal toggle in the touch inventory. The public feedback link opens the game's existing form. New builds use the shared alphav0.x sequence and carry the locally selected desktop icon forward.

Both packages were built from clean runtime commit `4d8855d477d6d2bfcab52c6439ab7c434edd4584`. Windows is `alphav0.1` and the numbered web build is `alphav0.2`. The normal Windows shortcut targets `Play Wildbound.cmd -BuildDirectory "dist\alphav0.1\Wildbound-win32-x64"` in the release checkout. The packaged Electron smoke run and 117 creature and Homestead checks were muted. The targeted Node run passed 169 tests.

The Pages feedback form opens from the pitch site at `/Wildbound/feedback/`. It uses the game’s existing report script and intake endpoint and works in either orientation.
