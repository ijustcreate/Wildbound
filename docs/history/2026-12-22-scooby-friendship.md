# Scooby friendship and Shaggy reunion - December 22
BUG-01096 and BUG-01097. Existing orphaned whistle save migration remains
intact, but no longer offers a special lost-whistle dialogue or free token.
A new or returning explorer spends one Scooby Snack with Scooby, sees an
affectionate response, then talks to Shaggy, who notices the friendship and
offers the whistle. A full pack preserves the friendship; save and train
preview handoff preserve the snack payment and never duplicate the whistle.
Previous health and snack buffs survive genuine recovery. Owned summoned
Scooby approaches Shaggy at the cave or authored case NPC, detours around
the owner, wags with a heart, then resumes following. Once per nearby visit;
leaving the area resets the greeting. Combat, explicit orders, swimming
and vehicle boarding retain priority.

Source: src/scooby-pet.mjs, src/mystery-inc.mjs, src/hunter-pets.mjs;
tests/scooby-pet.test.mjs and scripts/verify-scooby-friendship.cjs.
23/23 integrated Scooby tests plus one extra preview-friendship test passed.
11 isolated native portrait-size dialogue/heart checks passed with zero
console errors, including recovered pet health after Shaggy's offer.
No live save modification, release or push.
