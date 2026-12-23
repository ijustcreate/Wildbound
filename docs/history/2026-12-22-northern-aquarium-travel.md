# Northern railway tunnel — Alpha193

The older implementation flagged every swimmer inside the northern aquarium
rectangle as underwater, used a 71px character instead of the game's normal
43px rig size, and had no walking entry to the enclosed glass railway.

- Both entrances now follow the shared rail anchor and track heading. The
  surface portal and underwater tube are sampled on the same path.
- Enter with Interact (or walk toward the threshold) on land. The player walks
  dry within the physical tube and behind its glass; exit through either mouth.
- Surface swimmers no longer switch scenes automatically. A held dive spends
  one quarter of the same 20-second air supply, then maps to the identical
  x/y underwater reef coordinates (nearest clear water only if obstructed).
- Remaining air depletes even when the dive button is released. Jump returns
  to the matching surface coordinates and retains remaining breath; the
  existing surface breathing logic refills it. Exhausting breath washes the
  player safely ashore through the existing whale shore validator, with its own
  aquarium washout record.
- Per-player state and camera separation prevent a diver from moving the
  rest of the party into the underwater view. Ordinary surface swimmers do
  not render in the reef and vice versa.
- The collision path uses the same cached glass tube as rendering and local
  reef obstruction tests; no extra whole-world per-frame scan. Existing
  squid train hatch/rescue and rail service remain intact.

The isolated regression and native Electron checks use only disposable
profiles; no player saves were read or modified. Physical playtest pending.
