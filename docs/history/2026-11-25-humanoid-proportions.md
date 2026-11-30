# Earlier humanoid body proportions with the new heads

The compact body came from a renderer adjustment that lowered the pelvis, torso, hands and head and shortened the legs. The original joints and animation clips were still present in the authored rig. The shared humanoid renderer now uses those joints directly and draws the earlier narrow coat, limbs and boots on them. The directional skull, hair, eyes and lower-jaw fit still use the newer artwork. The shared path reaches custom explorers, Greyhaven’s cast and player-backed NPCs such as the Hogwarts residents.

Held-item and projectile launch positions use the same original pose as the body. Rig Studio and Item Studio use that pose for their guides and previews. Existing authored layer tags, dedicated creature rigs and costume scale choices retain their established behavior.

The pre-compaction body reference is `test-output/chibi-explorer/baseline-sheet.png`. The standing comparison is in `test-output/explorer-proportions-review/stock-explorer-body-comparison.png`. At gameplay size the restored front, profile and rear stood three to four pixels taller, with the same foot pivots. The body drawing routines matched the previous full-height branch on 2,048 sampled part renders across all eight facings and two palettes.

The focused suite passed 70 tests covering the native pose, the current head, equipment, launch origins, Studio, and Greyhaven and Hogwarts characters. The muted source renderer passed 384 pose samples across idle, the full run cycle, pickup, mining and held actions. All 96 fitted-outfit and independent-rig controls matched their baselines. The Greyhaven cast and outlaw walkthroughs passed another 64 source checks, and the cast sprite lineup was refreshed from the restored renderer.

## Desktop 1.2.196

The executable is `dist/1.2.196/Wildbound-win32-x64/Wildbound.exe`. It was packaged from modified source at `a5537f3d36015b49f44f3073354d6e1d1329f98f`. The normal-profile `Wildbound Worlds (1.2.196)` shortcut targets `Play Wildbound.cmd -BuildDirectory "dist\1.2.196\Wildbound-win32-x64"`.

The exact package passed a muted boot and 64 cast and outlaw checks. The body art, head art, renderer, Item Studio preview and authored rig matched the source files by SHA-256.
