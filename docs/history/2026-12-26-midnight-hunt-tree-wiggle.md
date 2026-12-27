# Midnight Hunt reactive canopy

Brief damped swaying starts on actual close player movement (13 native units, 18-unit re-entry hysteresis). The visual-only response uses a local terrain-index query at most every 75ms, caps 64 transient active trees, and shifts the crown via anchored shear while preserving exact trunk collision, ground shadow and original pixel art. Existing damage-ring visuals dispatch a reaction as their expanding leading edge reaches trees, with attenuation by distance. No extra random calls, gameplay damage, relocation, save schema or per-tree full-world scan. Transient state resets on new or imported run.

Files: src/felix-arcade-survivor-tree-wiggle.mjs; narrow hooks in src/felix-arcade-survivor.mjs; tests/felix-arcade-survivor-tree-wiggle.test.mjs; tests/felix-arcade-survivor-tree-wiggle.browser.html; tests/verify-arcade-survivor-tree-wiggle.cjs.

3/3 helper and 5/5 world regression checks pass. Muted Electron with both native art atlases, actual player movement and earned-weapon Silver Bell fixture verifies all nine checks, including actual enemy damage and unchanged tree footprints. Six native frames in test-output/midnight-hunt-trees/native-proof.png; report.json. No hardware FPS claim; no separate package/deploy.
