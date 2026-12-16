# Mystery playthrough and desktop alphav0.47

A walking approach to costume thread left the pet behind the player until the order silently expired. The game now accepts a close handoff after a short approach, releases completed search orders and reports timeouts. Six searches now give feedback while waiting. Added a one-way gallery ride after reversing the bell, next-stop map labels, wrong-control reactions, distinct stage cues and clearer reward notices.

Run node scripts/verify-case-walk.cjs with WILDBOUND_VERIFY_APP pointing at the package resources/app to repeat. It starts an isolated, muted Electron game at the paw chamber with the pet already recruited. It steers using game movement inputs and interact, selects dialogue via inventory actions, tries all six wrong controls, captures scenes and checks prizes through the keys and final exit. Output is under test-output/case-walk. The old museum stairs remain covered separately by Node tests.

34 focused Node tests passed, plus 172 dialogue checks. Ran the full walk against working source and packaged modules. The executable passed its separate muted boot smoke in a temporary profile. No live co-op, manual controller testing or full repository suite.

Source e8e9ed35fad7221ebf6d80785b5010d9c986fc52 with local changes. Packager checked 1749 runtime files. Verified packaged mystery hashes, normal profile, dist/alphav0.47/Wildbound-win32-x64/Wildbound.exe and Desktop Wildbound (alphav0.47).lnk targeting Play Wildbound.cmd -BuildDirectory "dist\alphav0.47\Wildbound-win32-x64".