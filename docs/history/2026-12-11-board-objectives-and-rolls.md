# Board objectives and roll presentation

Several objectives resolved to generic inventory artwork or shared fallback points. New bottom-centered pixel sprites use a warm upper-left light and cool shadows. Encounter placement now checks nearby active objectives, terrain and spacing, with routes for the pond, door lamps, tree, crate shelter and directional puzzles. Existing saved quests keep their coordinates. Clearance checks do not prove pathfinding in every custom house.

Rolls omit the progress footer and toast. The center shows the action or destination with a steady fade instead of grain masks. Default Homestead travel reveal is 2.4 seconds. The traveler lifts into a tightening spiral without a banner covering the table. Ordinary XP collections keep their blue orbs and numeric feedback without a particle burst.

Muted temporary-profile Electron ran 40 checks in scripts/verify-wilds-board.cjs with no renderer errors. Captures under test-output/wilds-board/source include the objective sheet at native and double size, roll phases, travel and the pull sequence. Focused Node tests passed 24 of 25 including all board and XP collection cases. The enemy equipment drop-rate assertion also failed when reloading the original changed modules and test from HEAD. No drop-rate changes. No physical controller or phone test.

Source only on Wildbound_worlds at 39f32ce278a4057dea6d8e0bf4afa95a1cc7ac39 plus uncommitted work. No package, shortcut, player profile or publication changes.
