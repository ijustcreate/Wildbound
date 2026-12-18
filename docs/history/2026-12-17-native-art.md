# Native pixel art and equipment review, 2026-12-17

Modified checkout based on cefaa602. No package or launcher change from this work. Tests used isolated muted Electron, without player profiles.

Legacy icons enlarged low-resolution sources. Sword visuals and shield planes diverged across views and hand assignments. Shared blade artwork now covers 30 swords plus the decorative Lake blade. Shield projection and forearm ordering use the grip and facing. Guard and mitigation look up either hand. Compare sword-review/index.html and shield-review/index.html, including motion.html. Keep the original comparison sheets.

AGENTS.md and the project art skill now link docs/NATIVE_PIXEL_ART.md. Use the appropriate canvas for each destination. Run node scripts/art-resolution-audit.mjs to refresh art-audit/index.html data. The 493 legacy inventory IDs are tracked in tests/legacy-inventory-art.txt. Other flags are inspection candidates and may overlap.

106 targeted tests passed. Muted Electron checked viewer selection and playback. Scans found zero empty or edge-touching cells across 63,488 sword and 17,152 shield motion frames. Visual review sampled poses. No hardware playtest, exhaustive manual art review or audio listening test.

## Charged windup follow-up, BUG-00864

A forward elbow target made the drawn-back arm bend backward in profile. Idle arm extension also shortened abruptly at release. Moved the elbow rearward, dropped the grip below it and skipped relaxed stretch during charge. Regenerated both hands in the sword and shield viewers. Open shield-review/motion.html#windup for the paused full hold. Verified 39 targeted tests and 4352 shield charge views in muted Electron. Same modified source base cefaa602, no packaged rebuild or hardware check.

### Marked turnaround revision

A single world vector missed the per-view sword guides. Adjusted the shoulder and elbow and treated the orange strokes as eight projected directions. Mirror both the viewing angle and blade for the opposite hand. Interpolate angle and length into the strike. Both review pages accept #windup. Regenerated charge clips for 31 blades and eight shields in both hands. 40 targeted tests passed. Muted Electron checked 4352 shield views and 816 representative sword views. Same source base cefaa602, no desktop rebuild.
