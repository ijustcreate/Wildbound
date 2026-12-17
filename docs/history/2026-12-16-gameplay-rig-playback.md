# Gameplay rig playback · BUG-00417

Modified checkout 42689d83, source only. Desktop alphav0.80 was already packaged from modified source and remains unchanged. No save, Studio workflow, rig format or launcher changes.

IK walked the skeleton for every hand and foot, including leaf joints. Check parent membership once per solve and reuse vector lengths. Rebuild membership on each call to respect reparenting. Loading now reads live motion references twice without creating two full definition exports. Full Studio exports and grouped rig replacement remain intact.

47 tests passed across ik-cloth, player-pose-cache, project-rigs, brinebell and creature-additions. Muted isolated Electron, authored player walk/run/idle/slash, one render cache per sample, alternating old and new code for 100 measured batches of 400 poses. Median/p95/worst batch means in microseconds per pose were 35/54.75/69.75 and 21/37.25/47.25. All 210 samples across 42 clips matched. The packaged art differed and source files were changing during testing. Repeated compare-moving-cast with JS held in memory and only definitions, project-rigs and ik switched to their pre-change versions. Two moving players and Reedwatch cast at 960x400, 18 frames, zero differing pixels.

LiveEditor.tick alone with availability enabled measured 0.11 microseconds median inactive and 0.06 active in a synthetic context. Excludes editor painting, scene transitions, interaction and startup. Studio preview returns immediately when closed. Keep one package. No gameplay FPS, memory or full startup improvement measured.
