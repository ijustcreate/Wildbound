# Coupe angles, cab glass and RV ladder

Wildbound_worlds at 42689d83 plus existing uncommitted work. Source-only normal Electron via npm start. No package, launcher changes, commit or profile changes.

BUG-00476 and BUG-00553. The f06487b7 concept and 7b09c7a7 markup showed a high, boxy profile and missing windshield in one side and rear diagonal. The painter chose only one end pane. Both are now depth-tested, with a continuous sky reflection. Lower coupe side projection is shared by the shell, occupants, shadow and local collision transform. Adjusted roof, door, reactor cables and rear louvres. Native review led to increasing rear diagonal glass contrast and matching the two profiles.

BUG-00552. Interact at the rear right ladder to climb and at the roof landing to descend. The middle of the rear still enters the lounge. A timed climb follows local vehicle coordinates and uses alternating hand and foot targets. Roof contact carries players through turns. The rail stops accidental walk-offs. Jump with movement to leave. Initial testing exposed an obscured ladder and a walk off the corner. Turned new parking toward the street, widened and highlighted the rungs, added handrails and a roof shadow. Existing parked poses remain unchanged.

42 focused Node tests passed. 53 muted scripts/verify-maple-fleet.cjs checks passed including six profile pixel checks, climbing both ways, walking, launching, landing, moving roof and lounge regression. See test-output/maple-fleet/source for sheet, occupied, climbing, moving-roof and leap. Scripted co-op, no physical controller test.
