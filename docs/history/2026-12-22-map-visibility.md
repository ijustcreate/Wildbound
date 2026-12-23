# Map visibility and selected inventory bait (Alpha196)

The play HUD has one map per shared area, visible initially. D-pad Down toggles it on
a press edge, not a hold; the mouse/touch corner button can reveal or hide it,
and keyboard M also toggles. Inventory and context-specific cab/flight controls
retain their navigation/throttle behavior. D-pad Down is reserved in settings.
The old portrait-only map dialog is replaced by the same compact, visible map.

For players in separate scenes the renderer starts each pane minimized. Each
scope owns independent map visibility, resets on area change and reverts to the
shared HUD on reunion. A private open map is centered and constrained inside its
pane and uses that area's existing map renderer and players. No map drawing,
worker/terrain sampling or dev map travel targets are created while hidden.
The real DOM toggle remains reachable. State is local UI only; no save changes.

Raw meat and sweet fruit, the existing bait types, now expose Toss as bait in
the inventory Use slot. Exactly one selected item is tossed 90 world units
along the player's facing direction with the existing 8-second lifetime.
Unavailable locations do not consume stock; keyboard T still works.

Unit checks cover default state, no hidden paint, scope lifecycle, legacy
mapping migration, and selected-stack bait. Native test uses muted Electron,
an isolated profile, real Game.update/app inputFrame with synthetic physical
button 13, real map compositor, pointer events and genuine room map state.

## Final package verification

67/67 focused and adjacent regressions passed. Alpha196's 233 changed runtime
hashes match the isolated source. Native exact packaged landscape and portrait
audits each passed 22 checks with zero renderer errors, including real
gamepad input, inventory use, separate terrain/Hogwarts scene maps and actual
topmost pointer target (44px portrait); startup, mouse, touch-event simulation,
and return to one shared map. The reviewed screenshots use a fully loaded
game with uncrossed map/player labels and a compact reveal control clear of
the clock. Actual muted Wildbound.exe boot succeeded in an isolated profile.
Physical controller and physical phone playtest remain pending; no live save
was used.
