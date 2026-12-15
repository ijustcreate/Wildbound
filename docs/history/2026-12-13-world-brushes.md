# Wild Lands world brushes

Wildbound_worlds at 2d01cb2e with local changes. Atlas is a static capture and Live Edit previously limited ground changes to dry textures. Edit Wildbound World.cmd starts the local Electron source with the normal profile. No package or desktop shortcut was replaced.

Enter the local Wild Lands outdoors, click Edit and optionally hold simulation. In Editor view, use Go to with world X,Y or enable Render beyond player view and middle-drag. Scroll to zoom. The expanded camera stays in position when changing tabs. Use Props, Buildings and Trees for supported native objects.

Ground paints 32-unit cells. Use shallow or deep water to cut into land and Shore to raise sand over water. Original ground removes the edit. Collision uses separate 16-unit cells. Red blocks ordinary movement, green overrides ordinary obstacles and Restore removes the override. Some structures, bridges, water, vehicles, special movement rules and the world boundary have separate protections. Neither layer removes scenery. Use Undo or Redo per stroke and Save for local live edits. Atlas exports remain unchanged.

Checked 19 existing live-edit tests and two grid tests. Muted isolated Electron scripts/verify-live-edit.cjs --world-grid passed 20 checks including normal and compact windows, dragging a furnishing, jumping coordinates, changing travel surfaces, collision queries, brush history and fresh reload. Inspected the compact shoreline capture. No full package suite, controller playtest or exhaustive map coverage.
