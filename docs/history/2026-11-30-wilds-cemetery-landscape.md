# Wilds cemetery landscape

Reworked the Forgotten Burial Ground in the Wilds as an overgrown site joined to the nearby Caverns approach. Its seven breakable headstones now sit around a native pixel-art dead yew, ivy crypt, candle lights, and short broken iron-rail fragments. The old generated cemetery clutter and rectangular burial plots are removed from the clearing while surrounding graveyard woods remain. A worn stone-and-earth path crosses the cache approach and continues to the crypt.

Across the Wilds graveyard biome, the ground now uses forest-neighboring moss and soil colors with irregular, moss-fringed burial mounds instead of rectangular plot slabs. Terrain blending remains controlled by the existing Wilds biome boundary pass.

## Verification and limits

- JavaScript syntax checks and a scoped whitespace check passed. Node test suites were not run.
- The named site's cache radius, seven grave IDs, grave collision footprints, and 20% break chance remain in the existing systems. The local route was checked against the nearby Caverns gate coordinates in the authored layout.
- A visible Electron scene review was not completed; the prior source window capture exposed the desktop through Wildbound's transparent window. No desktop build, shortcut, save profile, commit, or push was changed.
