# Canopy Chess and Wizard chess

Modified source at cefaa602. The controller had no D-pad exit from the board and the panel relied on focus-visible. Moving past the lower edge now focuses Show danger. Bumpers cycle enabled controls, vertical navigation follows rows, and Back returns to the board. Each local seat retains its last destination. Solo replies leave focus alone.

The tapered projection shares an inverse with pointer picking. Pale red marks legal threats and check, gold marks selection and paired chevrons mark captures. The toggle reuses the existing field setting. Wizard chess defaults off. The host stores two independent army and color choices under field.chessArmies. These affect only presentation. The six roles per army use board-scale sprite layers with moving legs, weapons and defeat poses. Study 81 informed the helmet openings and Study 117 the spacing of grouped controls. No reviewed chess match was found.

Review caught wrapping at 826 by 532, clipped coordinates, a bad separator and similar back-rank silhouettes. Adjusted spacing and glyphs, strengthened crests and crowns, then moved capture cues outside the units and routed en passant via the captured pawn. Reviewed both sizes and timed combat frames in muted Electron.

15 chess tests passed. scripts/verify-wizard-chess.cjs checked the real dialog in isolated Electron, simulated pad navigation, AI reply, live changes, compact fit, timed capture frames, undo, redo and new rival. scripts/verify-train-chess.cjs passed the full game train and park checks with simulated input. No physical gamepad check or full holiday suite. Source only. No package, shortcut or normal/preview profile changes.

## Native humanoid revision

The first pieces only shifted boots and turned the whole sprite on defeat. All twelve now use a private defaultNativePlayerMotion rig with poseAt and projectPoint. Stock walk/run, block, punch_right, slash, swipe_big, cast, scythe_reap and death tracks animate the same joints as the player. The chess painter attaches custom armor and gear to projected joints. No authored rig or equipment data changed. Study 293 informed stance and shield separation. Reviewed the initial crowded crests and weapons over faces, adjusted facing, vertical size and grip direction, then checked strike trails, spell effects and collapse. Extra travel time scales with distance. Local rotation waits for combat.

16 chess tests passed including all eight walk facings and attack and death tracks for both sets. Muted Electron rendered the twelve-role sheet, eleven capture samples and simulated controller interactions. Full-game train and park checks passed with classic pieces. The separate six-duel preview uses the game painter at increased scale. No physical controller, packaged build, or Studio editing. Source remains modified at cefaa602.

## Board scale, wand access, cavalry and lighting

Increased the base Wizard scale by 12 percent and fitted the tallest crests to crowded ranks. Kings and queens have extra width and height. The active character needs a wand in hand1, hand2 or a positive direct inventory slot. Storage never counts. Local turns check each player and preserve the previous solo appearance. Both knights use the pinto seat and gait with custom rider armor. The undead mount draws a skull, spine, ribs and legs from the same joint positions. Bishop captures wait for the wand bolt and fall before walking. Heavy rooks sprint at targets and walk around the king on castles.

The existing attack scan can now collect every checker for a gold and orange highlight. Both modes draw a non-interactive check badge that shifts to clear nearby pieces. Projected silhouettes follow the game shadow setting, board rotation and runtime sun. Corrected thin side projections and clipped shadows at the board edge. Simple shadows remain when disabled.

Modified source cefaa602. 19 chess tests passed. Muted verify-wizard-chess and verify-train-chess passed, including storage-only local handoff, both hands, saved preferences, both board styles with shadows off and two sun angles, click checks, bishop and knight captures, rook charge and kingside castle. Reviewed straight, diamond and compact renders. Double check and both rook traversal directions covered by unit tests. Reviewed timed renderer samples and verified a 152-frame board preview. No hardware pad, packaged build or changes to launcher or user profiles.

## Battle animation, horses and rotating spectators

The horse shoulder was too low for its fixed foreleg lengths, forcing an exaggerated forward bend. The shared stock rig now supports the body with nearly straight resting forelegs, planted staggered feet, a higher hip and delayed head, tail and ear motion. Authored overrides are unchanged. Refined the silhouettes of all twelve costumes, including larger mounted knights and skeletal tower guards. Corrected gear crossing faces and ribs covering boots. Units face the opposing rank.

