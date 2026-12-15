# Maple Court at home

BUG-00133, BUG-00134 and BUG-00135. Modified Wildbound_worlds source based on 2d01cb2e. Launch the normal-profile source Electron game with npm start. No package build, save migration, shortcut change or push.

Previously everyone stood near the entry until their next outside trip. The eight schedules in src/maple-court-home.mjs now assign reachable positions at actual fixtures, stagger meals and bedtimes, and continue into the existing outdoor routines. Children sleep earlier. The Reed and Finch layouts gained missing furniture. The Finch chair was moved to keep the entrance clear. Scoped in-memory routes follow intact floor plans and skip activities with broken or player-occupied fixtures. Day changes preserve indoor walking. Normal clock jumps restore the scheduled activity.

The reference index had no matching cooking or sleep clips. Rendering uses Wildbound's chair and couch pose, appliance effects, lobby television, speech and bed sleeper. Small pixel details show dishes, steam, bites, reading and changing TV programs. Appliance effects do not alter the player's kettle progress or consume supplies. Bedrooms are shared. The TV shows are ambient animations. The actors are nonblocking, so they can pass one another. Room navigation conservatively avoids original furniture footprints after destruction.

BUG-00145 restored the missing islands import used during spider-den deck setup. This unrelated renderer startup error was encountered during the source check. No den gameplay test.

Verified a full simulated cycle, meal seating for all households, sleeping, player priority, broken stoves, cleared gates and both shops in 85 targeted Node tests. Muted source Electron review uses node scripts/verify-wilds-board.cjs --final --court with an isolated profile. Inspect the court-home-* cutaways in test-output/final-expedition/source. No hardware playthrough or audio listening.

Final Electron check passed 142 checks with no renderer errors. Reviewed meal bubble clearance, sleeping faces, stove and TV in the revised captures.
