# Wildbound pixel art standard

Use the [shields](../shield-review/index.html) and [swords](../sword-review/index.html) as the quality reference for all art, including characters, equipment, creatures, environments, props, effects and interface art.

## Choose a grid for the destination

Start with the actual camera, a nearby player or object and the space the asset occupies. Author the pixels needed for that view. A tiny pickup may use a compact sprite. A building, boss or portrait may need a much larger canvas. Keep pixel density consistent with its surroundings. The current inventory uses 48 × 48 artwork. Give other display sizes their own treatment when detail or readability changes.

Use intentional pixel clusters and crisp edges. Preserve clean transparency. A doubled thumbnail, smoothing filter or noise pass cannot supply missing design detail. Use nearest-neighbor scaling for inspection. Preserve authored originals and custom overrides.

## Review at gameplay scale

- Read the silhouette first. Separate overlapping parts, keep proportions believable and leave breathing room around the subject.
- Show volume through visible planes, a consistent light direction, contact shadows and selective highlights. Distinguish wood, metal, leather, cloth and magic through color and texture. Remove isolated speckles that flicker or muddy the result.
- Carry defining shapes, colors and motifs between views. Simplify deliberately where space is tight. Check front, back, thickness, transitions, grounding, grip and draw order wherever they apply.
- For moving assets, inspect every supported facing and action, including transitions. Check either hand where supported, especially at contact, maximum reach and recovery. Watch for clipping, sliding, disappearing parts and unstable pixel edges.
- Compare old and new in the destination renderer at native size and enlarged. Correct the largest issues, refine again and repeat the checks. Record what was checked and any gaps.

## Track remaining work

Run `node scripts/art-resolution-audit.mjs` and inspect the [art audit](../art-audit/index.html) after asset changes. Update the classifier for new drawing paths. Redraw identifies inventory art enlarged from the legacy grid. Small and Review are inspection queues. Native describes the source resolution only. A visual check determines quality in every category.

Run `node --test tests/native-art.test.mjs`. Remove converted IDs from the legacy list as their native art lands. Keep new work off that list.
