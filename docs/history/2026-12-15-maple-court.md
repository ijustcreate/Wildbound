# Maple Court neighborhood review

BUG-00042 and BUG-00067 through BUG-00079. Modified Wildbound_worlds source based on 2d01cb2e. Run npm start in the repository for normal-profile source Electron. Play Wildbound.cmd and packaged releases are unchanged.

The street overlay hid Wilds scenery but retained movement, collision and waterfall effects. The court now uses its own ground and blockers, keeps the home pool, shares the Wilds meadow, freshwater, bank and bridge painters, and projects scenery through the outdoor shadow mask. Removed rock rings, adjusted routes and parking, separated swing supports and keyed paint to five vehicle IDs.

Cottages use home furniture interactions and local wall damage to drive roof gaps and fragments. The northwest lot uses smaller footprints, a side-facing toilet with timed privacy and flush, and a walk-in shower. Approach the lower west side of the glass, walk inside and use Interact for water. The door slides automatically. Fixture state lasts for the session. Wall damage persists. Existing saved car positions are preserved.

Reviewed the entire court, eight interior plans, sun angles, nine swing samples, parking, creek, crossing and bathroom in test-output/final-expedition/source. Muted isolated node scripts/verify-wilds-board.cjs --final --court passed 122 checks with zero renderer errors. All 63 tests passed across homestead-board, house-vehicles, wild-homestead, structure-destruction, villa-interactions, vehicle-water-entry and vehicle-water-ground, including 415 dry route probes and local impact damage on all lots. The home regression now checks the shared fireplace's initial destroyed flag. No full suite, hardware controller, audio listening or packaged build test.
