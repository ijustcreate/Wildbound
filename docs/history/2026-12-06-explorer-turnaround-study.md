# Explorer turnaround study

The six-view December 6 paint-over is the reference for the separate **Explorer / turnaround study** in Rig Studio. The front view gives the shoulder, elbow, wrist, hip, knee, and ankle locations at roughly 8.6 image pixels per rig unit. The cloth wraps inward from wider hip sockets to closer knees. Narrow sleeves, rounded calf contours, flat soles, a short neck, and a swept chestnut fringe define the silhouette. The reference's shallower viewing angle is used for the study. East and southeast complete the turn.

The model has editable rest joints and standard action keys. Its new artwork uses Wildbound's existing half-pixel grid and the usual layer anchors. Studio can edit and export the study separately. The stock explorer and shared rig file continue to use the current live design while the study is in review.

The comparison is `test-output/explorer-turnaround-review.png`. All eight views and action samples are in `test-output/explorer-turnaround-all.png` and `test-output/explorer-turnaround-motion.png`. The study uses source based on `bbfb9f78` with local changes and a temporary Electron profile.

Forty-six focused tests passed. Muted Electron drew 1,608 pose samples, captured 40 editable layers across the eight views, and opened the study and its run clip in Rig Studio with zero renderer errors. The stock rig hash stayed unchanged. The study awaits visual approval.

## Clothing joins and cleaner pixel shapes

The next paint-over marked the shoulder joins and the front of the trousers. The sleeve fill now overlaps the chest at the shoulder, and the hip section uses the same cloth color as the thighs. Broader shade clusters carry through the elbows and knees. The cropped hair, eye clusters, smile, and rear diagonal ear placement follow the new reference.

The comparison sheet now shows the new style reference, revised explorer and previous study. The earlier marked turnaround comparison is archived at `test-output/explorer-cloth-before.png`.

## Compact proportions and appearance options

The front view in the clean six-view reference sets the new proportions. The larger head takes up about a third of the silhouette. The legs are shorter, the boots sit higher on the ankle, and the arms sit closer to the torso. Each of the 50 player clips has keys retargeted to those segment lengths. Walk and run scale their stance paths and distance-per-cycle together. Foot angles account for the new shin and view angles. The live explorer uses the compact model in the creator, on the field, and in portraits. Separate NPC rigs, custom player rest geometry and painted player overrides keep their existing rendering.

Hair caps and tails use the new head's anchor and individual style fits. The twelve face details and seven facial-hair options use the updated cheek, brow, jaw or eye locations. The new skull and short crop rasterize as complete layers before rotation and scaling to keep the pixel clusters solid.

All 54 focused tests passed. Muted Electron rendered 5,448 samples across all 50 clips and eight views, checked held-item wrist anchors, and found distinct results for all 25 hair, 12 face and 7 facial-hair options. It exercised the rotation and hair/face controls in New Explorer and opened the new run clip in Rig Studio. The idle, walk and run preview is `test-output/explorer-turnaround-loops.gif`. No numbered build or deployment was made.

## Pixel-art finish

The latest request targets the rendering quality of the six-view reference. The short crop now uses a half-pixel silhouette mask with direction-specific warm crown and nape clusters. Larger jacket and trouser shade planes replace the diagonal streaks, with a separate rear yoke, a small knee fold, and broad boot toes over dark soles. The eyes have solid dark blocks with a single light pixel, and the smile and cheeks use larger readable shapes. Sleeve and pelvis joins still share material colors. This pass edits the artwork on the existing compact rig.

## Indexed contours and side profiles

The next revision replaces the procedural garment outlines with hand-drawn indexed rows for the jacket, sleeves, trousers, hands and boots. Each part follows its established joint anchors. Shallow bends keep their screen-aligned pixel rows and ease into rotation as the bend grows. The short crop now uses indexed rows in five drawn silhouettes with reflected eastward views. The west and east profiles have dedicated skull and ear artwork, including one nose step, a continuous jaw and a rounded inner ear.

The head art is 90% of the previous fit. The body uses 115% of the previous horizontal rest dimensions and part widths. Motion is retargeted from the source clips so the new width carries through the shoulder, hip and limb chains.

## Lower arm swing and connected silhouettes

The stock walk and run keys keep the shoulder close to the collar and the forearm below the elbow. Both arms still swing forward and back. In the sampled source rig, the highest wrist moved from 3.04 to 0.19 rig units above the pelvis in walk, and from 7.60 to 1.46 in run. The revision checks the source clips before applying the lower swing, so the arm pass does not replace custom gait keys. The gait lengths, cadence, ankle contacts and held-item anchors remain on the same rig.

The jacket now carries its width through the waist, shares the sleeve's base color at the shoulder and uses larger chest and back shade blocks. The same indexed crown and chin rows continue across the head views. In profile, the ear opens into the cheek color and one inner shadow defines its shape. The trouser and boot tiles use longer rows and fewer shade breaks.

The nape has a broader, rounded lower edge in the back, rear diagonals and profiles. The lowest rows span the base of the head instead of converging into a point at the collar. The six-view concept is the comparison reference for the haircut and its neck clearance.

The chest has a darker outer contour and a short shoulder fold. The shoulder cap steps down from the collar into the sleeves in the front, side and rear views. The dark shoulder fold stops above the swinging forearm, and the sleeve and chest retain their shared teal base color at the join.

## Face and hands

