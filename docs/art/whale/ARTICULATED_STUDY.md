# Whale multidirectional remake — pending user acceptance

User rejected the entire alphav0.153 visual treatment and explicitly requested the multidirectional pixel art skill. Follow Wildbound Pixel Assets, especially the art-direction acceptance gate; do not label this study approved or substitute a technical check for visual approval.

Contract: native code parts, 320x320 transparent intermediate at one logical pixel per drawn pixel, 1x gameplay review and 2x nearest-neighbor inspection. Same camera projection and 48px player as Wildbound. Native body and attached jaw/flippers/tail, not independent whole-creature breach and swim pictures. Eleven editable joints; four clips (idle/swim/breach/bite). Six visible part IDs where facing permits: Tail, Body, Flipper L/R, Jaw, Eyes. Head and mouth hidden behind the body in rear views. Native paintLayers provides per-view capture, bone-relative indexed sprites, authored visibility/order/paint overrides. Register the subject only in isolated review sessions until approved; shared authored/rigs.json remains unchanged.

Shape: blunt tall forehead, long taper to fluked tail, paired swept fins, broad lower jaw. Four marine values plus restrained pale underside, dark plum mouth and ivory teeth. Upper-left broad lighting, one outside contour, no polygon-face shading, grain or per-board-like stripes. Scar on left cheek is the sole asymmetric body marker.

References: local library lookup returned no reviews. Study 169 (e0fa91cd219e0628164916698c49cce5.jpg) informs simple connected animal silhouettes and broad material clusters; unrated, not user-approved. Existing elephant/herd native painter informs whole-part outlines and shared paintLayers integration. Existing eight-direction rig/editor contract defines angles, pivots and capture. Earlier generated whale and previous native whale are rejected comparisons, never style approval.

Correction pass: removed the disconnected closed jaw; connected underside to the mouth rim; corrected the review harness's direction vector unpacking. Second refinement: render native parts at identity scale into a bounded 320px surface before nearest-neighbor presentation, eliminating fractional-scale scanline seams; separate study labels from the extended tail. Inspect four full clips and eight headings, native and enlarged, in isolated muted Electron. Actual Rig Studio selects the study; per-view native parts are captured for editing. No fabricated atlas manifest is required for native-code parts.

Source: src/whale-study-rig.mjs. Review: scripts/review-whale-study.cjs. QA: test-output/whale-study, including indexed editable-parts.json and study-rig.json, native views, game context, Studio and loop frames. Full boat/belly remake remains pending user acceptance of this representative format, as required by the named skill.


## Thirteen-point correction, 2026-12-21

- Silhouette/anatomy: heavier blunt forehead, continuous cheek/belly volume, tapered rear body.
- Lighting/palette: four flat skin values resolved on the native pixel grid, cool navy underside and restrained warmer highlights; no visible mesh-face seams.
- Eyes: brow, eye opening, pupil and tiny glint with side-aware visibility.
- Closed mouth: continuous seam and attached underside, no floating chin plate.
- Open mouth: curved aperture, side walls, dark throat and raised tongue; near/far cheek occlusion corrected.
- Jaw: physical hinge rotation carries the entire lower jaw, teeth and underside together.
- Teeth: small uneven groups following upper/lower curves, with profile exclusions.
- Flippers: fuller shoulders, rounded paddles and readable underside planes.
- Tail: thicker stock, curved flukes and an extra mid-tail joint for delayed motion.
- Eight views: reviewed front, both diagonals/profiles/rear diagonals and back. Left cheek scar remains anatomically sided.
- Motion: anticipation dip, rising body, held mouth and quick closing bite. Tail stroke travels rearward; jaw, flipper and tail link lengths verified at every keyed frame.
- Effects: dark depth-blurred underwater silhouette, bubbles beside the body, broken spray and foam tied to the breach. Waterline submerges the lower tail.
- Editor/integration: optional subject preview bounds fix Rig Studio's 96px clipping for this large creature. Legacy subject bounds remain unchanged; native part captures and painted overrides verified.

Validation: muted isolated Electron review passes all eight facings, four clips, per-part capture and a painted Body override. Two motion-invariant tests and eleven Studio/native-art tests pass. Runtime syntax/import audit passes. Reviewed decoded animation frames for swim, rise, hold, close, idle and bite. Shared authored/rigs.json SHA-256 remains A8820804EC503A2AD7C4111FF7BBF04403C3800AE098CE516F7C222BDBDECADC. Source helpers: whale-study-rig.mjs, whale-study-body.mjs, whale-study-water.mjs. Not promoted into the shipping whale renderer: visual acceptance is pending.

Review artifacts: Progress pictures/Wildbound - Revised Whale Turnaround.png; Wildbound - Revised Whale Breach.png; Wildbound - Revised Whale Study.mp4 (116 frames, 12fps, 480x440, silent). The animation is a rig/effects study, not a recording of the full swallow/stomach encounter.
