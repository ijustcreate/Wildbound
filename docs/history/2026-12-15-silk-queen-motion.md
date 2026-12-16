# Silk Queen movement

BUG-00066. The queen used small-spider stride timing, snapped to new directions and stayed idle through the bite warning. The climb and fall moved her at constant speed and the landing played a bite.

The boss now turns progressively, accelerates, and drives alternating groups of four feet from measured travel. Native joints and queen paint are reused. The bite holds its marked target, raises the front legs and pushes the jaws forward. Both retreats turn toward the ledge. The climb accelerates and the drop opens the legs into a short compression and rebound. The 1.8 second drop warning, damage, wave thresholds and brood counts are unchanged. Pursuit pauses during bite recovery and for 0.42 seconds after landing.

Checked 40 rendered samples and gameplay frames in isolated muted Electron. Scripted damage triggered both retreats, brood waves, drops, recovery, victory and return. The movement tests cover turn rate, stopped travel, foot support, cycle wrap, attack and landing continuity and drop acceleration. The first stance test assumed the opposite lead foot. It now checks both supporting groups over the full cycle.

Source on modified e8e9ed35. No desktop package, shortcut, hardware playtest or performance measurement.

## Wall grips, silk drop and rockfall

BUG-00066, BUG-00221 and BUG-00249. The old one-second lift outpaced the foot animation. A 2.5-second climb now projects the native rig onto a tall north rock face. Alternating grips are tied to the same distance as the body. Added armour connections, a braided silk line that retracts at contact, and a brief check before the plunge. The queen compresses and braces for 0.68 seconds. The camera jolts briefly as dust spreads and falling slate breaks into bouncing fragments. Rockfall is visual only. The marked hit radius and 1.8-second warning remain unchanged.

26 movement, den and spider tests passed. The encounter test now waits for all spider arrivals within a bounded interval after the longer climb. Reviewed the climb, line and impacts at gameplay resolution in muted source Electron with a recording camera and scripted damage. Modified e8e9ed35. No package, profile change, hardware playtest or performance measurement.

## Damaging rockfall and overhead lighting

BUG-00249, BUG-00256 and BUG-00221. Rocks now have a fixed landing point chosen when the queen lands. A darkening shadow marks the damage radius for 0.8 to 1 second, with amber tips for the last quarter second. Each rock deals 12 base damage once at contact through normal player damage handling. Fragments remain cosmetic. The ceiling light is centered above the queen chamber. The dynamic shadow setting uses current character poses for short overhead shadows.

28 tests passed, including warning coverage, staggered impacts, dodging, simultaneous targets and long frames. Muted Electron with dynamic shadows and scripted movement and combat showed a dodge followed by a direct hit worth 7.8 HP after mitigation. The recording uses a follow camera. Source on modified e8e9ed35. No desktop package or save change.

## BUG-00267 — Frozen retreat and wall climb

On alphav0.48 a forced stagger held one sprite through both escapes. After leaving the enemy list the combat frame stopped advancing and could override the queen gait. The exact player trigger is unknown. Cache and rig now prioritize escape motion. Retreat uses a longer stride at 210 units per second, with larger alternating knee arcs and a gradual wall transition. Hide the boss bar only while crossing it during retreat and climb.

29 focused tests passed. Muted isolated Electron, scripted combat and normal camera showed 31 distinct retreat and 28 climb sprites per wave with or without forced stagger, plus two drops and victory. Rechecked the first escape with packaged modules. No manual controller test or full suite. Packaged alphav0.49 from modified e8e9ed35fad7 including other local changes. Checked 1766 runtime files, six module hashes, launcher identity and desktop shortcut Wildbound (alphav0.49) targeting Play Wildbound.cmd -BuildDirectory "dist\alphav0.49\Wildbound-win32-x64" with normal profile. No player saves changed.