The front and front-diagonal smile follows the concept's dark, straight center and raised end pixels. The two profiles use the smaller side mark. The default warm skin follows the concept palette, and the eyes use dark pixel clusters with a single square glint. Rosy cheeks is selectable under Face details independently of Freckles.

The bare hand artwork extends below the cuff with a wider palm, a small thumb step and a light skin plane. It uses the existing cuff and wrist anchors so held items keep their original attachment.

All 34 focused tests passed. Muted Electron rendered 5,448 pose samples across 50 clips and eight facings, checked 40 editable layers, and selected Rosy cheeks in New Explorer. It found 25 distinct hair styles, 13 face details and 7 facial-hair options. The smile and walk/run comparisons are in `test-output/explorer-smile-comparison.png` and `test-output/explorer-gait-comparison.gif`. Verification used the modified `bbfb9f78` checkout with an isolated Electron profile.

## Flat face palette and short crop redraw

The eyes are narrower across all visible facings. The smile uses one slightly darker shade mixed from the selected skin tone. The classic face uses a flat fill through the cheeks, nose and jaw. The short crop uses the supplied six-view concept for the raised crown lock, swept fringe and rounded nape.

The front face has a broader lower cheek and chin. The profile has a shorter jaw behind the ear and one nose step in the outer contour. The near ear now shows in both sets of diagonal views. The back ears sit lower and closer to the hairline. The reference and the two rendered versions are compared in `test-output/explorer-head-comparison.png`.

## Registered reference overlay

The short crop and its exposed face, ear, and jaw contour are traced in `src/explorer-crop-trace.mjs` from the six supplied views of Photo 2. East and southeast reflect the corresponding west views. The trace keeps the game’s skin and hair color inputs and the selected expression. Elf ears, Brinebell face shapes, covered hairstyles, and authored head parts use their applicable art paths.

The before and after renders were registered to the same head pivot and uniform scale. Mean silhouette intersection over union rose from 91.3% to 94.6% across the supplied views. The west profile rose from 87.5% to 94.5%. The color overlays show the subsequent eye and smile alignment changes. The original JPEG and the game’s native pixel grid retain small contour differences. The registered image, metrics, and input transforms are stored in `test-output/explorer-registered-overlay.png`, `test-output/explorer-registered-overlay.json`, and `test-output/explorer-overlay-registration.json`.

The installed `wildbound-reference-overlay` skill generated the final montage and scores. All 34 focused tests passed. Muted Electron rendered 5,448 poses across 50 clips and eight facings. It exercised the 25 hair styles, 13 face options, and 7 facial-hair options without renderer errors. Verification ran from the modified source checkout with an isolated profile.

The eight-facing montage in `test-output/explorer-eight-facing-overlay.png` adds actual east and southeast renders. It labels their reflected west and southwest guides. These two rows are excluded from the six-view overlap figures because the concept does not supply those angles.

## Additional explorer looks

Sunward, River, and Flint are appearance presets on the same compact player rig. Sunward uses the tall fit, ink curls, and freckles. River uses the slightly short fit, an auburn ponytail, and Rosy cheeks. Flint uses the standard fit, a silver mohawk and goatee, and a plum jacket. The same preset data serves both existing appearance editors. The compact editor refreshes the option labels after applying a look. The rig's ponytail cap covers the temples more fully. Sunward's curls use separate light clusters across the crown.

The final render compares each preset with the original Explorer. See `test-output/explorer-cast-lineup.png`, `test-output/explorer-cast-turns.png`, and `test-output/explorer-cast-motion.gif`. The review uses the stock player rendering path and a muted, isolated Electron profile.

## World humanoid rollout

The compact rig now resolves for all characters using the stock player model, including world residents and story characters. Brinebell applies the fit before adding its trade and boat actions. The related character renderers share indexed clothing, faces, or limbs where their anatomy supports those parts. Signature equipment, monster anatomy, hand-authored layers, and bespoke attack poses continue to use their own definitions. Native equipped clothing projects against the same pose as the compact wrist and body anchors.

The stock walk holds the pelvis closer to idle height, relaxes the hip compression, and takes a slightly shorter step. The stance path and distance per cycle scale together. In the sampled source rig, minimum walk pelvis height rose from 13.34 to 14.22 units against a 14.58-unit idle pelvis. The lower shoulder and forearm swing remains in place.

The final releases were built from clean local revision `dce73e2b5c69b1291b5001e23ed36b9a647373db`, with the same Git tree published as `56ef8c0e8af7702d3187d77b2c8ac9f3da072c59` on `Wildbound_worlds`. The Windows release is `alphav0.4`, and its normal-profile shortcut targets `dist/alpha-publishing-source/Play Wildbound.cmd` with `-BuildDirectory "dist\alphav0.4\Wildbound-win32-x64"`. The web release is `alphav0.3` at Pages commit `b8f2316fcd181d763d3cc6394312ccd77cfeaf18`. An iPhone-sized WebKit session booted both routes from the locally assembled release. The final focused suite passed 96 checks. The muted Electron review rendered 592 poses across 22 example characters.

GitHub Pages run `47735425630` built the site but failed on deployment. The deploy logs reported an 8,768,388,251-byte compressed artifact and a site content limit. The Pages tree with the new release contains approximately 10.99 GB of file content. The previous Pages deployment succeeded with a smaller artifact. All historical releases remain in Git, the stable public site was not verified on the new build, and the new numbered release is available in the Pages branch and the local build directory.
