# Reed Sharks and their habitats

| Habitat | Where | Residents |
| --- | --- | --- |
| Mako Grass Clearing | East of the Homestead wheat fields, (9850, 7040) | 5 Mako |
| Leopard Wheat Field | Southeast of Jungle Ruins station, (4270, 2750) | 4 Leopard |
| Great White Cave Grass | East of the Caverns exit portal, (8780, 5530) in the Caverns | 1 Great White |
| Streamer Lavender Field | Between Frostmere and East Forest, (11320, 5090) | 6 Streamers |

The three schools have one female matriarch each, 15% larger with 20% more health. Streamers are the smallest variety. The Great White is larger and solitary. Schools rotate through their fields in formation and use the Wild Lands population keys, hibernation and defeat timers. Patrolling sharks show the upper edge of their dorsal fins where intact vegetation provides cover. The plant wakes use the enemy's smaller bend radius. Telegraphing a bite reveals the full body.

The motion donor is Wowhead TBC Warp Stalker NPC 18464, display 20025, M2 126410. The bounded M2 reader samples the embedded idle, walk, run, unarmed attack and death sequences. The converter records normalized stride and body timing only. All facing geometry, articulated parts, rear-knee orientation, forward rear claw, fin handles and tailless silhouette are native. The single rear leg uses one source hind contact envelope. The model and textures are absent from the runtime package. Rig Studio exposes a separate editable subject for each variety.

Run `node scripts/import-reed-shark-stride.cjs <path-to-126410.m2>` to reproduce the compact motion inputs. Run `electron scripts/verify-reed-sharks.cjs --mute-audio` to check the actual desktop renderer, Wild Lands population, combat loop and rig subjects in an isolated profile. Its reports and captures are written to `test-output/reed-sharks/`.

The initial front and rear views showed only the edge of two overlapping fin panels, and the rear projection tucked that edge behind the skull. The revised rig draws both end-on profiles and keeps the upper pixels above the head. The crop-tip draw uses the same silhouette as the full creature. The verifier checks visible fin pixels in both views for every variant.

Desktop 1.2.321 was packaged from modified source based on bbfb9f783e6b0df790e82644dd0acf1288bdbfc5. The normal-profile Wildbound Worlds (1.2.321) shortcut targets Play Wildbound.cmd with -BuildDirectory "dist\1.2.321\Wildbound-win32-x64". The executable passed an isolated muted boot. All 97 focused checks passed on source and on the packaged renderer with no renderer errors. Eighteen runtime files matched the final source by SHA-256. The broad regression run was stopped after 216 passes.

## Pursuit and field edges

Provoked Reed Sharks keep their target beyond the grass edge. The leash extends 176 world units beyond the field bounds. A shark that loses its target or reaches the leash stops attacking and walks to its original spawn point before resuming patrol. A hit can provoke a shark beyond its normal notice range. The desktop verifier proved the Mako could take a hit, chase and bite outside the clearing, then break off and return even with a player nearby.

Medium and short grass taper both the Mako clearing and the Great White's cave patch. The tallest stalks are 12% shorter and blades are about 35% narrower. Foreground stalks now fade by root overlap instead of using a hard screen-space mask. Movement bends stalks out from both sides of the track, and the last part of the wake closes within about 2.4 seconds. The Great White's habitat is the Caverns, east of the exit portal.

Desktop 1.2.328 includes the narrower blades, graduated field edges and pursuit leash. It was packaged from modified source at bbfb9f783e6b0df790e82644dd0acf1288bdbfc5. The normal-profile Wildbound Worlds (1.2.328) shortcut targets Play Wildbound.cmd with -BuildDirectory "dist\1.2.328\Wildbound-win32-x64". The packaged executable passed muted boot and 106 focused renderer checks. The 20 focused grass tests passed and eight runtime files matched the packaged source byte for byte.
