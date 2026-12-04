# Wildbound gameplay, visual consistency and runtime review

Reviewed the modified desktop source on `Wildbound_worlds` at base commit `17c88378`. Three independent reviewers owned the opening experience, visual consistency and runtime. The coordinating review covered persistence, integration and verification. All save experiments used disposable data.

## Where the game loses character

The first meaningful decision a returning party makes is who to play. The explorer picker visibly offered left and right, but clicking either advanced the selection. A single explorer still got two arrows. The repair gives each direction its own action and only offers the choice when another explorer exists. One Next button would also have been truthful, but going back one explorer could then take a whole trip around the roster. A roster grid would suit a much larger cast and would cost screen space in co-op.

Wildbound has identifiable places. Warm pools of light and individual table settings give the Great Hall a point of view. In the [daylight forest reference](../art/direction/after/forest-day.png), foliage competes with the traveler at walking scale. Count what a player can recognize in motion. A screenshot can be handsome and still fail this test. Compare the [Great Hall](../art/direction/after/great-hall-day.png) at the same scale.

The co-op fireplace image is a harsher identity test. It names Scooby-Doo, Floo Powder and Hogwarts in one frame. The room itself gets “Main Entry.” Those references do their jobs immediately. What can a player identify as *Wildbound's* in two seconds? My candidate is the physical board that changes a place the party already knows. Use that as the reason someone remembers a scene after the borrowed names are gone. This is an editorial judgment from the capture. It needs a first-time player's account to test it.

**Design experiment.** Make one first roll alter the room. The party hears a knock and sees wet footprints leading from the board to a closed door. Give them time to investigate or leave. Ask new players separately what happened, what they chose, and what they expected behind the door. Reuse the existing board, sound, and interaction systems for the trial. Invest in a longer encounter if players remember and understand the moment.

There is already a better model inside Wildbound. In **The Old Well Has Two Ends**, a companion at home can turn the winch for someone who went through the board. Distance gives the two people different jobs. **The Emerald Ferry** has an evocative verse about a living mooring, but its implemented objectives ask the player to loose the rope and reach a landing. The [design brief](../design/wilds-board-event-ideas.md) promised the ride itself. Prototype just the crossing. Let one explorer draw the anaconda away and the other release the rope, with a solo path that allows the same actions in sequence. Reuse the existing travel system until playtests establish whether steering a boat is worth building.

## Mistakes, fixes and alternatives

| Area | Evidence | Decision and trade-off |
| --- | --- | --- |
| Explorer selection | A single saved hero hid the directional error from the old verifier. | Added three distinct saved heroes to the Electron check. It now exercises previous, next, wraparound and the one-hero state. |
| Dialogue | Ordinary key/detail text measured 1.11/1.12 to 1 on parchment. Selected Floo text was similarly faint. | Secondary text inherits the button ink. Final computed contrast ranged from 7.95 to 8.91 to 1 across ordinary, Floo and Twilight controls and selection states. Realm-specific color overrides would multiply combinations to maintain. |
| Checkpoint recovery | A backup destination blocked by a directory made the old character writer report success and replace the primary. The named-world writer used the same broad error handler. With a missing primary, an unreadable character backup could also be mistaken for a new profile. | Publish the backup before replacing a valid primary. Surface write failures and permit retry. A truly absent save still starts cleanly. The profile path now reads and parses a valid predecessor once and stages its original bytes, eliminating a second explicit read and parse for characters, houses, layouts and live edits. A journal could support deeper history but would introduce replay and migration costs. |
| Controlled lion pounce | The aim marker promised 180 units in open terrain. The lion traveled 195 at 20 Hz, 190 at 30 Hz, 180 at 60 Hz and 181.25 at 144 Hz. The old assertion accepted anything over 170. | Consume only the remaining pounce time on its final update. Twelve rate/charge combinations now land on the indicated point. A global fixed-timestep conversion would affect every actor and collision and is unnecessary for this defect. |
| Controller settings | At two pads, each set of 60 input frames fetched and parsed the same settings 120 times. Hoisting the read out of the pad loop would still fetch 60 times. | Use the settings already held by the mounted panel and refresh when another window changes storage. The Electron run counted zero reads during those 60 frames and confirmed edits from both windows took effect. This is an operation count. Frame-time impact is unmeasured. |

## Choosing the next optimization

The controller fix follows from the lifetime of the data. Sticks move every frame. Preferences change when someone edits them. Testing the two at the same frequency charged every active player for work that usually had nothing to do. A cache is worthwhile here because the writer is known and its invalidation can be tested.

Named-world saves have a different constraint. The authoritative snapshot is followed by five derived files for the world summary, terrain, ecology, settlements and discovered events. A candidate optimization is to coalesce these derived writes when saves arrive close together. First instrument bytes written, queue depth, save completion latency and whether external tools read those files immediately. Preserve the authoritative checkpoint and specify what readers should observe after a crash. Moving saves onto an arbitrary timer would hide latency while changing the durability promise.

