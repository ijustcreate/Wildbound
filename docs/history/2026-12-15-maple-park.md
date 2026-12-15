# Maple Court park and detours

BUG-00121 through BUG-00123. Modified Wildbound_worlds source on 2d01cb2e. Run npm start for normal-profile Electron. No package or shortcut changes.

The previous clock interpolation put residents through parked cars. Outdoor travel now advances against trainWorldBlocked, searches locally on obstruction and checks strides against changes. A blocked gate waits and retries. The detour search is capped at 300 world pixels of grid travel and 420 nodes. Fresh loads and large time skips resume at the scheduled location. Residents do not physically block one another.

The Vale family shares the same seat registry as players. The nearby bench uses native garden art and train_sit. Children use the existing moving swing and shadow poses, timed separately. The reference library had no matching seating motion. Reviewed court-family-49.png, court-family-52.png and the overview in test-output/final-expedition/source.

83 targeted Node tests passed, including car detours, sealed gate recovery, player occupancy, poses, changing speakers and return home. 137 muted isolated source Electron checks passed with no renderer errors. No hardware or packaged run.
