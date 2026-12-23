# Classic victory returns to the playable lobby

## Symptom and cause
Classic completion sealed the board, emptied the level scenery, and left the party and chest inside the resulting void when the victory report closed. The app now performs the actual lobby transition immediately at victory (also when restoring an older won Classic checkpoint), preserving the normal report and using the normal selected-hero return path. Connected Wildbound, Wilds, persistent worlds and the TV victory flow keep their own existing result paths.

## Player experience
The chest appears on the open lobby floor at (420,401), using the native victory chest art, reachable on arrival. Every returning explorer is placed within interaction range. Interact opens the same party treasure storage; free backpack space is required. The new chest uses the regular ownership-aware item-grid/loot-all actions, has a collision footprint, and doesn't offer redundant "Return to lobby" or "Restart level" buttons in the lobby.

The profile save stores the remaining classic lobby treasure and completion IDs in the same record as hero inventories. A reward is transferred exactly once per Classic completion, remains available across relaunch, and is not recreated by a stale won checkpoint. Old completed checkpoints are assigned stable migration IDs; new app-started Classic games have unique IDs at start.

## Verification
- 20 targeted Node checks passed: held Interact through sealing and completion; exact rewards and stale won deduplication; full bag handling and persisted unclaimed loot; six separate arrival positions; non-Classic exclusions; house finale and playable-lobby regressions.
- Two muted native Electron audits with isolated profiles passed: solo and two-explorer held-Interact completion; actual app rendered the lobby with victory result modal; selected profile identities, inventory quantities, coins, and exact rewards preserved; both explorers in reach; real lobby input opened the correct explorer's chest; UI Loot all moved both treasures to that backpack; stale checkpoint didn't refill rewards; zero renderer errors. Screenshots confirmed native chest on open floor and correct victory report.
- Hardware multiplayer/controller testing and exact combined release packaging are separate handoff steps. No normal player save touched. This source patch is based on the exact modified Alpha186 stage (base 4a27997fc8ce62c7bcea0144b0fe8192d96d1301). 