## Verification notes

- The muted Electron lobby entry verifier passed 35 checks with distinct saved explorers, simulated Xbox/Switch joins and four window sizes.
- The controller verifier passed 79 checks in muted Electron with zero renderer errors. It confirmed the new settings behavior in real input polling. Its former assertion that Settings must be closed during Pause contradicted the shipped unified Camp menu. Inspecting the actual menu avoided an unnecessary gameplay change. The 30 follower checks and three settings unit checks also passed.
- The three-player Floo capture initially suggested the creature counter covered the minimap. Its verifier had skipped the production renderer-to-HUD synchronization step. After correcting the harness, the measured gap was 8 CSS pixels at 1282×818, 642×482 and 1282×827. The screenshot also revealed a separate obscured host instruction. Compact invitations now reserve space beside them, and the status text checks the visible cards and minimap before drawing. The full instruction stays legible with both replies outstanding and after one guest declines. The verifier passed 125 checks, including dialogue ink, and reported zero renderer errors. Fourteen related unit checks passed.
- The broad Node sweep exposed a storage-popup fixture that failed before opening a chest. Placement of a summoned portal can legitimately fail in tight terrain. A seeded test now checks that precondition explicitly. All seven transfer checks passed. On seed 500000, moving 80 units allowed a previously refused summon. All 96 sampled starting positions permitted a summon. The original random failure did not log a seed.
- The persistence checks exercised failed backup rotation, retry, missing primary, damaged backup, malformed named-world input, valid backup recovery, and legacy/inventory behavior. No player data was used.

## How to review our own work

1. Write down the promise the player can observe before reading the implementation. For the picker, pressing left then right should return to the same explorer. For a save, a reported success should leave the previous valid checkpoint recoverable.
2. Vary the condition that could falsify that promise. Use three distinguishable heroes, render pale and dark themes with production CSS order, block the backup write, and play the same movement with unequal frame durations. Verify the offending case on the old behavior when feasible.
3. Inspect the busiest composition. A co-op invitation can pass every interaction assertion while text elsewhere in the same frame overlaps. Capture the whole window and follow the moving player through the shot.
4. Count the operation before timing it. A smaller number of storage reads or parses is a defensible improvement by itself. To claim smoother play, compare frame-time distributions during the same route, with the same party, build mode and machine.
5. Record the smallest local repair, one systemic alternative, and what evidence would justify paying for the larger change. Review nearby implementations for the same failure. Finding the identical backup mistake in a second save store justified extending the fix.

## Reproducing the evidence

| Change | Production entry points | Source-controlled checks |
| --- | --- | --- |
| Explorer chooser | `src/playable-lobby.mjs`, `src/playable-lobby.css` | `scripts/verify-lobby-entry.cjs` |
| Dialogue contrast, invitations and status text | `src/dialogue-polish.css`, `src/hero-ui.mjs`, `src/player-panel-layout.mjs`, `src/train-toast.mjs`, `src/wild-castle-scene.mjs` | `scripts/verify-floo-invitations.cjs` |
| Preference polling and cross-window updates | `app.mjs`, `src/settings-camp.mjs` | `scripts/verify-lobby-settings-controller.cjs` |
| Pounce endpoint | `src/follower-attacks.mjs` | `tests/follower-control.test.mjs` |
| Backup rotation, recovery and validation | `save-store.cjs`, `world-store.cjs` | `tests/save-store.test.mjs`, `tests/qa-persistence.test.mjs` |
| Reproducible storage-popup fixture | Existing placement and storage behavior | `tests/chest-transfer.test.mjs` |

From the checkout with the existing Node and Electron dependencies, run the following focused checks. The Electron verifiers use their own profiles and mute audio.

```powershell
node --test tests/chest-transfer.test.mjs tests/follower-control.test.mjs tests/settings-camp.test.mjs tests/save-store.test.mjs tests/qa-persistence.test.mjs tests/local-world.test.mjs
.\node_modules\electron\dist\electron.exe scripts/verify-lobby-entry.cjs --mute-audio
.\node_modules\electron\dist\electron.exe scripts/verify-lobby-settings-controller.cjs --mute-audio
.\node_modules\electron\dist\electron.exe scripts/verify-floo-invitations.cjs --mute-audio
```

The broad source sweep used `node --test --test-reporter=tap tests/*.test.mjs`. It began before the repairs were complete and finished with 2,936 passes out of 2,937. Its sole failure was the storage-popup fixture described above. The corrected test passed in the focused rerun. The raw TAP output is in `test-output/three-critic-review/full-suite.tap` and the focused result in `test-output/three-critic-review/focused-node.txt`. Physical controller feel, human first-session recall, frame-time percentiles, and crash durability under sudden power loss require separate evidence.

The six-file focused command above passed 69 checks. The three muted source Electron runs passed 239 checks (35 entry, 79 settings/controller, 125 Floo) with zero recorded renderer errors. The working build was exercised from source. No desktop package, commit or push was produced in this review.
