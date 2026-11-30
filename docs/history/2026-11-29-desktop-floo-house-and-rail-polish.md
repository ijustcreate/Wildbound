# Desktop, lobby Floo, house art, and railway polish

The Nothing keeps controller explorers visible and responsive after an ordinary mouse click activates another Windows app. The desktop overlay accepts a mouse press over a controller explorer, follows the captured pointer, and returns the explorer to clear Wild Lands ground when dropped on the playfield. Clicking outside the explorer reaches the app underneath. Keyboard explorers hide when Wildbound loses focus. The shaped game window now keeps actual player HUD and popup rectangles opaque while adjacent lake pixels show the desktop. The loading screen reads “THE WILDS ARE WAKING”.

The marked practice target and rail moved to the lobby’s lower lane. The fireplace shifted 36 lobby world units right and stays lit after a goal, including after ball reset and subsequent goals. A player with Floo Powder can interact at the lit grate. Joined local explorers receive player-owned votes naming the initiator and destination. A single No cancels. Solo travel or unanimous approval begins a fresh Wilds checkpoint at the chosen linked hearth and spends one powder from the initiator.

The Wild Lands minimap renders smaller door icons, five landmark icons, and route-colored station markers. Wilds Junction has one shared marker. Notices form compact bottom-centered toasts that wrap on narrow windows and stay in their owner’s split pane.

The Garden Villa and Wilds Homestead share rebuilt furniture, appliance, and tabletop artwork. Nineteen fixture types have four native headings, with the existing 90° builder control preserving the corresponding footprint and turning items on furniture with it. Windows have recessed glazing and visible sills. Doors swing on their hinges, wide gates open in two leaves, the garage shutter lifts, and backyard fences show raised posts and a visible board face. Saved open state and interaction geometry are preserved.

The locomotive barrel is slimmer and meets the conductor cab at its front plane. The ornate bridge spans the northern Pearlwater–Northwind crossing. The Hogwarts approaches retain standard decks, piers, and the working magic barrier. Entering private storage keeps the last outdoor framing rather than switching to the locomotive. A shared game still follows explorers who remain outside.

## Verification

- Muted Windows Electron exercised normal focus loss, background input with a simulated pad, drag return, HUD retention, and the lake aperture. A guarded physical Windows mouse replay delivered clicks to an independent process and recorded pickup, move, and drop. The standalone focus fixture was intermittent in this environment. Physical controller hardware and a cross-monitor drag were not exercised.
- The muted lobby replay passed 38 checks. The focused Floo suite covered all seven linked destinations with six travelers, separate landings, checkpoint reload, an exact one-powder charge, and denied starts.
- Muted Electron passed 12 minimap, 10 announcement, 10 northern bridge, 20 locomotive craft, 27 house architecture, and 56 storage checks. The house angle sheet rendered 19 fixtures in four directions. The full house render and editor smoke reported zero renderer errors.
- The broad Node run reached a pre-existing Hogwarts portrait import cycle reproduced from desktop 1.2.236. A separate extended northern-rail run hit an existing reef-obstacle simulation assertion. Focused bridge and veil checks passed.

## Desktop build 1.2.241

The executable and manifest both report 1.2.241 from modified `Wildbound_worlds` source at `a5537f3d36015b49f44f3073354d6e1d1329f98f`. The packaged executable booted muted to the lobby. All 2,395 runtime and artwork files in the content check match the source.

`Wildbound Worlds (1.2.241).lnk` targets this checkout’s `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.241\Wildbound-win32-x64"` and uses the normal save profile. The launcher identity check and the shortcut’s resolved target, arguments, working directory, and icon passed.

The packaged app passed the lobby, storage, house architecture, furniture angles, minimap, train toast, bridge, and locomotive scene replays. Windows’ native portal region check passed on the packaged app. The executable’s full portal replay hit Electron’s screenshot capture error after resize, and the replay passed through the local Electron runner against the same packaged files, including the compact aperture, actual HUD and popup overlap, and restored opening.

## Homestead fixtures, bridge driving, and northern curves

The tap and four burner flames follow the actual appliance models in all four orientations. The basin fills and drains within its inside rim. Broken appliance sections remove their water, flame, and light effects. Dining chairs face the adjacent table when no direction was authored. The active kitchen’s lower pair face north. Use Interact to sit and Interact, movement, or Jump to get up. Each chair has one occupant. Checkpoints keep the clear floor approach next to the chair.

The sofa’s visible cushion, arms, and back supply their distinct jump and collision heights. Indoor plants collide around the pot. Broken furniture removes the raised artwork above the missing footing. Sofa debris uses torn upholstery, stuffing, and split wood sized to the broken section. The fixes use the active house dimensions.

Vehicles use the actual intact wooden and railway deck surfaces for traction and sinking. Open water and broken rail spans still allow sinking. Tree clearance covers both live rail loops and the road-bridge approaches. Saved house placements remain in the layout, and unsafe trees are omitted from the playable corridor. Live Edit rejects new positions in that corridor.

The smallest measured stock northern curve radius rose from 42 to 391 world pixels. The stock bends west of Wilds Junction and east of Northwind Harbor were widened and the station markers still follow their tracks. Older stock checkpoints reproject the train and damaged spans to the revised line. Saved authored points retain their coordinates and elevations, and an edited route keeps its previous geometry when widening would make its grade invalid.

The northern reef-school obstacle test still fails at the same assertion on the 1.2.246 baseline. The focused curvature, station, and checkpoint tests pass.

Wildbound **1.2.248** was packaged from modified source at `a5537f3d36015b49f44f3073354d6e1d1329f98f`. Its muted executable boot and byte check of 2,402 runtime files passed. The exact package passed 79 kitchen, 19 sofa and pot, 24 sectional model, 14 car crossing, and 27 rail and Live Edit checks. Live Edit used the visible button, pointer drags, Undo, Redo, Save, and a fresh isolated expedition. The captures are under `test-output/homestead-kitchen/1.2.248/`, `test-output/homestead-car-bridge/1.2.248/`, and `test-output/railway-clearance/1.2.248/`.

## Tree appearance during chopping

The first chop used to switch from a raster drawn at an artificial origin to a live tree drawn at its world position. Trees with implicit artwork derived a different trunk, crown, or root from those coordinates. The nearby, distant, preview, and streamed tree painters now use the same world identity and root. A standing tree can keep its raster while the harvest gauge updates separately. The existing fall and stump draw from that same tree, and its normal log drop still fires once.

Wildbound **1.2.249** passed the packaged kitchen, sofa and plant, bridge driving, rail editing, and tree-hit checks in muted Windows Electron. The exact build passed a 2,402-file source comparison and a muted executable boot. The normal-profile desktop shortcut Wildbound Worlds (1.2.249).lnk points to Play Wildbound.cmd with -BuildDirectory "dist\1.2.249\Wildbound-win32-x64". It was built from modified source at a5537f3d36015b49f44f3073354d6e1d1329f98f.
