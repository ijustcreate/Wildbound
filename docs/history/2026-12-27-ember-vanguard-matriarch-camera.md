# Ember Vanguard — Silkfall Matriarch camera

## Symptom and root cause
The third stage, Silkfall Ascent, scrolls upward toward the Matriarch at world y=132. Its original minimum camera y=116 left only 16 native pixels below the viewport top, hiding the hero and boss beneath the fixed HUD even as the player successfully reached the platform.

## Correction
Use the actual world ceiling, y=0, in the existing ascending camera ratchet. Apply the same bounded rule to opening spawn, checkpoint respawn, and existing stage-three saves (including those already paused on the Matriarch platform). Horizontal, corridor and other stage camera rules remain unchanged, as do platform physics, enemy AI, boss triggers and attacks.

## Verification
- Two camera regression checks fail on pristine Alpha 287; all three pass after the fix.
- 10/10 focused Node checks pass, including normal platform input, Matriarch encounter, boss-stage jumping, legacy save recovery, respawn, and complete eight-stage observation pilot victory (38,850 points, 75 kills, all five weapons).
- A dedicated muted Electron native cabinet test and browser scenario cover actual Continue, input, viewport fitting and the final camera. Windows execution is left to release integration.
