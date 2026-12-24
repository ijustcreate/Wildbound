# Character-owned Greyhaven stable unlock

The yard previously stored the physical gate only in a transient WeakMap and gated free riding behind Kay's race win, despite Ector granting a key. Characters who had already completed the chores could not directly mount a horse. The key now controls the actual gate, direct mount and optional riding conversation. The normal horse may leave the race course on open outdoor terrain, park and remount; ordinary water/building and collision restrictions remain. Kay’s race is still optional and keeps its first-win prize. Astral bridle and existing mount controls are unchanged.

The key is derived from the character's saved quest record, including legacy winning records. Profile capture and checkpoint reconciliation merge earned access monotonically for the same profile; no other character is granted a key. A shared physical yard opens for the party with an unlocked character, but checkout remains personal. Parked mounts remain independent expedition entities identified by owner, and the other character cannot borrow them.

Source results: 10 focused Node tests and 41 muted Electron tests, including actual interact and movement past the old race boundary, legacy access, two character selections, capture and restore. Physical controller and all-world route traversal not individually tested.
