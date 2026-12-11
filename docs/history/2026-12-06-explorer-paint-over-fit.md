# Explorer proportions from the creator paint-overs

The December 6 paint-overs mark a fuller head silhouette, a close collar, sleeves that drop to the hips, straighter knees, and rounded low boots. The marked views cover south, southwest, west, northwest, north, and northeast. The east and southeast silhouettes use the same articulated proportions and their existing directional face and hair art.

The stock standing clip now has editable keys for the relaxed arms and nearly straight legs. Spine and ankle pivots, bone lengths, and the saved authored rig are preserved. The locomotion migration recognizes the previous stock idle so edited idle clips keep their keys. The creator uses the standing pose directly. The shared base art stays on its existing half-pixel grid, with unchanged palette options and material shading. The head scales around the lower skull contour, and the revised cuffs, hands and boots stay on their existing joints.

Forty-five focused Node tests passed. Muted Electron cycled all eight creator views in a 392 × 818 viewport and rendered 1,608 pose samples across idle, walk, run, bow draw, slash, pickup, and death with zero renderer errors. The before and after sheets are in `test-output/explorer-fit-before.png` and `test-output/explorer-fit-after.png`. The motion pose sheet is `test-output/explorer-fit-motion.png`. The authored rig SHA-256 remained `7b91723f4e632033f2389d7846588bb54716820d28fea7dac66214acf67fa689`.

This is a source revision on `Wildbound_worlds` at `bbfb9f78`. It used temporary Electron profiles. The visual fit is pending user review. No numbered package or phone deployment was made.
