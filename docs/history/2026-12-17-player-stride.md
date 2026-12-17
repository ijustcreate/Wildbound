# BUG-00590 · Player stride cadence

Modified source based on 42689d83. No desktop package or shortcut changes.
The 12 Hz walk and 15 Hz run sampler held player steps while positions advanced.
The loaded renderer also rounded strides to whole clip frames. Players now use
fractional distance in both paths. NPC beats, idle caching and artwork are unchanged.

Run node node_modules/electron/cli.js scripts/verify-player-stride.cjs --mute-audio.
Side view at size 43 over one full cycle, 60 intervals. Walk/run pixel changes
were 12/15 normally and 12/12 under forced load. Bypassing only the shared clock
left 24/12 under load. Final counts were 60/60 in both cases. Turn, pace and stop
smoke checks ran. 19 pixel-beats, scene-reuse and player-motion tests passed.
Full-scene frame cost and controller feel remain unmeasured.
