# Wildbound Studio | What still requires code?

12 December 2026 · Desktop source audit · Wildbound_worlds · base 39f32ce278a4057dea6d8e0bf4afa95a1cc7ac39

**Studio can produce variants of most systems it knows about. The biggest gap is connecting those variants into new gameplay.** An author can make a creature, put it in an encounter, and award an existing item. The same author cannot use the standard quest controls to make that creature a new defeat target, teach the item a novel effect, or turn a painted prop into an interactive shop.

The strongest investments would be a shared content catalog, reusable conditions and actions, and one export that follows dependencies. More individual sliders would leave these three gaps in place.

## How to read this audit

I counted the 18 lobby Studio tabs in [Designer](../../src/designer.mjs#L301), then checked the adjacent desktop workshops, profile edits and pack paths. Source paths below are relative to the repository root. “Code” means I found no author-facing way to define that behavior through these tools. Some of it is ordinary data in JavaScript and could be moved to an editor without rewriting the simulation. “Import” means an external file or advanced JSON can do more than the visible controls. “Local” means a recipient needs a separate transfer or recreation step.

The working tree already had 197 status entries when inspected. These results describe the modified checkout, not a numbered executable, personal save or clean Git revision. A clean Node process loading the game modules exposed **483 item keys, 126 creature keys, 171 regular events, 43 Wilds cards and 15 Rules settings**. These are registry counts before loading personal edits. They do not measure how many assets are fully editable.

## 1. All 18 tabs

| Studio tab | What an author can make or change | What still needs code or another tool |
|---|---|---|
| Players | Edit registered rig subjects, parts, palettes, poses, clips, facing and attachments. Import and export rig data. | A new playable class, its input, ability logic, animation selection and a new renderer need integration. The explorer turnaround study explicitly directs you to export. See [Players](../../src/player-studio.mjs#L41) and [subject registry](../../src/rig-subjects.mjs). |
| Creature | Duplicate a creature under a new key, change stats, behavior modules, rig parts, start area and conditional loot. | New sensing, navigation, attack decisions, boss phases and specialized drawing routines. A copy inherits data, but code that checks an exact species ID need not follow it. See [modules](../../src/designer.mjs#L148), [duplicate](../../src/designer.mjs#L380) and [AI defaults](../../src/definitions.mjs#L924). |
| Rules | Tune starting traps, potion healing, vision, dash cooldown/speed/duration, portal grace/damage, seal hold/duration, arrow gravity, bow speed/bonus, trap duration and capture time. | No add-rule operation, formula editor, per-zone scopes or general difficulty system. The form uses a minimum of 0.01, so zero is outside its declared range. [Defaults](../../src/definitions.mjs#L84) and [form](../../src/designer.mjs#L745). |
| Items | Edit existing names, descriptions, colors, seven numeric stats, sockets, equipment slots, hands, light, two-handed use and root resistance. Preview equipment. | No New or Duplicate item control in this tab. Import can add a key. No general authoring for use effects, new slots, shop distribution, rarity rules, bespoke art or activation animations. [Fields](../../src/designer.mjs#L754) and [import](../../src/definitions.mjs#L914). |
| Events | Add and delete encounters, create two-stage mysteries, edit text, weights, starting areas, layouts, enemy groups, overrides, actions and clear rewards. | Eleven type choices. The generic action list only offers start, delay or cleared and message or reward. No arbitrary branching, state variables or new encounter handler. [Controls](../../src/designer.mjs#L864) and [layout inspector](../../src/encounter-layout-editor.mjs). |
| Wilds board | Duplicate cards, edit text, destination, actors, steps, weather and staging. JSON exposes sites, effects, portal timing and rolls. Import/export a deck. | Seven modes only. A new site coordinate does not build the destination or its rules. A valid actor string alone does not establish runtime support. [Editor](../../src/wild-board-editor.mjs#L11) and [validation](../../src/wild-board-cards.mjs#L75). |
| Pixel props | Paint/import views, run recipes, build a stack, export project or images and replace supported artwork. | Apply targets only five keys. No new placeable object identity, interaction, collision, light or shop logic. [Bench](../../src/studio-prop-bench.mjs#L29) and [stack registry](../../src/sprite-stack-props.mjs#L5). |
| Style bible | Add reference images, notes and categories. | A reference does not register game art, enforce a palette or produce an asset dependency. Local images use IndexedDB. [Storage](../../src/studio-prop-bench.mjs#L130). |
| NPC & quests | Edit the Keeper-style quest, dialogue links, appearance, gear, branches and rewards. Brinebell has a separate town editor. | Fixed quest length, objective vocabulary, cast and errand IDs. No universal quest or resident factory. [Quest schema](../../src/npc-quest-data.mjs#L83) and [town schema](../../src/brinebell-data.mjs#L57). |
| House Builder | Design and version houses, doors, rooms, furnishings, surface objects, scenery and supported spawns. Switch to five location templates or the railway test editor. | Cannot register an arbitrary new dungeon, functional furniture class, transit network or destination through the picker. [Picker](../../src/house-builder.mjs#L20) and [locations](../../src/location-designs.mjs#L2). |
| Particles | Create, preview, tune, import and export effects, including supported sprite and PixelFX parameters. | No universal binding from a new effect to any attack, tile, event or sound. New simulation modules and shaders need code. [Effects](../../src/particle-editor.mjs#L13). |
| Combos | Add sequences and steps, choose loadout and clips, tune and preview. | 14 listed loadout kinds and 11 listed clips. Enabling a sequence disables others for that kind in the editor. No new loadout detector or attack implementation. [Lists](../../src/combat-combos.mjs#L3) and [selection](../../src/combo-editor.mjs#L24). |
| Combat | Adjust impact, guard and counter windows, boomerang behavior, elemental reactions and co-op feedback. | No general status-effect, damage formula, projectile, collision or boss move authoring. [Field list](../../src/combat-workshop-settings.mjs#L3). |
| Forest | Tune season, leaf habits, density, species weights, tree shape and movement. | New procedural species, biome distribution algorithms and generator rules. Generation controls affect newly generated maps. [Controls](../../src/forest-editor.mjs#L8). |
| Environments | Paint terrain, place/resize props, adjust fauna and hazard settings, import/export layouts for Bayou Marsh, Hollowdeep Caverns and Shadow Realm. | Only these three environments use this picker. Nine tile IDs. No new terrain generator or hazard algorithm. Saved layouts target new expeditions. [Registry](../../src/realm-layout.mjs#L5) and [layout save](../../src/realm-editor.mjs#L36). |
| Worlds | Add levels and region scenes, select native terrain, configure ecology, place catalog assets and residents, edit shadow maps and back up designs. | New levels share environment-based lookups. No independent generator, arbitrary NPC class or guarantee of a separate world entry. [World editor](../../src/world-editor.mjs) and [runtime](../../src/world-authoring-runtime.mjs). |
| Board | Tune the living board, preview lettering and events, choose six player pieces and import/export presentation settings. | Sample event selection is a preview. Deck outcomes, turn logic and new piece behavior live elsewhere. [Board settings UI](../../src/board-editor.mjs#L26). |
| Camera | Tune supported multiplayer framing, zoom, split transitions and seam behavior with a preview. | No general cutscene timeline, new view partition algorithm or per-quest camera scripting. [Editor](../../src/camera-editor.mjs) and [camera runtime](../../src/multiplayer-camera.mjs). |


## 2. Where apparently editable content stops being reusable

### Quests, residents and dialogue

- **Keeper quest** requires exactly six stages, distinct stage IDs and distinct rewards. Each stage needs at least two branches. Collect accepts stick or stone. Defeat accepts skeleton, bat or spider. Both allow counts from 1 to 8. Visit allows one. Giving a new creature a valid ID does not put it on that list. The dialogue graph supports linked choices, but that does not expand objective types. [Validator](../../src/npc-quest-data.mjs#L94).
- **Brinebell** requires the same 15 unique resident IDs and the existing errand keys. Names, appearance, positions, errand text, amounts and timing can vary. Wool takes 1–30 days and following lasts 30–900 seconds. Adding a sixteenth resident requires extending the schema and checking the simulation. [Town data](../../src/brinebell-data.mjs#L57).
- **World pack quests** are another system. Up to 32 quest records may specify targets, but the runtime counts discovered regions for each one. A quest named “Deliver three parcels” would still measure regions. [Pack validation](../../src/world-simulation.mjs#L31) and [progress calculation](../../src/world-runtime.mjs#L114).
- **Special stories** have their own scripts. Examples include [Redwood](../../src/redwood-quest.mjs), [Tideglass](../../src/tideglass-quest.mjs), [Moonveil](../../src/void-moonveil-quest.mjs) and [bank dialogue](../../src/gringotts-dialogue.mjs). I found no Studio operation that extracts one of these as a reusable quest with replaceable actors, objectives, destinations and rewards.

### Items, creatures and rewards

- **Import is more capable than Items.** A named entry with a six-digit hex color merged into a new key in an isolated probe. That proves registration only. It does not establish a unique icon, use action, vendor, recipe or saved-game compatibility. A charm imported for the feet was forced back to neck. [Import rules](../../src/definitions.mjs#L914).
- **Creature copies are independent snapshots.** Duplicate uses a deep copy. Future edits to the original do not update copies. The input sanitizes the key and checks uniqueness, while import also enforces a 60-character maximum. Keep IDs short. [Creation](../../src/designer.mjs#L380) and [reload](../../src/definitions.mjs#L758).
- **Loot conditions** cover always, owning an item, encountering an event, killing a creature and player level. The event selector stores a name. Renaming a referenced event deserves a dependency check. No general expression builder combines weather, time, region, flags and party state. [Loot editor](../../src/designer.mjs#L180).
- **Distribution is separate from item stats.** Zone rarity ceilings, favored drops and exclusions are in [loot progression](../../src/loot-progression.mjs#L5). Storage station positions can change, while the station roles, three indexed chest points and vending stock have their own logic in [shops](../../src/shops.mjs#L3). Changing a price or stock rule across every merchant needs the relevant catalog or runtime.

### Encounters and boards

- Regular event types are encounter, realm expedition, mystery, monsoon, blizzard, sandstorm, thunderstorm, merchant, volcano, stampede and villager camp. Specific templates can do more than the generic action list. A new template with its own win condition still needs a handler.
- **Deletes may not survive reload.** Definition loading restores selected missing native events, discards unknown combo layouts and assigns monkey and gorilla events to the temple. A renamed card may coexist with a restored original. [Merge logic](../../src/definitions.mjs#L854).
- **References use different identifiers.** World packs filter events by array position, loot conditions use names, Wilds cards use IDs. Reordering or deleting ordinary events can change the meaning of a pack filter. [Runtime selection](../../src/core.mjs#L1443).
- Wilds board modes are trail, carry, challenge, defeat, survive, rest and mireheart. The mechanic and hazard selectors draw from separate fixed lists. Decks need a home card and a non-Mireheart travel card. Portal rolls range from 1–12 and the three validated timings must be positive and at most 180 seconds. A new mechanic needs implementation in [encounters](../../src/wild-board-encounters.mjs). The [development note](../history/2026-12-03-wilds-board-and-studio.md) describes the ferry as a mooring and downstream objective, an example of how a story can exceed the available simulation.

### Worlds, maps and locations

- **Two forest levels can overlap.** The region lookup gathers scenes from every matching environment and region. New local world creation takes prey, predators, food and water from the first matching environment, overriding pack values there. A second forest can contribute props while its own ecology loses priority. [Scene filter](../../src/world-authoring.mjs#L47) and [world creation](../../src/world-instances.mjs#L20).
- **A level is different from an installed pack.** World designs allow up to 16 levels. Pack terrain must be forest, graveyard, beach, temple, desert, ice, swamp, caverns or shadow. Prey and predator lists each allow 16 entries and the installer checks species. Event filters allow 128 indexes. External artwork/audio slots are board, lobby, music, ambience and cemetery. [Pack schema](../../src/world-simulation.mjs#L24), [installer](../../pack-store.cjs) and [asset loading](../../src/world-pack-assets.mjs).
- **Scene props** must be realm assets or the extra forest ruin, tree, bush, fern, rock and flower kinds. Painting an unrelated asset does not put it in this catalog. The Worlds NPC picker also starts with a fixed roster. [Scene validation](../../src/world-authoring.mjs#L22) and [picker](../../src/world-editor.mjs#L6).
- **House Builder extensions** cover Jungle temple ground floor, upper sanctum, Old Well tunnels, mausoleum crypt and private storeroom. Templates depend on roles such as exit, arrival, coffin, chest, enemy and light. Copying a room does not carry an arbitrary destination script. The railway picker is labeled dev test. Do not assume saving that layout rewrites the production Wilds network. [Templates](../../src/location-editor.mjs#L7) and [train workshop](../../src/train-editor.mjs).
- **Pixel prop replacements** target crypt_crate, crypt_barrel, crypt_obelisk, lantern and old_well. Stack width, depth and slice count must each be integers from 1–128. Overrides are keyed by kind, so one replacement can affect multiple instances. An individually placeable new kind needs a registry entry and integration.

## 3. What the in-game Edit button can reach

[Desktop setup](../../app.mjs#L500) enables authoring during local play without a network room role. The [Studio button](../../app.mjs#L2808) is also created inside the desktop branch. A browser session or network room is not a substitute for the local editor.

| Saved category | Supported examples | Boundary |
|---|---|---|
| [Placement](../../src/live-edit-placement.mjs#L203) | Wilds buildings, supported trees, furniture, Brinebell boats, campus and castle props. Homestead supports new furniture, groups and presets. | Requires a registered target. The main placement collector returns early outside Wild Lands. Drawing an object does not make it selectable. A movable furnishing does not imply editable walls or linked doors. |
| [Terrain](../../src/live-edit-terrain.mjs#L50) | Grass, packed earth, sand, stone and snow on eligible 32-unit cells. | Dry Wilds surface outside overview. No general water, bridge, elevation, river or world boundary brush. |
| [Spawn](../../src/live-edit-spawns.mjs#L53) | Brinebell sheep and Merlock camps and members. | The live target list does not expose every animal, boss, random encounter or respawn algorithm. Other templates have independent spawn tools. |
| [Routes](../../src/live-edit-routes.mjs#L15) | Eligible Alley residents, castle routes, Brinebell actors and sheep, supported pirate crew. | Context and actor filters apply. Saved routes accept 1–256 nodes. No general schedule, conversation or task logic editor. |
| [Headwear](../../src/live-edit-headwear.mjs) | Per-explorer, item and facing fit adjustments. | An offset does not redraw an asset, add a new socket or define how layers animate. |

[Live state](../../src/live-edit-state.mjs#L1) retains sparse edits under scene and target IDs, with 80 history entries. Moving an instance does not publish a new template. Changing generated IDs can strand old overrides. [Prior verification](../history/2026-12-03-live-editor-tools.md) covers specific castle interactions and collision, not every visible object.


## 4. Other gameplay systems without a general Studio authoring path

These are source-review findings. The examples identify where to start if a designer needs control. A player option, debug command or specialized placement control may still exist.

| Area | What remains in source | Representative implementation |
|---|---|---|
| Wild Lands geography | Coastlines, landforms, biome boundaries, river and bridge rules, landmark placement and minimap interpretation | [Geography](../../src/wild-lands-geography.mjs), [mountains](../../src/wild-mountain-layout.mjs), [map icons](../../src/wild-lands-minimap-icons.mjs) |
| Buildings and interiors | Architecture generators, room transitions, story-specific objects, shop frontages and special collision | [Castle](../../src/wild-castle-interior.mjs), [shops](../../src/diagon-shop-frontages.mjs), [shrine](../../src/wild-runic-sanctuary.mjs) |
| Travel and vehicles | Boarding, travel conditions, passenger handling, destination resolution, return state and movement models | [Ship](../../src/pirate-ship.mjs), [wrong-turn travel](../../src/wrong-turn-travel.mjs), [skiff](../../src/void-skiff.mjs) |
| Wildlife and ecology | Species selection algorithms, herd behavior, predator logic, migration and off-screen simulation. Pack lists and resource levels cover only inputs. | [Fauna](../../src/wild-fauna.mjs), [packs](../../src/wolf-pack.mjs), [simulation](../../src/world-simulation.mjs) |
| Weather and time | Regional weather scheduling, shelter reactions, wetness and clock rules. Wild rain declares 120 seconds and a 0.2 chance. Board weather choices do not replace the scheduler. | [Weather](../../src/wild-weather.mjs#L6), [shelter](../../src/weather-shelter.mjs), [clock](../../src/wild-clock.mjs) |
| Combat and bosses | Enemy-specific patterns, phase changes, hit resolution, knockback, co-op exceptions and special moves | [Slime boss](../../src/wild-slime-boss-combat.mjs), [enemy catalog](../../src/enemy-combat-catalog.mjs), [impact](../../src/combat-impact.mjs) |
| Skills and gear | Skill identities, rank ceilings, training cost logic, socket handling, gear combinations and special consumable actions | [Skills](../../src/field-skills.mjs), [sockets](../../src/socket-workshop.mjs), [consumables](../../src/zonko-consumables.mjs) |
| Economy and inventory | Vendor eligibility, trade procedures, custom goods, item transformations, container and carry rules. No common recipe or vendor designer surfaced. | [Goods](../../src/wizarding-shop-goods.mjs), [merchant](../../src/traveling-merchant.mjs), [containers](../../src/inventory-containers.mjs), [ice lifecycle](../../src/ice-crafting.mjs) |
| Minigames | Scoring, victory tests, opponents, reward schedules, AI and level logic, even where actors have editable rigs | [Chess](../../src/wildbound-chess.mjs), [match](../../src/quidditch-match.mjs), [duels](../../src/hogwarts-duelling-rules.mjs), [arena](../../src/tv-arena-level.mjs) |
| Audio | Sound generation, cue-to-action assignments, adaptive music thresholds and crossfades beyond existing selectors and pack slots | [Audio](../../src/audio.mjs), [music](../../src/adaptive-music.mjs), [picker](../../src/music-picker.mjs) |
| Rendering and art | Procedurally drawn scenery, layered wearables, special motion, water and lighting algorithms. Sprite and frame editing do not convert every drawing function into editable layers. | [Sprites](../../src/workshop.mjs), [frames](../../src/frame-workshop.mjs), [wearables](../../src/wearable-art.mjs), [water](../../src/water-surface.mjs), [lighting](../../src/world-lighting.mjs) |
| Menus and controls | Screen flow, HUD layout, input actions, drag/drop and modal logic beyond player settings | [App](../../app.mjs), [inventory input](../../src/inventory-input.mjs), [victory UI](../../src/victory-ui.mjs) |
| Multiplayer and persistence | Network authority, synchronization, profile schemas, migrations, save recovery, executable and web packaging. These are engineering responsibilities unless a specific safe authoring use case arises. | [Rooms](../../network.cjs), [saves](../../save-store.cjs), [desktop](../../main.cjs) |

## 5. What survives saving and sharing?

**There is no single complete Studio project export in the paths reviewed.** A successful preview, a local save, a shared project write and a portable bundle each have different coverage.

| Route | What travels | What to watch |
|---|---|---|
| [Save / Export definitions](../../src/designer.mjs#L989) | The [definition pack](../../src/definitions.mjs#L939) includes items, creatures, rules, events, NPC quests, Brinebell, Wilds deck and many motion definitions. Save writes wildbound-design locally and invokes a narrower project rig save. | The exported JSON does not contain all the settings, artwork overrides, scenes and libraries below. Import merges and normalizes some content. |
| [Project rigs](../../src/project-rigs.mjs#L10) | Selected motion keys go to the desktop project rig store. Shared data can take priority on load. | Comparing top-level keys found wildBoard, brinebell, npcQuests, creatures, rules, events, items and **pinto_horse** absent from rigPack. The [horse is a registered subject](../../src/rig-subjects.mjs#L110). Preserve its rig export and full definitions until a second-machine reload confirms the result. This finding concerns the top-level key only. |
| [Wilds deck save](../../src/wild-board-editor.mjs#L39) | Stores a full local definition snapshot. Export deck provides a focused transfer. | Save deck can capture other current in-memory definition edits. It does not package destination implementation or art. |
| Houses, locations and trains | House JSON, local house versions, active selection, location library and railway drafts are separate from definitions. | Export the intended version. A draft, saved variant and active design can differ. See [house library](../../src/house-design.mjs), [locations](../../src/location-designs.mjs) and [railway](../../src/train-design.mjs). |
| Scenes, layouts and presentation | Worlds backups, environment layouts, Board settings, particle effects and editable prop projects have individual transfer paths. | Capture Forest, Camera, Combat and Combos settings separately. Reapply kind-specific stack overrides and check custom effect bindings. The particle save message explicitly names torch and knockout for gameplay use. [Particle save](../../src/particle-editor.mjs#L32). |
| Live edits and references | Profile scene overrides, presets and local reference images have separate storage. | Do not assume a definitions export, source push or build transfers these. Personal saves are outside the content bundle. |

### Practical handoff checklist

1. Record the game revision, active profile, world, scene and selected house version. Keep personal progress separate.
2. Export definitions plus any changed rig, deck, house, layout, scene, effect, board settings and prop project. Keep original source art and audio alongside their IDs.
3. Record any remaining local settings and live placements. Check item keys, creature keys, event names, array positions, route targets and destination IDs.
4. In an isolated desktop profile, import, save, restart, enter a fresh scene and exercise the actual interaction. Verify visuals, collision, reward, progress and return travel. This is a recommended future transfer test.

## 6. Recommended development order

| Priority | Change | A useful acceptance test |
|---|---|---|
| 1 | Give content stable IDs, a dependency viewer, duplicate/rename tools and a complete project export. Report missing references and local-only changes before sharing. | Move a custom encounter with its creature, art, item, effect and scene to a fresh profile. Reorder events and confirm it still works. |
| 2 | Add an item and prop creator. Separate shared definitions from instance overrides. Expose artwork, footprint, collision, interaction, stock and loot hooks. | Create a new lamp with its own icon and light, sell it, place two and recolor only one. |
| 3 | Share conditions, triggers, objectives and actions between quests, dialogue, boards and encounters. Keep existing specialized handlers available. | Ask for a newly created creature to be defeated after rain, unlock a door and reward a custom item once. |
| 4 | Bind scenes and ecology to explicit level IDs. Expand Live Edit adapters and add a way to promote a placement or group into a reusable template. | Create two forest levels with distinct populations and overlapping coordinates. Moving a building preserves its door, collision, lights and routes. |
| 5 | Expose selected AI phases, schedules, effect and sound bindings, weather tables, skill progression and shop rules. | Build a two-phase enemy whose transition changes behavior, sound and particles without a species-specific code branch. |

## 7. Verification and limits

- Reviewed Studio registration, editor fields, validators, save paths and selected runtime consumers. Checked the [handoff](../DEVELOPMENT_HANDOFF.md) and relevant Studio and Live Edit history. The working tree contained 1,332 source modules under src. This is a system-level audit, not a line-by-line certification of every module, hidden debug path or individual art asset.
- Ran 51 Node tests across studio, studio-loot-update, editor-expansion, npc-quests, world-authoring, location-editor and the four live-edit test files. **51 passed, 0 failed, 0 skipped.** These tests cover supported paths. They do not prove every missing capability.
- Separate in-memory probes counted registries, compared definition and rig keys, imported a new item and a feet-slot charm, compared the default and five-stage quest validators and resolved two same-region forest scenes. No personal data was loaded for these probes.
- No Electron walkthrough, packaged build, cross-machine migration, online session or hardware playtest was performed. No gameplay changes were requested. Recommendations and transfer acceptance tests are proposed work.

