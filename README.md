# Wildbound Worlds

A pixel adventure for one to four local players. Gather your party, roll the living board, explore connected worlds and create your own characters, creatures and places.

**[Play Wildbound Alpha](https://ijustcreate.github.io/Wildbound/alpha/)** · [Play Handheld Alpha](https://ijustcreate.github.io/Wildbound-Handheld/alpha-handheld/) · [Handheld repository](https://github.com/ijustcreate/Wildbound-Handheld) · [Historical build archive (GitHub)](https://github.com/ijustcreate/Wildbound/tree/gh-pages/releases) · [Project presentation](https://wildbound-worlds-pitch.felix13.chatgpt.site/) · [Browse web editions](https://ijustcreate.github.io/Wildbound/) · [Play the preserved original](https://ijustcreate.github.io/Wildbound/original/) · [Share a bug or idea](https://ijustcreate.github.io/Wildbound/feedback/)

## Current Alpha · evening playtest update (alphav0.317)

**[Regular Web Alpha](https://ijustcreate.github.io/Wildbound/alpha/)** · **[Handheld Web Alpha](https://ijustcreate.github.io/Wildbound-Handheld/alpha-handheld/)** · [Handheld repository](https://github.com/ijustcreate/Wildbound-Handheld)

The East Forest train and rails now render reliably with accelerated graphics; their art is unchanged. Moonblossom Sanctum’s hive features interactive brood eggs and skitterlings, organic creep, acid hazards, and refined directional melee. The previous update introduced the **Briar Maw**, **Moonblossom Hive Stalker** and **Moonblossom Hive Queen**, with original pixel-art enemy animations and distinctive combat behaviors. The previous update added **Moonblossom Sanctum** and **Verdant Glasshouse**, two separate Floo-only destinations with distinctive art, optional encounters, their own maps, persistent visits and return travel. The evening cumulative Alpha also includes the Burrow Blitz and beach encounter revisions, companion/status-effect fixes, map/fog and dialogue/reader improvements, RV and scooter controls, mountain and Mermaid Lagoon art and traversal, Vixen Queen animation and hood improvements, controller navigation and chess result corrections, staircase sound, shoreline camp clearance, plant pathing work, Bullywug variations, lobby Floo visits and explorer-change warnings, castle rendering/interaction, and clearer frog-duel cues.

The game is an AI-assisted independent project by Felix Embree. It remains an **active Alpha**: reference-system and browser QA do not imply every device is performance-certified. The handheld edition targets 720 × 480, with a separate save namespace and dedicated browser/release channel; the regular Alpha remains available at the same link. The aim is to make original work freely shareable, but third-party content and licensing terms are not represented as a blanket open-source license.

## Getting started and local co-op

Open **Choose your explorer** from the title screen. Press **Enter** on the keyboard or **A** on a controller to join, then select or create an explorer. Walk around the lobby to practice movement and combat, change the map and dice settings, pick a difficulty and ready up at the board together.

The party shares a camera when nearby and can split into separate views while exploring. Each player has their own inventory, equipment and action bindings. Open **Camp → Controls** to review or change bindings, or **Controls & journal** in play for a quick reference. The current web edition plays in portrait with touch, keyboard, or a compatible gamepad. Use Map for the map popup and Open storage beside Pets in the touch inventory. Co-op is local.

## Board adventures and game modes

Roll the dice to move the party's pieces and trigger encounters in the world around you. Encounter cards give clues for enemy waves, puzzles and boss fights. Shared turns, one- or two-die rolls and the Gentle, Adventure and Wild difficulty settings change the pace of a run.

| Mode | How it plays |
| --- | --- |
| **Wildbound** | Start at the Homestead board, then open routes across the world and beyond. |
| **Classic** | Start at the board in one destination. Play on a bounded map or choose a streamed Boundless map where available. |
| **The Wilds** | Start by the railway, then explore The Wild Lands on foot or by train. Save at Camp to resume later. |
| **Worlds** | Create a named, persistent local world from a seed and a world pack. Explore and return to it between sessions. |
| **Mossroot Coliseum** | Enter through the lobby TV for a side-view arena with platforms, travel tubes and a board-driven run. |

## Biomes, living worlds and travel

Explore forest, desert, ice, House & Yard, Jungle Temple, beach, graveyard, Bayou Marsh, Hollowdeep Caverns and the Shadow Realm. Availability varies by mode. Each region has its own terrain, creatures, encounters and scenery, with changing light, weather and time of day.

In persistent Worlds, discover settlements, talk with NPCs, trade with merchants, search nests and complete local quests. Wildlife populations, food, water and settlement conditions evolve as world time advances. Bundled world packs include Heartwood, Cemetery, Beach and Jungle. [Local worlds and content packs](https://github.com/ijustcreate/Wildbound/blob/Wildbound_worlds/docs/LOCAL_WORLDS.md)

In The Wild Lands, board the steam train, cross the gangways, ride in the passenger coaches or take the controls in the cab. Explore station interiors, shops, rivers, caves and portals along the route. The game also includes a drivable car and an editable railway test map. [Railway controls and workshop](https://github.com/ijustcreate/Wildbound/blob/Wildbound_worlds/docs/railway-system.md)

Look for the Overlook hedge maze behind the villa or the Wilds farmhouse. Explore its paths or break hedges to make a shortcut to the hidden reward.

## Combat, creatures and progression

- **Combat and magic.** Fight with swords, shields, bows, boomerangs, wands and traps. Read attack tells, dodge or block, interrupt dangerous casts and work with teammates on elemental and terrain-based combinations. Discover techniques in the Field Kit as you perform them.
- **Wildlife and companions.** Encounter skittish wildlife, territorial creatures, coordinated enemy packs and bosses. Catch eligible creatures, raise companions and bring followers along on expeditions.
- **Equipment and supplies.** Collect loot, craft and use consumables, equip weapons and armor, socket gear and uncover rare drops and boss sets. Keep supplies in your inventory or use personal and shared storage.
- **Explorers and progress.** Customize an explorer's appearance, develop their abilities, and resume saved expeditions with their gear and discoveries.

## Pixel art, sound and settings

Editable pixel rigs animate characters, creatures, clothing and equipment in eight directions. Forest canopies move in the wind, light and shadows change through the day, and attack effects show where a strike or spell will land. Music responds to exploration and combat, with local sounds for weather, water, creatures and machinery. Camp Settings includes display, sound and control options.

## Studio and creation tools

Open **Studio** from the title or lobby to work on game content without joining a party. Some tools are experimental.

- **Characters, creatures and equipment.** Edit sprites, palettes, outfits and item art. Rig Studio supports bone hierarchies, per-facing draw order, keyframes, graph editing, two-bone IK, undo and redo, JSON export and an interactive movement preview. [Rig workflow](https://github.com/ijustcreate/Wildbound/blob/Wildbound_worlds/RIG_WORKFLOW.md)
- **Locations and scenery.** Build and furnish houses, lay out boards and environments, and edit terrain, forest props, regions and lighting. The railway workshop supports track routes, car interiors and eight-view pixel parts.
- **Rules and presentation.** Author NPC dialogue, quests, encounters and ecology. Tune items, combat, combos, particles and camera behavior, then test changes in the game.

The browser stores edits locally. Writing shared rigs to `authored/rigs.json`, opening native save folders and installing local world packs use the Electron edition. Export drafts and designs you want to move between machines.

## Art workflows for contributors

Preview pixel recipes in Sprite Workshop or Animation Studio and apply individual frames as undoable draft edits. The contributor guides cover pixel recipes, environment art, eight-direction rig parts and motion transfer. [Wildbound art workflows](https://github.com/ijustcreate/Wildbound/blob/Wildbound_worlds/.agents/skills/wildbound-art/SKILL.md)

## Saves and editions

Characters, expeditions, worlds and editor libraries are saved on the device and profile where you play. Electron, localhost and GitHub Pages have separate saves. The current regular Pages releases share the wildbound-current browser namespace; the dedicated handheld Web Alpha uses a separate wildbound-handheld-alpha namespace. The preserved original keeps its historical keys. These are key namespaces, not separate browser security origins. Clearing site data removes browser saves. Play requires no account.

## Run the Windows desktop game

Check out the [`Wildbound_worlds`](https://github.com/ijustcreate/Wildbound/tree/Wildbound_worlds) branch for the current game source, then open PowerShell in that checkout with Node.js and npm installed.

```powershell
npm ci
powershell -ExecutionPolicy Bypass -File scripts/rebuild-desktop.ps1
& ".\Play Wildbound.cmd" --check
& ".\Play Wildbound.cmd"
```

The rebuild runs the tests, creates a numbered package and adds a shortcut for that exact build. The launcher verifies the package before starting it. Normal play uses the normal save profile. The Night Hunt preview uses its own profile. After pulling game source, rebuild the desktop package. [Development handoff](https://github.com/ijustcreate/Wildbound/blob/Wildbound_worlds/docs/DEVELOPMENT_HANDOFF.md)

For local browser play use `Play Wildbound Browser.cmd` on Windows or `node scripts/launch-browser.cjs` with Node.js. [Browser setup and publishing](https://github.com/ijustcreate/Wildbound/blob/Wildbound_worlds/BROWSER-PLAY.md)

## Development and publishing

```powershell
npm test
node scripts/check-syntax.cjs
node scripts/build-web.cjs --versioned
```

The game source lives on [`Wildbound_worlds`](https://github.com/ijustcreate/Wildbound/tree/Wildbound_worlds). GitHub Pages publishes from `gh-pages`, and the version chooser links to `latest/`, the original and retained playable snapshots; the Git archive retains older snapshots. Keep the original and previous releases intact when publishing. Generated packages, dependencies and personal profiles stay out of source control. [Publishing workflow](https://github.com/ijustcreate/Wildbound/blob/Wildbound_worlds/BROWSER-PLAY.md)

### Early development on the original Windows PC

**September 23, 2026 · The pitch.** Wildbound began in an empty local project folder called `JumanjiRogue`. The first prompt asked for a “simple 32 bit retro pixel graphics” top-down Electron game, inspired by the way a Jumanji roll brings danger into the room. The camera would start close enough to show only the board and the edges of the explorers. A player would roll little pixel-styled 3D dice, move a miniature, and draw an event. If a lion appeared, the camera would pull back to reveal more of the play area. The party could fight it, trap it, or risk rolling again while it was still loose.

**The first design pass.** “uers hitting the game table should roll the dice” became the board interaction. Only the current player’s hit would count. The map became a 50 × 50 tile grid with the party and board at the center, and the shared camera zoomed based on how far apart the players were. The immediate goal was one screen, two controllers, and keyboard and mouse for an additional player. The original brief considered online rooms and up to six players. The first build prioritized same-computer play.

**The first playable build and v0.2.** The prototype had ten encounters, real-time combat, traps, revives, and a Sprite Workshop. During development, the team generated a 5 × 5 sheet of creatures, explorers, and props. The in-game editor let players crop imported art, repaint it, and erase pixels to transparency. The first round of feedback asked for a “collision footprint” layer, trees that faded when they covered an explorer, and animals that moved like animals. V0.2 added paintable collision, translucent canopies over solid trunks, articulated explorers, quadruped gaits, segmented snakes, and more varied enemy behavior. The board gained folding covers and miniatures that hopped from space to space. [Original sprite-sheet prompt](assets/ART_PIPELINE.md) · [Early visual references and character-kit design](assets/STYLE_DIRECTION.md)

| Desktop milestone | What changed |
| --- | --- |
| **0.3.0 · September 24** | “the players should start with no gear. and should just attack with fists.” The skeleton carrying a sword supplied an obvious first upgrade. The build added weapon drops, recoverable arrows, inventory and a paper doll, storage portals, fog of war, weather, and a snapping plant with a flexible stem. Calling **WILDBOUND** at the end cleared the map to gray. Hitting the board again brought the world back in color. |
| **0.3.1–0.3.8 · September 24** | Early procedural animation depended on where body parts sat in each source image. That made replacement sheets difficult to use. The new editor exposed individual parts, bones, and keyframes. It started with eight-direction explorer poses and visible equipment attached to the same joints, then expanded to the lion and other creature rigs. |
| **0.4–0.6 · September 24** | The first round began setting turn order by who struck the board first. Runs gained fresh maps and a shared victory chest. Saved characters accumulated gear and coins, private storage became a room, and a robot merchant and potion vending machine joined it. Wands, mana, and additional equipment slots expanded combat and loadouts. |
| **0.7–0.8 · September 24–26** | Dragons and elementals broadened the encounters. Forest and desert became selectable environments, and later builds added a wolf-pack event, configurable audio, per-facing rig draw order, and editable animation graphs. |

These builds predate the repository’s first commit, which records **1.0.5** on September 27. The dates above follow the original development chat in Pacific time. The preserved browser edition is also available to play. [Early desktop README](docs/history/README-before-0.9.md) · [First Git commit](https://github.com/ijustcreate/Wildbound/commit/59f1299) · [Preserved browser edition](https://ijustcreate.github.io/Wildbound/original/)

## Character animation viewer

This branch also retains the separate character animation viewer, including its Site source and stored-feedback integration. [Character animation viewer](docs/CHARACTER_VIEWER.md)
