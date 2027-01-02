# Forest fox art and motion

Requested reference: Wowhead NPC 36512, display 30301, model 321131. The older Copperfur kit remains a separate subject. Motion-only source provenance is in `motion-provenance.json`; raw models and external animations are not shipped.

## Visual contract

The user's supplied December 21 screenshot rejects the first draft: detached narrow ears, a pale tubular face, a segmented back and stiff legs. The replacement uses connected broad triangular ears, a russet tapered muzzle with cream underneath, a compact smooth torso, dark socks and one continuous cream-tipped brush. Color groups remain broad; no fur speckle or extra decorative outlines. Local reference library image 128 informed distinct rear and side silhouettes; Petopia's `mistfoxskinred.jpg` informed the red coat, pale throat and dark legs.

The 33-joint rig retains source timing and editable facial handles. Native construction uses the explorer's half-pixel grid, retained by the detailed actor render surface. World render size is 32 versus the explorer's 43. The new subject is `forest_fox`, shown as **Forest fox / NPC 36512** in Studio. All 44 source entries are converted; seven are aliases, giving 37 distinct sequences. `attack` and `hurt` are additional gameplay aliases. Looping clips omit the duplicate endpoint.

## Review passes

1. First draft rejected: antenna ears and narrow pale face; flat outlined sections in torso/tail.
2. Correction: root ears into skull, restore russet head and broad body shading.
3. Simplification: continuous brush, reduced facial speckle, weaker internal boundaries.
4. In-context correction: reduce the fox beside the player and rasterize curves on the half-pixel grid.
5. Screenshot-directed refinement: shorten and widen ears, use a tapered muzzle, enlarge the brush and soften torso/face interior edges.

These are developer-reviewed changes, not user visual approval. The progress site carries a revised sample for review. Shared authored rigs and Copperfur custom edits remain untouched.
