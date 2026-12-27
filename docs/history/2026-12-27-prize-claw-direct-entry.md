# Prize Claw: direct machine entry (December 27)

The physical Prize Claw is the one cabinet without a separate splash or New Game prompt. Opening it starts its real aiming/tray view immediately, at no cost, even without gold. The same native engine remains in control of the equipment and expedition stock. It still charges exactly one gold only when the player initiates a valid physical drop, never for opening, aiming, pausing, claiming, or leaving. The existing held-controller release gate prevents the interaction that opens the machine from becoming a drop. Existing paid drop, score, checkpoint, reserved prize and restock logic is unchanged.

All other cabinet titles and continuation code flows remain as before. The title/checkpoint/credit fixtures now explicitly recognize Prize Claw's exception, and a dedicated muted Electron fixture exercises the directly entered game. The legacy per-player snapshot remains, but no three-letter continuation slot is introduced for this expedition-owned machine.

Focused engine/credit/initials/title-art checks: 40/40. Actual desktop packaging and Windows Electron rerun are the release coordinator's responsibility.
