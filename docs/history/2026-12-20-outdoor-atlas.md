# Outdoor and classic atlas review, 20 December 2026

Reviewed 23 Wild Lands sites and 13 classic or Maple Court sites on the modified Wildbound_worlds checkout based on f9394947. These checks used source Electron. Build identity and launcher checks belong to the integrated release.

## Findings and changes

- Several roads stopped short or crossed scenery. Adjusted the Zonko approach, campus spur, Garden Villa template, graveyard fork, Maple Court junction, forest decks and swamp boardwalk. Protected authored swamp tiles and limited the link to four additional boards. Personal garden drafts are unchanged.
- Separated signs, lamps and stable props from nearby structures. Traced grass on Maple Court pavement to the Wild Lands riverbank pass and excluded that neighborhood. Improved station roof color, platform sightlines, crossings and bridge edges.
- Reworked repeated straight edges and seams on the mountains, orrery, Skull Rock, spires, lighthouse, desert and island. Added dock details, the Copper Gull wall bench and a boarding plank while the ferry is docked. The existing ferry interaction still handles travel.
- The reported tunnel triangle already had a layered stone silhouette. At the reported Greyhaven noticeboard site the camera shows a stable. Separated the mount and tack there. Confirm that interpretation with the reviewer.

## Review and checks

Compared the native camera and player scale with existing art, using the staggered paving and contact shadows in reference 8921cda4a1a47a2d0c4f819c6e22ca35.jpg. First corrections addressed remaining vegetation bleed, the platform lamp and abrupt stair join. Further review moved the graveyard fork clear of graves, softened the southern mosaic joins and refined the mountain transition.

Captured all 36 sites in isolated muted Electron at native zoom across the initial, correction and refinement passes. These were automated camera checks. No manual traversal, controller or hardware testing was performed.

The broad targeted run passed 103 of 105 tests. It caught a native stock icon issue tracked separately and the obsolete nine-plank limit. The focused rerun passed 30 of 30 including native art, swamp, mountain and five new route and geometry checks. The final graveyard world and art run passed 17 of 17. These runs overlap. Reviewed the art resolution audit. No generated captures or local catalogue data are part of the source changes.
