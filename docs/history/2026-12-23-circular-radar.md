# Circular player-relative radar — Desktop Alpha 227
December 23, 2026.

Replaces the hidden full map with a small 112px circular radar. Terrain rotates with character facing, fixed cyan player arrow, rotating north compass. Four live categories: hostile red, non-hostile yellow, NPC green, other players blue. Door and portal icons remain upright; dice shows actual board direction even offscreen. D-pad Down and pointer/touch still toggle the full map; persistent Interface option "Circular radar when map is minimized" disables the radar independently. Same-scene split map scopes retained.

Uses native full-map renderers plus already-streamed Wilds floor tiles for the nearby view. Area caches bounded to four 768px canvases, local detail sampled on timed refresh; no full-map recreation each rendered frame, marker count bounded. Areas without established native overview painter use live geometry/surface fallback. No bulk atlas screenshot regeneration. Source native desktop and 390x720 portrait each passed 33 checks, including color block sampling, direction, board marker, portal, full-map restoration, persistent toggles and split scopes, with zero renderer errors. Eight focused regression checks passed. Warm radar drawing averaged 0.09–0.12 ms across 30 consecutive warmed frames; measured map capture 2.4–2.6 ms in those tests. Not a whole game frame-rate or physical iPhone/controller claim.

No user saves altered. Previous Alpha226 mouse and wardrobe changes retained. No Git push or public web release. Root source receives only scoped radar edits; unrelated discovered-map wording retained.

