# Cemetery approach and station cats

Source checkout 39f32ce2 with existing local edits. No numbered package, shortcut or profile changes.

- Railway station cats could spawn inside benches and counters. Moved their homes into the aisle, added doorway waypoints and a fallback reachable destination. Removed the graveyard stop owl crate before creating fixtures, preserving other IDs.
- Station cargo art now includes a leather valise, iron coal basket and a two-second flame and spark loop. Braziers and trunks use platform paving away from the doorway and each other.
- The coarse biome overlay obscured the detailed cemetery shore. The sand painter now owns that edge. Stepped iron rails and lamp pillars replace the single rail at the existing perimeter gaps.
- Muted source Electron passed verify-station-art.cjs (133 checks including local roaming and treats) and verify-wilds-terrain.cjs (23 checks). Reviewed the Cemetery platform, full flame sequence and shoreline in test-output/station-art/cargo-after. No packaged or hardware controller playtest.