Classic pieces slide in 225 ms. Wizard walking uses 650 ms per square with separate charging, casting, hit and death stages. Nearby allies react within one square. Pawn lines each roll once at 10 percent on qualifying moves. Removed base circles and rounded the balloons with 92 percent opacity.

Fixed screen stands detached from the rotating board. Captures now summon on opposite wooden edges, walk and pause facing the action. Live and fallen units share depth sorting and shadow projection. Spectators never enter hit testing. The move history drives the crowd through undo, redo and reset. Spectators have a 55 percent cheer chance on a capture or check, boo losses and celebrate wins in waves with survivors.

Modified source based on cefaa602. All 28 horse and chess tests passed, including fractional idle frames and 30 spectator positions at 32 rotation angles. Muted Electron source checks passed for Wizard Chess, train and park handoffs and the shared pinto rig. Reviewed eight directions for each outfit, crowded edges, combat and checkmate. Decoded the 293-frame local preview. No hardware controller test, new package, launcher change or player profile change.

## Parchment dock and offstage spectators

The dock put every setting beside match actions and the captured units walked on the rim. Switched to the shared Wildbound parchment and jade assets, consolidated the turn and rival details and hid empty trays. Options starts collapsed and contains danger, wand-gated Wizard Chess and available costume controls. Recent moves move into Options when captures occupy the summary. Back collapses the settings before leaving. The enlarged canvas starts with the first Wizard capture. Full-size spectators now walk on the ground outside the frame, on opposite sides projected through the board camera. Updated the human rook tower shield and armor plus both sets of royal crowns, mantles and robes.

Modified source cefaa602. All 25 chess tests passed, including the offstage projection check at 32 angles. Muted Electron Wizard, train and park checks passed with simulated pad input, keyboard, mouse, solo and local turns, compact and expanded settings. Inspected eight facings, maximum crowd and the 293-frame preview. No physical pad or new package. Launcher and save profiles unchanged.

## Stable Wizard Chess scale

The first capture changed the canvas aspect ratio and dialog width. Allocate the same offstage area throughout Wizard Chess, including the initial position, and reserve the capture tray height so the dock stays put. The board still adapts to the available window. Full-size spectators walk beyond the rim and their bubbles use the extra space above them.

Modified source cefaa602. All 25 chess tests passed. Muted Electron compared the rendered playing surface and backing dimensions during 13 capture frames, after the reply and at checkmate, undo and new game. Checked compact before and after screenshots. No new package or profile changes.

## Desktop alphav0.107 and Wizard Chess Endless

The equipped and backpack wand switch is now on the main action row. Pumpkin wands are album relics so the old base check missed them. Count eligible items in carried bags, excluding external storage. Options holds the solo Wizard Chess Endless launch for wand owners without a win requirement. Regular games show a dedicated win, loss or draw panel with reason and score after animation, cleared on Undo or New game.

Endless starts from standard ranks. The deterministic chunk cache samples tinted, reduced Wilds meadow patches, with pine and rock obstacles outside the opening eight squares. Each pawn can sprint after three intervening own turns. No promotion or sideline respawns. Queen range 10, bishop and rook 7. Capture-the-king rules use warnings instead of checkmate, with one eligible fallen unit returned per defeated army and a new wave. Solo runs remain in memory while the dialog stays open, separate from the saved standard game. No multiplayer, castling or en passant in this experimental mode.

Desktop rebuild ran 3,589 tests successfully while further work was in progress. The final 30 chess tests included Endless. The intermediate .106 package preceded final UI refinements. Repackaged modified source cefaa602dcaa11a0ffc06d84c79bd4c643997c10 via the shared allocator as alphav0.107. Checked 1,836 runtime files and 7,794 imports. Verified the normal profile shortcut Wildbound (alphav0.107).lnk targets Play Wildbound.cmd -BuildDirectory "dist\alphav0.107\Wildbound-win32-x64" and the launcher check resolves the corresponding Wildbound.exe. All chess files matched. Muted isolated Electron checks loaded packaged park and train tables and tested controller routing, the three outcomes, Endless movement, enemy response, recovery and return to classic. No physical controller test, no changes to existing sessions or saves.

