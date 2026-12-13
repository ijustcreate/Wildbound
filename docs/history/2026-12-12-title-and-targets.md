# Landscape title and lobby targets

Modified source at 39f32ce2, Wildbound_worlds. The disconnected tile paths and unwanted curved object were baked into the landscape PNG. Integrated just the two edited regions from imagegen, preserving the original skeleton and shield. Portrait art and board mechanics unchanged.

Targets previously rendered as flat rings before all actors. Rails stay on the ground while the disks now use scene depth, a raised upper rim and a plank back on the south rail. Added an Electron occlusion comparison to verify-lobby-room-polish.cjs.

39 focused Node tests passed. Muted isolated Electron passed a focused title decode, front/behind comparison and hit flash/report check. Inspected title and lobby captures. Broader lobby-entry and room-polish checks still fail at Studio overlay and TV join respectively. No package, shortcut, profile, commit or deployment changes.

Follow-up: Replaced the simple oval with a relit version of assets/board-minimal.png fitted in perspective under the pawn. Muted Electron title and target checks passed again. Landscape source only.
