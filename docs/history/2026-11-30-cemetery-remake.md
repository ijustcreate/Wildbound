# Cemetery area remake and pumpkin interaction

Created a DALL·E cemetery concept from the user's three attached visual references and saved it under `docs/design/cemetery-concepts/`. Reworked the native graveyard Canvas palette toward mossy soil and worn flagstone, added irregular grave spacing and a larger upper-left yew landmark, and raised the additive cemetery feature version so existing saved areas gain the landmark without replacing grave, crypt, or crop state.

Pumpkin pickup now runs before nearby loot and arrows can consume Interact, uses a 60px feet-plane reach matching the prompt, and resolves each gathered crop into either one backpack pumpkin or a squashling at the existing 32% chance. A full backpack leaves the plant in place, and the four-squashling cap remains. Proximity alone no longer consumes a pumpkin before the player gathers it.

Grave breaks retain their existing 20% chance to release a skeleton, zombie, or ghost. Successful breaks now announce the creature. Their native pixel emergence has a deforming soil mound, widening split, outward dirt fragments, a smoother rise arc and ghost-colored wisps.

## Verification and limits

- `node --check` passed for the edited JavaScript modules. Node test suites were not run.
- Started source Electron with `--mute-audio` and an isolated profile at `test-output/cemetery-runtime-profile`. The lobby loaded, but the transparent game window did not provide a usable scene capture through desktop controls, so cemetery appearance and live pickup/combat remain visually unverified.
- No desktop package or shortcut was rebuilt. No commit or push was made. The user's pre-existing dirty source and editor work were preserved.