## Desktop alphav0.108 and Endless camera

The former dialog-only world and fixed projection lost progress on exit and could not rotate. Versioned hero.field.endlessChess snapshots keep the army, cooldowns, rewards, cleared cells, turn, cursor and camera. The seed reconstructs chunks. Save moves before animating so a pending enemy reply resumes once. New world requires a second press. Drag to pan, Q/E or LT/RT to turn. The soft viewport follows exploration beyond the initial ranks.

Review found repeated meadow seams and hard-to-read blockers under faded crowns. Staggered the tufts and kept roots solid with quick occlusion and slower recovery. Reviewed straight, diagonal, mid-turn and distant terrain in muted Electron. RECORD_ENDLESS=1 with scripts/verify-endless-save.cjs records preview frames. The isolated profile harness uses Profiles with localStorage in two Electron processes. It does not exercise native save IPC or nonpersistent editor sessions.

Packaged modified cefaa602dcaa11a0ffc06d84c79bd4c643997c10 as alphav0.108. All 32 chess tests and source wizard Electron suite passed. Checked 1,836 runtime files, 7,795 imports, packaged chess hashes, packaged restart, eight angles, park/train integration and launcher identity. No physical pad or full suite rerun. Normal profile shortcut Wildbound (alphav0.108).lnk targets Play Wildbound.cmd -BuildDirectory "dist\alphav0.108\Wildbound-win32-x64".

## Desktop alphav0.109 and Endless camera controls

The fixed camera scale and unused right stick made distant terrain difficult to explore. Wheel zoom anchors the pointer between 55% and 250%. Both render layers, picking and camera follow share that scale. The view persists per character and older snapshots default to 100%. Right stick uses a radial dead zone and analog speed in screen directions while the board has focus. Confirm reveals a distant cursor before acting.

Inspected both zoom extremes in muted Electron. Wait for painted frames after turning before testing pointer targeting. Source restart, eight angles, off-center bishop selection, simulated pan, dead zone, wizard regression and 32 chess tests passed. No physical controller test. Packaged modified cefaa602dcaa11a0ffc06d84c79bd4c643997c10. Verified matching chess files, build identity and normal profile shortcut Wildbound (alphav0.109).lnk targeting Play Wildbound.cmd -BuildDirectory "dist\alphav0.109\Wildbound-win32-x64".

## Desktop alphav0.112 and the Endless tabletop

The former chess projection multiplied both tile axes by an angle-dependent factor, giving a zoom of up to 41 percent as the board turned. Keep scale fixed, with a camera-relative taper and matching inverse. Endless projects the meadow and its shadows into a stationary oval. The user's sketch and carvedBoardFrame in wildbound-chess-ui.mjs informed its outline, wood planes and inlays. No matching library chess review. Anchor drag, zoom and camera follow to the tabletop. Classic and Endless now share wildbound-chess-highlights.mjs. Endless checks the position after a proposed move for unsafe destinations and marks the units attacking a king.

Review found missing crowns near the rear rim, shadows from outside the surface and a check badge over the next rank. Use the tile center for visibility and reserve vertical canvas space independent of the tabletop hit area. Fade a local patch over each obstructed unit. Offset the badge if crowded. The isolated tree-rim fixture in verify-endless-save.cjs shows three complete pines and a rock at 900x750 plus a fourth tree overlapping the queen. At extreme zoom the viewport itself can still crop the scenery.

Intermediate .110 and .111 preceded the final changes. Packaged modified cefaa602dcaa11a0ffc06d84c79bd4c643997c10 as alphav0.112. Verified build identity, matching chess hashes and normal profile shortcut Wildbound (alphav0.112).lnk targeting Play Wildbound.cmd -BuildDirectory "dist\alphav0.112\Wildbound-win32-x64". 34 chess tests including scale at 128 rotations and exposed threats passed. No full repository test rerun or physical controller test.
The alphav0.112 packaged Wizard Chess and Endless save suites passed in isolated muted Electron. Verified angled pan, drag, wheel, crown overflow, highlight colors and recovery. Simulated controls.

