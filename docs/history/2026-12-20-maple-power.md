# Maple Town backyard and utility lines

BUG-00932 through BUG-00935. Modified source on Wildbound_worlds based on f9394947. No packaged build or profile change.

The court filter dropped the Overlook subjects while structureBlocked kept the hedge collision. Keep the original depth-sorted maze parts. The original Maple street and yard captures in the isolated Electron survey established the 147-pixel wire height, native player scale, street palette and equipment positions. The local art index had no matching utility pole. Retain the quest poster after breakage.

Use courtDamage for individual whole yard fixtures and poles, keeping the shared layouts intact. Ground chalk stays painted. Ordinary equipment breaks in one sword hit and poles in three. A live tip deals 12 base damage through normal mitigation, pushes up to 24 pixels and stuns for one second. Both ends detached means no power.

Review passes fixed crossing conductors, aligned sparrow feet with sway and reduced spark overlap on the skeleton. The last pass adjusted crossarm headings, moved fallen notices to ground level and tracked parked bikes away from the rack.

Verification on December 20. All 19 checks in scripts/verify-maple-power.cjs passed in muted isolated source Electron with no renderer errors. Reviewed gameplay captures of the maze, yard before and after, intact and damaged street, eight headings and shock poses. The test player went from 100 to 92.2 HP and regained control after the stun. The 86 Maple, structure destruction and wire sparrow tests passed during the work. No physical controller, multiplayer or packaged build test. The restore check reconstructs court structures from serialized damage in memory.
