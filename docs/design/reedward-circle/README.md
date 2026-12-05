# The Nightsisters at Reedwatch

A ruined shrine has surfaced in the bayou near Reedwatch Camp. Green flame burns in its alcoves. A reanimated Night Trooper stands at the floodgate, and the ward stone that can lay a restless spirit to rest is lodged in its broken chest plate. **The Lanterns Went Under** is a short Wilds side quest through one boardwalk loop and a flooded mill.

## Area concept for Enber

![Pixel-art Reedwatch area board showing the camp, swamp boardwalk, flooded mill, shrine, ward lantern and floodgate](reedwatch-area-concept.png)

The route reads from the amber camp at lower left, along the pale boardwalk beside the mill wheel, to the wide stone landing and green-lit shrine at upper right. The ward lantern and floodgate are shown in detail. The raised bridge is drawn in its closed state. Its return landing and walkable collision belong to the layout pass.

## Cast for Enber's review

![All eleven Nightsister-area characters in Wildbound's Brinebell pixel-art style](nightsisters-brinebell-lineup-v3.png)

| Character | At gameplay scale | Role in the area |
| --- | --- | --- |
| **Talia** | Cropped white hair, chalk-white skin, charcoal cheek tattoos, a crimson half-mask, and a crimson tunic with a broad belt. | Starts the quest at Reedwatch Camp and shows you how to relight a ward lamp. |
| **Nightsister Archer** | Chalk-white skin, charcoal facial tattoos, a plum half-mask with red trim, crimson wraps, and a recurve bow. | Watches from a reed blind and shoots a jammed lantern free after Talia vouches for you. |
| **Nightsister Spirit** | An ash-pale face under a maroon hood, with a green silhouette that dissolves at the hem. | Appears once the second ward is lit and leaves a trail through the flooded mill. |
| **Asajj Ventress** | Bald pale head, dark markings, high plum collar, and two red lightsabers with subtly bent hilts. | Offers an optional sparring bout at the mill landing that introduces the dodge timing used at the gate. |
| **Old Daka** | Chalk-white skin, high bone-like crown, dark robes, and an amber orb. | Reads the spirit's memory and gives you the last flame for the ritual. |
| **Mother Talzin** | Close crimson hood, thorn-point shoulders, long dark facial markings, green magic. | Holds the shrine seal and releases the spirit when you return the ward stone. |
| **Night Trooper** | Riveted ivory plate, chainmail at the joints, crimson bindings, and a faint green glow at the visor and armor seams. | Guards the gate. Relight the last ward to expose the stone during its recovery window. |
| **Merrin** | Short silver hair, chalk-white skin, dark cheek markings, travel layers over red, and a green spell cue. | Makes the Spirit's trail visible across the submerged passage and helps guide you through. |
| **Aktropaw** | Two tall red crown peaks and long side panels. | Leads the Great Mothers' vigil on the left side of the shrine and tells you who raised the Trooper. |
| **Klothow** | A single tapered crown point, with diagonal dark-red bands around the head and chest. | Sets the rhythm of the final ward ritual from the middle shrine seat. |
| **Lakesis** | The lowest, roundest hood, straight veil panels, and a dark line from lip to chin. | Attends the right side of the shrine and recognizes the spirit when it returns. |

## Character turnarounds for Enber

Each row shows the same character from the front, front-left three-quarter, left profile, rear-left three-quarter, and back. The magenta background matches the supplied turnaround reference. These are art review sheets. Wildbound's editable game rigs require eight facings and separate paintable parts.

1. [Talia, Nightsister Archer, Nightsister Spirit, and Asajj Ventress](turnaround-talia-archer-spirit-ventress-v2.png). The Archer carries her recurve bow and Ventress holds two red lightsabers with slightly bent hilts in all five views.
2. [Old Daka, Mother Talzin, Night Trooper, and Merrin](turnaround-daka-talzin-trooper-merrin.png).
3. [Aktropaw, Klothow, and Lakesis](turnaround-great-mothers.png).

## The Lanterns Went Under

1. **Reedwatch Camp.** Talia leads you to the first ward lamp. Pale planks and the archer's perch show the way into the reeds. The archer frees the second lantern with a shot.
2. **Drowned Boardwalk.** Merrin reveals the Spirit's path through the mill. On the landing, Old Daka gives you the final flame, and Ventress offers a practice bout before the floodgate.
3. **Floodgate Shrine.** The Great Mothers gather by the ritual bench as Talzin holds the seal. Light the last ward, face the Night Trooper, and return the stone to Talzin. The spirit fades, a short return footbridge opens, and you can take home a cosmetic ward lantern.

## First playable version

The playable Reedwatch route is attached to the existing Bayou landmark. From Bayou Station, head south to Reedwatch Camp and speak to Talia. In development tools, the **Reedwatch Camp** Wild Lands destination lands on the dry camp apron.

The camp, covered lookout, mill, boardwalk, and shrine use native terrain and depth-sorted pixel art. The existing goblin hut and supply chest still work. The cast uses the approved turnaround artwork at walk scale. The five painted views are mirrored for the three opposing directions in the running game.

See [the implementation and verification notes](../../history/2026-12-05-reedwatch.md) for the source and desktop checks.

The camp and shrine walkways keep ambient monsters out. The Trooper fight takes place on the broad landing and leaves the approach open for retreat. The Spirit uses a translucent pass, and green lantern pools show where the ward magic is active. The quest and bridge are shared across the Wilds run, with a separate lantern claim recorded for each explorer.

The character references are the supplied visual guide and the official Databank. [Nightsisters](https://www.starwars.com/databank/nightsisters) · [Night Troopers](https://www.starwars.com/databank/night-troopers) · [Merrin](https://www.starwars.com/databank/nightsister-merrin) · [The Great Mothers](https://www.starwars.com/databank/the-great-mothers)

## Great Mothers costume study

Aktropaw, Klothow, and Lakesis appear left to right.

![The three Great Mothers at the shrine](great-mothers-study.png)

<details>
<summary>Image generation prompt</summary>

The study used the built-in image generator with the supplied guide and the Wildbound Greyhaven lineup as references.

```text
Create a new Wildbound illustrated costume development sheet for the three Great Mothers from the user-supplied Ahsoka visual guide, drawing them in new seated three-quarter poses around a low stone ritual bench. Character study, no violence. The first reference is the Wildbound storybook gouache and crisp colored pencil style; the second is character appearance and wardrobe reference. Draw the Great Mothers as recognizably three older women in layered crimson robes, ashen complexions and dark painted facial markings, with body language that fits the quiet gravity of the scene. Left, Aktropaw with two broad red crown peaks, a dark complexion, and long red fabric panels passing her shoulders; center, Klothow with one tapered red peak and overlapping red bands around the headpiece and across her chest; right, Lakesis with low rounded crimson hood, straight hanging veil each side of the face, and one dark vertical mark from lower lip to chin. Clear profiles above the eyebrows. All three have space between their head silhouettes, simple muted warm-gray parchment, full-width landscape, no text or logo, no busy background.
```

</details>

## Great Mothers pixel-art study for Enber

![Pixel-art study of Aktropaw, Klothow, and Lakesis](great-mothers-pixel-study.png)

This close-up focuses on the three Great Mothers at the shrine. The full cast lineup is above.

<details>
<summary>Pixel-art generation prompt</summary>

```text
Convert this approved Wildbound Great Mothers costume study into a limited-palette pixel-art study for Enber. Keep the exact three seated figures, position and eye lines, red robe layers, and parity of scale. Preserve the specific headpiece silhouettes left to right: split-peaked crown, one tapered wrapped peak, low rounded hood and two veils. Crisp square pixels, subtly stepped diagonals, intentional clusters, very restrained shading and no antialiasing. Depict the same arrangement and stone bench in a unified 16-bit fantasy sprite style on a flat low-contrast warm gray background. No text or added characters.
```

</details>

<details>
<summary>Brinebell lineup generation prompt</summary>

The lineup used the built-in image generator with the supplied Brinebell concept board as the style reference.

```text
The attachment is a visual style reference only. Design a NEW WILDBOUND character concept board for Enber. Use the exact style of its central figure grid: stout little full-body three-quarter pixel characters, large expressive heads, short legs and big boots, single-pixel nearly black outlines at the logical resolution, warm compact color clusters, hard pixel stepping with no soft rendering. Aim for individual characters about 52 logical pixels tall, then show them enlarged on the warm pale parchment background. A spare gold border, a title "NIGHTSISTERS · WILDBOUND CONCEPTS", and tidy names beneath figures. Omit sidebar illustrations. Two straight rows of clearly spaced figures, six in the first and five in the second. Exact roster and order:
Top row: TALIA (cropped ivory hair, raised red collar, rust tunic, broad belt); NIGHTSISTER ARCHER (dark-crimson head wrap, deep-red cloak, brown recurve bow held upright); NIGHTSISTER SPIRIT (ghostly jade, maroon hood, outline breaks into a few green squares at the hem); ASAJJ VENTRESS (chalk-pale bald head, angular dark eye marks, plum standing collar, split coat, two curved hilts hanging at her belt); OLD DAKA (wrinkled, hunched, ivory bone lattice headdress, amber sphere); MOTHER TALZIN (the widest thorn-shaped crimson shoulders and a tight red hood around her long pale marked face, green magic in palm).
Second row: NIGHT TROOPER (chipped ivory stormtrooper helmet and plate armor, charcoal undersuit, dark red repair bindings, arms resting); MERRIN (short swept silver hair and dark marks on her cheeks, original Wildbound cut of cropped black traveling jacket with dark-red inner layers, small emerald light); AKTROPAW (split red crown with two peaks, long side tabs); KLOTHOW (single high tapered peak, spiral red bands and crossed layers); LAKESIS (low round red hood, straight veil and one small black lip-to-chin mark). Three Great Mothers wear layered crimson robes, differentiated immediately by these specific shapes above the brow. Fit complete silhouettes and props with room to breathe, no overlap. Recognizable identities and the same chunky pixel scale as the reference's residents. This is a cast concept, with newly designed pixel renderings and poses.
```

</details>

<details>
<summary>Lineup revision prompt</summary>

The revision used the built-in image generator with the first Brinebell-style lineup as its edit reference.

```text
Edit this exact 1536x1024 pixel-art concept board. Keep every existing character position, pose, silhouette, scale, dark pixel outlines, warm parchment, borders, heading, dividers and exactly legible names. Only adjust the marked figures listed below. Change colors inside existing pixel contours, never blur. 
1. TALIA at top left: all exposed beige skin, including her face and arms, becomes visibly chalk-white with cool gray shadows. Add small angular charcoal facial tattoos beside both eyes and on her cheeks, integrated into the pixel grid. Recolor the rust-orange main tunic to a deep rich crimson with brighter red on the lit fabric folds. Keep the belt leather, white wraps, and existing short white hair.
2. NIGHTSISTER ARCHER, second at top: her face, neck and visible hand become visibly chalk-white with cool gray shadows; add distinct charcoal angular temple and cheek tattoos. Keep bow and red clothes identical.
3. ASAJJ VENTRESS, fourth at top: replace both solid silver curved daggers with two IGNITED red lightsabers. Each weapon has a short slightly bent/curved dark metallic hilt and a straight slender luminous saturated red energy blade with a white-pink core and tight red pixel edge. The BEND IS ONLY IN THE HILT. Point both energy blades down and diagonally outward beside her legs, contained inside her own character slot, tips above the label. No curved steel blades. Keep her pale marked face, costume, pose, and name.
4. OLD DAKA, fifth at top: her face, neck and exposed hands become pale chalk-white with cool gray shadows. Preserve her elderly facial structure, bone crown and amber orb.
5. MERRIN, second in bottom row: exposed face and hands become visibly chalk-white with cool light-gray shadows. Her existing dark cheek markings stay dark and clear. Keep her silver hair, shape, outfit and green spell.
Keep Nightsister Spirit, Mother Talzin, Night Trooper, Aktropaw, Klothow, and Lakesis exactly as depicted. Preserve all eleven character labels. Output the whole edited board with the same crop and all eleven characters.
```

</details>

## Mask and armor revision for Enber

- **Talia.** Fitted deep-crimson mask over her nose and mouth, with a narrow ivory chevron. Leave the white hair and the dark markings by her eyes visible. Keep the crimson tunic.
- **Nightsister Archer.** Fitted charcoal-plum mask with red edging and two pale angular accents. Leave her eyes and temple markings visible, and keep the red head wrap and bow.
- **Night Trooper.** Use chipped ivory plate over chainmail, with a riveted closed helmet, a narrow dark visor, and red cloth bindings. Keep the broad shoulders and pale helmet silhouette that identify the trooper from across the landing.

The earlier pixel-art detail explores Talia's mask, the Archer's mask, and a more heavily medieval armor option from left to right.

![Talia's red mask, the Archer's plum mask, and the Night Trooper's medieval armor](mask-and-armor-detail.png)

<details>
<summary>Costume detail generation prompt</summary>

This detail used the built-in image generator.

```text
A small Wildbound game-development wardrobe reference strip: three isolated equipment studies on one warm parchment sheet. Compact 16-bit pixel art, dark one-pixel outlines, no smoothing, strong square pixel clusters, gold separator marks, no text. LEFT: a fitted deep-crimson half-mask covering nose and mouth, front three-quarter angle, pale angular chevron and leather edge binding. CENTER: a fitted charcoal-plum archer's half-mask covering nose and mouth, front three-quarter angle, vermilion edge binding and two angular ivory marks. Both masks are shown empty with their ties visible, and both rise to the nose bridge and leave the eye area open. RIGHT: a new medieval night watchman's armor study on an empty stand. Chipped, ivory-enamel forged closed sallet with horizontal dark visor, angular faceplate, simple rivets and shallow cheek ridges. Broad white-iron shoulder plates and breastplate, chainmail at the neck and upper arms, two diagonal narrow dark-red fabric repairs and leather buckles. The gear is handmade medieval fantasy, with no faces, no figures, no weapon, no setting, no scenery. Clear silhouettes on crisply enlarged pixel grid with dark contours.
```

</details>

<details>
<summary>Mask and green glow lineup edit prompt</summary>

The built-in image generator edited the full second lineup.

```text
Edit the supplied full Wildbound pixel-art roster board as a precise three-spot retouch. Retain original 1536x1024 canvas, all 11 character positions, their names and header, dark pixel contours, parchment frame, proportions, color palette, and all other artwork. 
At top far left, fit TALIA with a small deep-red cloth half-mask tied over nose and mouth and a small ivory inverted-V line stitched into the mask. Preserve visible white skin and black cheek and temple markings around and above the mask, white cropped hair, crimson tunic.
At top second from left, fit NIGHTSISTER ARCHER with a plum-black cloth half-mask over nose and mouth, edged with crimson. Preserve her visible skin, tattoos, scarf, bow, and pose. Both masks clearly cover the mouth with fabric, leaving the eyes visible. 
At bottom far left, make NIGHT TROOPER slightly more medieval by changing his ivory torso plates to include a few hammered rivets and a short patch of dark chainmail at the collar and elbow. Add a narrow pale mint-green light inside his helmet slit, tiny green light leaking through a couple armor seams, and a faint localized green pixel halo along the lower rim of the helmet. Keep his bulky off-white silhouette, existing helmet shape, pose, gauntlets and red bindings. The green is a restrained haunting accent, not a wash over the whole silhouette or background. Stay faithful to the crisp low-resolution pixels and use no smoothing. Output the entire lineup.
```

</details>

<details>
<summary>Reedwatch area generation prompt</summary>

This board used the built-in image generator with the Brinebell concept board, the Wildbound swamp atlas, and the Nightsister lineup as references.

```text
Create one finished landscape ENVIRONMENT CONCEPT BOARD titled exactly "THE NIGHTSISTERS AT REEDWATCH" for Enber's review of Wildbound. Use input 1, the Brinebell development board, as the exact art direction for crisp chunky 16-bit pixel shapes, dark stepped contours, palette economy, golden rules and a restrained parchment frame. Use input 2, the real Wildbound swamp screenshot, as camera and biome reference: a top-down three-quarter game angle with clearly visible top faces, natural green wet islands, reeds, dark turquoise channels, firm world-aligned edges and mature trees. Use input 3 only for the tiny actor scale reference and the crimson cloth and pale-green magic cues. This is a new swamp location design. No character lineup, portraits, sheep, coastal village, dense text or decorative panels.
LAYOUT: One large continuous gameplay-style panorama takes about 75% of the board. A thin parchment strip on the side has exactly two clear pixel-art detail insets, with the captions "WARD LANTERN" and "FLOODGATE". The main panorama reads as ONE contiguous walkable place and dominates the image. Start at lower left on a dry island with a small covered Reedwatch shelter and welcoming amber lamp. A wide pale timber boardwalk with dark submerged piles and scattered crimson rag ties clearly snakes from the camp through reed beds across gray-green water toward an old broken mill. A visibly stopped timber mill wheel sits in the water beside the path. A small roofed archer blind overlooks a bent boardwalk rail and a hanging ward lamp. Past the mill, open into a broad raised stone landing with clear footing and enough open area for two little explorers to stand apart. Beyond it at right stands the flooded shrine: dark ancient stone gate and layered stone tower, wide raised threshold walkable from the landing, knee-deep dark water in low exterior channels, half-submerged stairs off to one side, carved vertical pinnacles, torn crimson banners, three cool-green ward lights and an exposed ritual bench beneath a roofless stone alcove. Show a few large simple angular stones and thick roots above the floodline. Add one short raised return footbridge seen from the landing toward the entry side, using a small visibly swung-up wood section to suggest it opens later. Place one small neutral Wildbound explorer on the planks for scale, and one far smaller pale-armored green-visored figure by the far gate for scale and focus. Do not enlarge either or make the picture about the people.
PALETTE AND LIGHT: twilight without crushed blacks. Reed green, deep teal gray, weathered pale oak, slate-green masonry, brick-red cloth. Amber at the camp, small emerald pools emitted by lamps at the shrine, with broken hard pixel reflections immediately below the light. Make the playable plank and stone tops lighter and drier than black-green water. Same crisp pixel grid everywhere, no antialiasing, no painterly blur, no 3D, no smooth neon. Readable architecture with clear contact shadows and a path a reviewer can follow with their eye. Give the main image breathing room, skip fine texture where it obscures the route.
```

</details>

<details>
<summary>Turnaround generation prompts</summary>

The sheets used the built-in image generator with the supplied five-view magenta example and Nightsister cast board as references.

**Sheet 1**

```text
Create a new Wildbound production costume study, exactly four character rows by five columns of small chunky pixel-art figures, full body in neutral idle stances. Match the first attached magenta grid example for crisp old-school sprites and angle order. Use the second attached cast image only as outfit and palette inspiration for the four requested wardrobe studies. The grid depicts a rotation in five different angles per row: front, front-left three-quarter, left profile, rear-left three-quarter, back. Back view shows no face. Equal cell sizes, clean magenta #FF00FF surrounding each sprite, no writing or labels. Show equipment stowed so the costume reads with no items obscuring the torso and no glowing weapons. Row one: Talia, cropped white swept hair, ash-white skin and charcoal tattoos around her eyes, little red half-mask with a pale chevron, bright crimson waistcoat and leather belt, black trousers and boots. Row two: Nightsister Archer, chalk-white skin and eye tattoos above a plum half-mask with a crimson edge, red head wrap, dark crimson cape, quiver slung over one shoulder, empty resting hands. Row three: Nightsister Spirit, green spectral skin and tattered green robe below a crimson hood, stepped green motes under the frayed hem. Row four: Asajj Ventress, bald chalk-white head, dark temple marks, deep purple high collar, fitted black and plum silhouette, two small unlit bent hilt ornaments attached one at each hip, relaxed hands. Do not add glowing blades to this wardrobe study. Keep costume shapes, palette blocks, and left/right placement in all angles. Make the full sheet exactly 20 sprites with good magenta clearance between every cell.
```

**Sheet 2**

```text
Draw a NEW Wildbound pixel-art turnaround sheet with the attached hot-magenta turnaround example for the EXACT five view conventions, grid layout and pixel technique. Use the attached parchment Nightsisters board for costume and character identity ONLY. Solid perfectly flat bright #FF00FF everywhere outside sprites, no typography, guides, decoration, shadows, parchment, photos or extra characters. Each row is one character rotating in place, one image per cell, exactly FIVE views in each row from LEFT to RIGHT: straight front, THREE-QUARTER FRONT FACING PAGE LEFT, PROFILE FACING PAGE LEFT, THREE-QUARTER REAR with just a sliver of left-side face if visible, then STRAIGHT BACK with zero face showing. These are five different angles, not variations or mirrored fronts. Neutral idle pose in each view. Consistent body proportions, height, sleeves, trim, head shape, tattoos and handed gear through all five rotations. Full body from head to boots, centered on each cell, clear padding so no silhouette clips. Crisp thicker dark pixel contours, low-resolution deliberate square clusters as in the first reference. No building imagery. Clearly separate rows with generous gaps. EXACTLY FOUR rows, in this top-to-bottom order, for 20 sprites. Row 1 OLD DAKA: short stooped very old white-skinned woman with high bone lattice crown, dark red-brown robes and amber orb on a short staff. Row 2 MOTHER TALZIN: confident tall crimson-robed woman with huge upward thorn shoulders and a close red hood framing an ashen tattooed face, a tiny green spell held above one hand in front views, maintain sharply thorned silhouette from behind. Row 3 NIGHT TROOPER: bulky battered ivory plate armored guard, familiar closed helmet with faint green light in the dark visor slit, small rivets, red binding and chainmail at collar and elbows, retain helmet and repair details on reverse. Row 4 MERRIN: young white-skinned woman with short swept silver hair, cheek markings, charcoal cropped traveling layers over deep crimson, tiny green spell over palm; show the swept hair and red cloth consistently on the reverse.
```

**Sheet 3**

```text
Draw a NEW Wildbound pixel-art turnaround sheet with the attached hot-magenta turnaround example for the EXACT five view conventions, grid layout and pixel technique. Use the attached parchment Nightsisters board for costume and character identity ONLY. Solid perfectly flat bright #FF00FF everywhere outside sprites, no typography, guides, decoration, shadows, parchment, photos or extra characters. Each row is one character rotating in place, one image per cell, exactly FIVE views in each row from LEFT to RIGHT: straight front, THREE-QUARTER FRONT FACING PAGE LEFT, PROFILE FACING PAGE LEFT, THREE-QUARTER REAR with just a sliver of left-side face if visible, then STRAIGHT BACK with zero face showing. These are five different angles, not variations or mirrored fronts. Neutral idle pose in each view. Consistent body proportions, height, sleeves, trim, head shape, tattoos and handed gear through all five rotations. Full body from head to boots, centered on each cell, clear padding so no silhouette clips. Crisp thicker dark pixel contours, low-resolution deliberate square clusters as in the first reference. No building imagery. Clearly separate rows with generous gaps. EXACTLY THREE rows, in this top-to-bottom order, for 15 sprites. The three Great Mothers are very different above the brows. Row 1 AKTROPAW: tall red double-peaked split crown, long side panels, dark complexion with pale dark-ash markings, layered wine-crimson robe. Row 2 KLOTHOW: tall slender SINGLE tapered point swept slightly back, spiral overlapping trim bands on her headpiece and across chest, stern ashen look, narrowly wrapped dark red layers. Row 3 LAKESIS: LOW round arched hood with long straight veil panels, dark marking from lips to chin seen in face views, broader low silhouette, layered crimson robes. All three stand neutrally with their hands clasped, at the same body scale but keep differences in headpiece height, robe hem and fit.
```

</details>

<details>
<summary>Turnaround bow and lightsaber edit prompt</summary>

The built-in image generator edited the original turnaround using the lineup as the equipment reference.

```text
Precisely edit the first input image: this is an existing pixel-art turnaround grid of four rows and five columns. Output the whole first input image in the same 1347 × 1168 aspect, character locations, neutral stances, pixel scale, and flat pure hot-magenta chroma background. The second input lineup is reference only for the two props. Edit ONLY ROW TWO and ROW FOUR. Keep row one Talia and row three green spirit identical. Do not add lettering, frames or more figures. 
ROW TWO: in all five renderings add the Nightsister Archer's characteristic wooden recurve bow held in the same anatomical hand at her side. It stands roughly vertical and extends from around shoulder/head height down to near her boot. Use one thin contrasting bowstring and amber wood with a dark pixel outline. It is one bow in every view, rotated with her and visible in all five cells. Keep her existing crimson head wrap, plum face mask, costume, and back quiver.
ROW FOUR: in all five renderings give Asajj Ventress TWO ignited red lightsabers, one held in each hand in an idle, lowered pose. The metal hilts are visibly and gently bent, like two small hooked handles with a slight kink between the grip and emitter. Each ENERGY BLADE is straight and visibly luminous red with a small light-pink core. The subtle bend is in the hilt only. Point them diagonally downward and slightly out so they both remain visible even in the side and rear views. When one hand is farther away in side view, let the second red blade emerge from behind her far hip so the blades do not overlap or read as one. Remove the stowed hilts from the hips to keep exactly two sabers per sprite. No other props. Keep both blade tips and all sprites inside their own cells and the whole sheet. Preserve strong sharp pixel edges with no soft halos or background bloom. 
Five views left to right continue to be front, front-left three-quarter, left profile, rear-left three-quarter, and straight back. The changes should read as ten precise prop additions to the same first input grid, not a redesign.
```

</details>
