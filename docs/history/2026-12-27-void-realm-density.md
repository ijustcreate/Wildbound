# Fourfold Void Realm enemy density (Dec 27)

Felix requested the Void Realm have four times its normal monster population as the default gameplay behavior, not a settings toggle. Source base: public Web Alpha282, `Wildbound_worlds` commit `2dae9962488896632b9f675337ba6d332d5e7dfc`.

- The active Twilight expedition layer has four deterministic hostile population slots per existing 512px habitat cell, keeping the same native group types and sizes. Slot zero's seed, key and birth candidates remain unchanged. Three additional slots use distinct stable keys and independently seeded alternate homes. Void cavern habitats likewise gain three sets of resident homes within their original chamber limits. The Shadow room's ambient cells follow the same rule only if the active layer is Twilight.
- Ordinary streamed actor caps remain 24 globally, 12 within a wake-radius locality, and 7 in cavern localities; the equivalent Void caps are 96, 48 and 28. The spawn tick is still scheduled every .35 seconds, with the existing 3-member placement-batch threshold and 18 regular placement-probe budget, preserving gradual streaming. Void procedural attempts rotate across groups to avoid crowding/starvation; safe habitat/terrain/collision checks, 490px ordinary ambient wake exclusion, hibernation, defeat cooldown and save identities still apply. Realized population is necessarily terrain- and placement-dependent; the candidate density and budgets are exactly fourfold, not a forced actor count.
- Existing scripted camps, unique encounters and special ecology caps aren't duplicated. Ordinary realm, ordinary cavern/Shadow populations, neutral skunks and the other creatures' own rules remain intact. Reality and room partitions retain separate actor lists and defeated/hibernated homes.

## Verification

25/25 tests passed on isolated source:
`node --test tests/void-realm-density.test.mjs tests/twilight-reality.test.mjs tests/wild-biome-spawns.test.mjs`

The 7 new cases cover fourfold caps, actual six-biome native spawn counts after seeded warmup, safe homes and unique keys, deterministic replay, Void cavern/Shadow populations, plane/save isolation and defeat cooldown, two-explorer global cap, and a real gameplay update sequence at >60 Void enemies.

Direct original-module vs candidate comparisons (seeded 90 spawn ticks, six ordinary biomes) preserved every sampled active resident identity, creature kind, birth position and health exactly. Seeded hostile resident counts after 90 ticks at the representative exploration sites were forest 23→82, jungle 9→66, graveyard 24→82, swamp 11→38, beach 15→44 and ice 16→42. These are actual fixture observations, not exact guaranteed ratios; narrow land, authored safeguards, varied group sizes and the ordinary system's earlier placement saturation explain differences.

The test used local Node gameplay simulation and no live save. It does not establish rendered FPS, desktop packaging or physical-device play. Build/review against the newest local desktop source during integration. No web or GitHub publication from this checkout.
