# Wildbound prop authoring for AI, Codex and artists

Open Wildbound Studio → Style bible to see the supplied interface, character, creature, interior and terrain references. Use Studio → Pixel props to work on a prop. Start from its intended in-game dimensions and ground contact. Compare beside the walking explorer and a fixture from the same scene.

1. **Load the labeled example.** The four files named `example-crate-top.png`, `example-crate-front.png`, `example-crate-side.png` and `example-crate-back.png` are registered elevations of the native Greyhaven crate. The top is 19 × 15. Front and back are 19 × 16. The side is 15 × 16. Keep the same ground row on each elevation.
2. **Choose a working view.** Import a transparent PNG or open Pixel recipe. Paste a recipe, preview its frames, then apply the selected frame to that view. A recipe with a base can patch the view already in the workshop. The complete animated recipe example lives at `assets/pixel-recipes/winter-lantern.pixel.json`. Compile it with `node scripts/pixel-art.mjs assets/pixel-recipes/winter-lantern.pixel.json --out test-output/lantern-review`.
3. **Build the volume.** The workshop intersects the four opaque silhouettes to make horizontal slices. Rotate the result and look for lost handles, obstructed holes, flickering rails and mismatched material bands. Use two-pixel posts when a one-pixel post disappears at an oblique angle. Revise the offending view and inspect the turntable again.
4. **Keep editable inputs.** Export each working view and the bottom-first slice strip. Record width, depth, layer count, ground pivot and world footprint with the prop. Match the station lantern or Greyhaven crate integration in `src/sprite-stack-props.mjs`. Test the placed prop beside a character in muted Electron.

## Use the two GitHub tools together

Select **front**, open **Paint with claude-pxl**, and load **example-crate-front.pxl.json**. Apply it to the working view. The actual claude-pxl core builds the image from its palette, rectangles, lines and pixels. Export **.px.js** to continue in the upstream CLI. The native Pixel recipe button also accepts Wildbound's existing animated sprite and coordinate-patch format.

Use **Carve with sprite-stacking** for Daniel White's slicer. Set the palette count, directional shading and rounded cross section before carving. The result replaces the turntable preview and can be exported as the strip or applied to the selected game prop. Changing a working view restores the immediate native preview until the next upstream carve. **Export editable project** preserves all four registered PNG views. **Open editable project** restores them.

The desktop slicer uses a private Python environment under `%LOCALAPPDATA%/WildboundStudio/pixel-tools`. To provision another Windows machine, run `python -m venv "$env:LOCALAPPDATA/WildboundStudio/pixel-tools"`, then `& "$env:LOCALAPPDATA/WildboundStudio/pixel-tools/Scripts/python.exe" -m pip install numpy Pillow` in PowerShell. A system Python with NumPy and Pillow works as well. The native preview and claude-pxl painting run in the browser and desktop.

The vendored claude-pxl core is revision `21fee41f7ecce00bc868d7567f24ffd0f3acc8fa`, with TypeScript stripped for browser modules. The upstream slicer is revision `0cce02efe6aa81fffcd05744d7ab65d40f412de2`. Their MIT licenses are included under `vendor/claude-pxl` and `vendor/sprite-stacking`. Slicing and palette details are in `.agents/skills/wildbound-art/references/sprite-stacking.md`. Native recipe and runtime integration details are in `.agents/skills/wildbound-art/references/pixel-recipes.md`.

## Reference credits inside this checkout

The UI, character, golem, guild hall and summer terrain references are copies of the user's corresponding files in `Concept Art Pixel/`. Their packaged names are `ui.webp`, `characters.webp`, `creatures.gif`, `interiors.jpg` and `terrain.png`. The example crate views derive from `assets/greyhaven-stacks/crate.png`. See `ART_BIBLE.md` for the game's camera scale, material ramps and prop proportions.
