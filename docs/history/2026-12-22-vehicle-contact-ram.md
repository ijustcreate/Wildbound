# 2026-12-22 - Vehicle contact pressure

## Cause

Classic vehicle movement already supplied elapsed time and intended travel to
its push logic. Wild Lands / Maple Court and summoned Mystery Machine / hover
car driver ticks omitted both. The Maple path also reset speed on every
rejected movement step, leaving slow vehicles unable to deliver a kinetic hit
once they made contact.

## Fix

The shared movement collider records only its actual rejected contact circles,
at most one per axle per movement frame. Sustained accelerator input delivers
a time-scaled pressure pulse (every 0.12 seconds) to intersected structural
cells, using the same collision radius as the obstacle. Pressure uses existing
wall health, cracks, debris, damage persistence, hedge cells, and the actual
tree/rock harvest gauges. Each local cell is damaged once per pulse. The car
continues at creeping speed until the adjacent sections break. Normal movement
collision remains authoritative; no teleport or collision bypass. Protected
structures, cliff rock, other cars and protected scenery remain solid. Idle
vehicles and vehicles moving in clear space do not perform ram queries. High
speed collisions still use speed-scaled damage; backward acceleration is
supported after normal braking.

Both driver paths now pass elapsed time and requested displacement. The
existing developer damage toggle can show the actual rejected structural
contact probes, damaged cells and scenery contact marks. There is no new
rendering work with diagnostics off, no frame-loop scan of every building,
and hit work is bounded to local contacts and the existing spatial index.

## Verification

- 69/69 focused and adjacent vehicle, home, Maple, maze and water tests passed.
- After final harvest visual and precise-court-radius polish, 15/15 vehicle
  and roof tests passed.
- Muted real Electron gameplay audit: actual Maple cottage wall cracked and
  broke in 3 local wall sections, sedan entered the house with adjacent wall
  sections still intact; Mystery Machine and hover car passed their local
  fence gaps; the RV stopped at an indestructible wall and reversed away.
  The reported exact debug hit selected a damaged cell. Zero renderer errors.
- Unit input regression also covers Classic sedan, RV, pickup, 30/60/120 Hz,
  tree and distant unaffected tree.
- Native physical controller/user-save playtest and real-world FPS remain
  unverified. No live profile was used or edited.

