# Scooby whistle recovery - December 22
BUG-01093. Source change only; existing player saves, desktop builds, web Alpha,
and GitHub are untouched.

Deleting a bound Scooby whistle returns Scooby to Mystery Inc. rather than
leaving an unreachable companion bond or a duplicate ground whistle. On the
next normal game update, existing saves with an orphaned bond recover
automatically. Talking to Scooby offers a replacement without another snack.
Existing companion health and buffs are preserved. Inventory, bags, personal
and shared storage, recovery overflow, delivery queue, Gringotts, and
temporarily swapped backpacks are checked before declaring the whistle lost.
Other players' bonds are unchanged; practice simulations do not mutate the
real profile.

Changed src/scooby-pet.mjs, src/mystery-inc.mjs, src/adventure.mjs and
tests/scooby-pet.test.mjs. All 14 Scooby tests passed, including actual
inventory deletion, serializing/restoring a simulated orphaned profile,
normal game update, train interaction at the gang, replacement without a
second snack, repeat-reward prevention, and eight storage cases.
Physical play and the actual Ember save remain untested.