## Desktop alphav0.113 and Wizard Chess unit cards

Both Wizard Chess modes now inspect the cursor square or hovered unit above the dock. The user's two annotated screenshots set the placement. No chess card matches in the Desktop art library. drawSoldier supplies live idle portraits with current equipment, skin and team color. Twelve role and army profiles have themed names, quotes, danger lines and a rotated movement pattern. The minimap shows movement rules, with legal destinations still on the board. Pawns show a gold bolt when fresh, grey Used for spent classic double-steps, or a grey bolt and remaining sprint turns in Endless. No save changes.

First review found text wrapping and small faces. Fixed the card width, tightened portrait framing and checked animation across all 12 profiles plus text fit at 390px. Inspected the actual three-turn grey cooldown after an Endless sprint. 36 chess tests passed. Normal profile Wildbound (alphav0.113).lnk targets Play Wildbound.cmd -BuildDirectory "dist\alphav0.113\Wildbound-win32-x64". Launcher identity and packaged chess hashes checked against modified cefaa602dcaa11a0ffc06d84c79bd4c643997c10. Automated muted Electron with synthetic controls, no physical gamepad or full game suite rerun.

## Desktop alphav0.114 — individual voices and Monsters

Role-based cards repeated names and Endless only remembered fallen roles. Both modes now use a 32-member cast. Standard chess tracks starting slots through history. Endless v2 persists slots for living and fallen units, allows named revivals and numbers subsequent enemy casts. V1 saves infer identities once from role and available files. Use this build for upgraded saves. Both teams can cycle to Monsters in Wizard options. Reviewed all six roles in eight directions, adjusted portrait cropping, rider contrast and rear details, then checked identity independently of skin.

39 chess tests passed. Muted Electron checked packaged cards, selection, revival, and Dash's cooldown after a two-process restart using isolated local storage. Synthetic controls only. No hardware gamepad, native save IPC or full game suite verification. Launcher identity and chess file hashes verified. Normal profile Wildbound (alphav0.114).lnk targets Play Wildbound.cmd -BuildDirectory "dist\alphav0.114\Wildbound-win32-x64" from modified cefaa602dcaa11a0ffc06d84c79bd4c643997c10.

## Desktop alphav0.118 — Wild Court, Dusk Coven, board scale and reactions

Wild Court uses native slime, sandy tarantula, imp, Murk Wolf, succubus and Dreadmane Lion rigs. Crown follows the head. Dusk Coven uses original hooded spirits, sentries, archers, duelists, matriarch and elder on the chess skeleton. Local references bera-succubusv2.gif (wing silhouette) and Witch-Pixel-Character-Sprite-Sheets-Pack.gif (dark hood contrast), native creature and chess proportions. Reviewed 8 directions and animated cards. Enlarged crown, improved collars, lowered shoulder plates, differentiated elder with silver braids and gave archers quivers.

The spectator canvas and portrait used to reduce playable scale. Shared 392 by 270 surface now sizes both modes. Walking rails outside the rim rotate independently of layout. Full-panel gradient caused abrupt dark edges. Closest-side fade now ends inside the surface area. At 1424x780 and 1050x850 both modes measured 780 CSS px, at 826x532 and 660x620 both measured 438.45 and 566.21 respectively. No dock overflow on these collapsed layouts. Reviewed flat and diamond captures with spectators. Unconditional nearby reactions and arrival boos replaced by seeded responses, 40% silent events, two-witness cap, intermittent victory cheers, 25 bubble variants. Endless has capture witnesses without spectators.

39 chess tests passed. Packaged source verified with verify-wizard-chess, verify-chess-scale and verify-chess-cards in muted isolated Electron. Synthetic controls only, no physical gamepad or full suite. Normal profile Wildbound (alphav0.118).lnk targets Play Wildbound.cmd -BuildDirectory "dist\alphav0.118\Wildbound-win32-x64". Build identity, shortcut and packaged chess hashes checked, modified cefaa602dcaa11a0ffc06d84c79bd4c643997c10.
