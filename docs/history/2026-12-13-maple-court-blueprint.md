# Northwest Maple Court blueprint cottage

BUG-00054 replaces the repeat layout at (68,26) with the supplied one-bedroom plan scaled to the existing lot. The entrance and steps line up at X(65). Native house pieces include new shower, toilet and porch post models. Open doors and rugs follow the other cottages. The new porch-v1 damage keys prevent old damage from breaking unrelated pieces on the rebuilt lot. Other lots retain their keys.

58 Node checks passed across homestead-board, structure-destruction, train-furniture-order, house-vehicles and wild-homestead. Muted isolated node scripts/verify-wilds-board.cjs --final --court passed 99 checks with no renderer errors including bedroom, bathroom and breach traversal. Reviewed court-blueprint.png and court-neighbor.png in test-output/final-expedition/source. No full suite, hardware or package check.

Modified Wildbound_worlds source at 2d01cb2e. npm start runs normal-profile source Electron. Play Wildbound.cmd and packaged game unchanged.
