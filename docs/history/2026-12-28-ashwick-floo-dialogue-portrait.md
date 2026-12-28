# 2026-12-28 - Ashwick, welcoming Floo specialist

Felix corrected the scope from broad onboarding to the shy, friendly Hearth Mouse who knows the Floo Network; his friend Frodo is the separate Gameboard cat.

- New conversational greeting starts "Hey, hi there. Oh!" for new adventurers and welcomes veteran travelers naturally. It notices the selected hero's actual equipped or carried wand by item name, plus real personal storage when a wand is put away and the count of independently learned linked hearths. No unsupported claim of item provenance: Starter wand is its actual catalogue model; transfers intentionally strip starterStock. Normal options explain discovery, lit hearth travel, the one-pinch fare, campaign unlock, Starter chest at the lower-right lobby wall and the Three Broomsticks' wand rule. One-time gift status and explicit debug lesson remain independent; read-only help cannot grant gear, powder, destinations or flags.
- New close-up uses native 18x23 pixel renders from Ashwick's existing articulated mouse/hat rig, holding the upright head and shoulders, preserving the pointed hat/ears and hiding tail/limbs only on the portrait. A small finite sequence of cached authentic mouth-open/closed frames accompanies each utterance, then remains still, without live canvas context dependency, WebAudio, or running timers. Narrow portrait fits the shared dialogue shell.
- Ashwick's off-duty friendship path, coordinated with Frodo's separate behavior, emerges every 90 idle seconds only with permission, walks cleared intermediate route, greets Frodo near the board and walks home; it does not offer dialogue while visiting. A real player/conversation prevents playtime visits and the guest flag wakes the normal hearth host. Existing home appearance/departure rules unchanged. Frodo/handshake integration has its own parallel verification.

## Verification

- 41/41 focused automated tests through the final source pass, including existing ordinary/debug Floo/whale/Iri/arcade and normal Wilds unlock; state-aware Ashwick guidance, authentic mouth cadence and interruptible visit lifecycle.
- Native actual full app 22/22, muted isolated profile, zero renderer errors. Clicking both new help options, checking actual Starter chest direction, verifying advice does not mutate the hero, open/closed native pixel image data, fully visible 390px portrait, idle mouth closes and stays closed, then complete fresh debug Floo learning to Hogwarts Observatory with one-pinch fare. Verified screenshots in local test-output/fresh-floo-debug-native, including portrait-wand-help.
- Source only; not packaged or published by this work. No actual player saves touched and no physical iPhone/gamepad test.

Feedback BUG-01508 and BUG-01509 ready for test.