# 2026-12-28 - Fresh-character Floo debug lesson

Felix reported that he could not use the Hearth Mouse to teach all destinations on a new character. The previous dialogue hid **Teach me all Floo locations** and rejected the action without a wand; even taught explorers could not open a fresh lobby trip until every player met the normal Wildbound completion/board-portal gate. The fresh hero also starts without powder or a lit hearth.

## Fix

- The existing mouse lesson is explicitly labelled debug and visible to a completely fresh hero. It learns the canonical network registry (currently twelve linked hearths, including Hogwarts Observatory, Felix's Arcade, Iri's Twilight refuge, the Hidden Library, and the ordinary Iri house) plus the lobby. Only that character receives the journal flag.
- Use the explicit per-character lesson as an alternative to the campaign gate **only** for lobby Floo trips, and only for eligible members of the traveling party. The ordinary Wilds adventure menu and normal region/win unlock remain unchanged. The same debug flag bypasses the inn wand gate on Floo entry and the existing arcade pixel gate, never the physical inn door.
- After the explicit lesson alone, the lobby tutor lights the visible hearth and offers the same one-time three-powder gift, even without a wand. Powder is never granted merely by choosing Teach. Ordinary ignition, gift requirements, food trade, inventory/currency, and one pinch per Floo trip remain intact.
- Reconcile the explicit debug flag, one-time gift and Floo discoveries between profile/checkpoint snapshots for the same hero so a stale expedition cannot erase teaching. A separate newly selected hero remains undiscovered.

## Checks

- 38/38 focused Node tests passed, including the new fresh-character suite, existing Iri Twilight, whale, arcade and normal Wilds unlock checks. Fresh taught arrivals at Hogwarts Observatory, Iri Twilight, Felix's Arcade and Three Broomsticks each spend precisely one pinch.
- Full native tests/verify-fresh-floo-debug-native.cjs: 17/17 checks passed, zero renderer errors, isolated muted profile. Fresh actual profile, physical mouse emergence, real interact and pointer click, no automatic discovery or fire, Teach reveals all twelve address buttons, explicit one-time gift, actual lobby trip into Hogwarts Observatory via the app's startup gate. Observatory finished preparation and rendered, and normal campaign completion stayed locked. Screenshots and report are local test-output/fresh-floo-debug-native.
- Wider 43-test pass had one previously existing unrelated board-portal opening timing failure (classic-discovery.test.mjs:58). Reproduced precisely on exact tracked HEAD 92563f7d using a temporary source-loader supplying each dirty tracked module from HEAD, with no reset or concurrent source changes.
- Source only, based on 92563f7d. No packaging, commit/push, personal saves, or live play sessions modified by this work. Physical gamepad/iPhone not tested.

Feedback catalogue: BUG-01502 ready for user testing.