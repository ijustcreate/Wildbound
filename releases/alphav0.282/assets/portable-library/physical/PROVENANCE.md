# Physical book materials and code

Six exact original material sprites copied from Felix’s local Pixel Book app; SHA-256:

inside-board-v3.png — 496508c20c6baa4755c3bbcc0a871489297d6c316f12a1e372ef0bbf766caedb
open-spine-v3.png — bfeb4e85c03bb3d4efc13359a3ad521ace9541e1fb1128c999d9e7cf81c42f6d
page-stack-v2.png — 0703d7c97f222ee42c53bb1fc81ed6e03ccba4761c4afca025e5b363d2c46bf9
page-c-v2.png — 8f3df0a076b6300a5ced9bbe9fea0d729478d752ec94820aa61c6bf1d68e5ee6
outside-board-v3.png — 138ad457e5884e320a63054a5cd3cb2a40cf69c6721fd7864fbb84f237a1ffa7
closed-spine-v3.png — 6ef8fcbd405c80f2d918f1a538a32031ff334ea7b6570d3dc24390683fa82003

The already imported page-a-v2.png and page-b-v2.png are reused. Geometry extracted from the local Pixel Book script.js (SHA-256 f92918e99429ca3ff10344fa97076430c1b4f83671f3d2886c55bd1205911994), including resting/turnChain/project/cover/mesh/stacks/closedBookLayers, shadows, pointer inverse and manual curl. Canvas/WebGL paper surface is the existing Wildbound journal-paper.mjs, previously adapted from Pixel Book page-surface.js. Read-only type layout and UI adapted for per-book bundled editions. No private shelf, editor, audio, fonts, remote fetches, or save data copied.

## Binding revision (December 24, 2026)
The original open-spine sprite remains intact as the material donor. The physical Wildbound reader now assembles a continuous leather joint from the exact adjacent board seam and original quilt material, with a shallow flex and a small woven endband that follows the sewn page block. The oversized hollow oval at the foot and rim overpaint across leaves were removed. Spine width and stack depth are restrained for thick editions; the edge texture retains its source pixels with a quieter parchment palette. Mesh subdivisions include the exact board joints so the same connected contour is used at rest and while turning. This is a renderer-only revision; the page content, pagination, saved position, bookmark, and source materials are unchanged.
