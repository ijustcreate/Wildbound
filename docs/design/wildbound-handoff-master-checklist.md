# Wildbound handoff master checklist

Each checkbox includes the implementation target and the behavior to verify. Short quotes keep the work tied to the family's wording. This checklist uses the November 28 conversation and the attached 23-page Wildbound Codex Handoff. Page references below refer to that PDF. [Shared conversation](https://chatgpt.com/share/6b0b7692-05f0-83e8-ba92-5b744cd297c0)

Checked entries have source-level implementation and focused verification. The release section tracks verification of the integrated desktop package.

## Redwood forest and canopy

**Work prompt.** Build a “thick forest area” of “big redwoods” with “paths that are covered in leaves,” “sun shafts and light shafts,” and a “cozy wood cottage” in the canopy. Use Wildbound's native pixel scale, lighting, and movement.

- [x] Place the Highway 17-inspired biome with a dense interior, occasional outlying trees, a sunlit clearing, leaf paths, bushes, and ground animals including a bear. Verify each reads at gameplay zoom and the paths remain clear.
- [x] Add old stone-and-mortar walls, pillar details, a stone-base windmill, and large boulders.
- [x] Build a hollow-trunk “climb up” entrance and matching exits, walkable branches, rope bridges on several heights, crossing routes, plank platforms with low railings, and a pinnacle tier on the largest trees.
- [x] Keep wings at the active tier across gaps. Let unwinged players leap over railings and land on the next physical surface below. Use a muted ground palette and depth cues from the canopy while keeping landing spots legible.
- [x] Layer swaying branches, speckled light and shadow over the ground and explorers, soaring raptor shadows, and birds that land and nest.
- [x] Animate an original squirrel that runs, jumps, looks back, and waits for the player at each stop from the first hollow to the treehouse.
- [x] Build cottagecore treehouse and two nearby homes for an owl and an original hooded bear villager “just above their hips” relative to people. Provide an elder, dialogue, and village activity on the canopy platforms.
- [x] Let players collect six glowing star fragments across the canopy and trade them to the elder for an incomplete crystal. Earn the mystics' staff through a second quest and combine the two. Verify save restore and full-pack retry.
- [x] Give the moon-tipped staff a tap cast that drops one shard from above. Holding aim while planted rotates a glowing circle sized for about ten explorer footprints. Release a shower of damaging shards with luminous impacts. The starting radius is 64 world pixels. See PDF p. 5.
- [x] Build the Redwood lake glade and connect its Lady of the Lake encounter to the museum crown and Excalibur below.
- [x] Review the revised Redwood trees and environment against Wildbound's native forest, following the creator's screenshot feedback. Check distinct trunks and boughs, layered forest floor, legible walkways, and individually crafted homes in matched Electron views.

## Northern rail and bank

**Work prompt.** Extend the railway to the northern continents and islands. Cross a “little shimmering veil,” then make the underwater passage feel “like a glass aquarium around the train.”

- [x] Extend the shared track graph to the northern islands and existing castle approach. Fit long crossings and an original suspension landmark with magical masonry. Verify the live turnout through the conductor and three new stops.
- [x] Place a subtle veil on the castle crossing and trigger it in either direction for walkers and train riders, once per crossing.
- [x] Build the other route through a mountain pass and descending ocean grade. Add a playable glass observation segment, fish, seabed and seagrass.
- [x] Allow explorers to swim into the seabed area. Animate a friendly giant squid returning passengers to the moving train. If struck, have it squeeze its attacker. Verify both outcomes.
- [x] Generate concept art for “the world around the train underwater,” then rebuild it in Wildbound's pixel-art renderer. Use shale shelves, shell sand, tall kelp, anemone colonies, readable glass, and fish schools as part of the environment.
- [x] Verify the revised coast-to-aquarium ride and swim views in muted source Electron. Save original, in-progress, and revised screenshots. Compare the same train cameras and review the cleared swim framing separately.
- [x] Add the banker’s character-specific lockbox account/key and rear carriage door. Retain the marble dragon on the bank and run a rickety minecart with a driver, a small party, a stone dock, an attendant and a golden chest. Keep this storage separate from existing private storage.
- [x] Warn players that invited passengers can take items from an opened vault. Keep solo visits private. The attendant says “someone's in the vault” and refuses a switch until everyone is out, then closes the door and reopens it for the selected owner. Verify guest transfers and save/reload.

## Museum, hover car, and dark wand

**Work prompt.** Put the “unknown artifact” beside Arthur's crown in the castle museum. Make the car “break things that it bumps into like the regular car,” with blue essence power, and make the existing dark wand cast through controller aiming.

- [x] Build the lower castle museum and two displays. Give the silver briefcase an unidentified-skeleton plaque. Pick up either relic into inventory, wear the crown, and have the roaming attendant notice an empty stand and place a small black “temporarily removed” label.
- [x] Offer “I borrowed this, but I'd like to give it back” when holding an exhibit, including an equipped crown. The attendant takes it back to its stand, removes the label and resumes rounds. Verify return after save/reload.
- [x] Wearing King Arthur's Crown by the Redwood lake calls the Lady. Grant Excalibur, which fires a blade of light at full health. Verify eligibility, single reward and the full-health attack gate.
- [x] Give the silver briefcase a glowing power symbol and action while the player has blue essence. Unfold a rideable original retro-futuristic hover car, with no wheels, hover bob, blue energy and water reflection. Drive across water and apply the existing destructible-object rules without breaking the car.
- [x] Burn one blue essence every thirty seconds with an engine effect. On the last one, eject the rider and fold the car into a glowing, retrievable case. Over water the rider swims and the case bobs. The later correction removes Timmy and vehicle breakage.
- [x] With the existing dark wand, use the controller aim-and-cast input on an eligible NPC. Show the spoken spell, have the NPC follow and defend the player for sixty seconds, then flee saying “Ah, dark wizards.” Verify through simulated controller aim and cast without text entry.

## Holiday tree doors

**Work prompt.** Put six trees in a circle with circular doors and portals. Make Halloween's exit land “right back to outside the tree entrance,” and Easter “pink and Eastery and yellow and pastel.”

- [x] Place six circular trunk doors around a Redwood floor clearing with angle-dependent sightlines. Connect the four confirmed destinations. The two remaining doors have no specified destination.
- [x] Give Halloween Town a pumpkin door, friendly residents and hostile bats on the outskirts. Return players to the exterior of that tree.
- [x] Give Christmas Town a Christmas-tree door and friendly Santa, original elves and a polar bear.
- [x] Create Thanksgiving's vegetarian tofurkey, gravy, stuffing and turkey costume rewards. Play an existing lo-fi track. Use the chicken rig with turkey tails for named villagers and roaming turkeys. Picking up a named resident gets “put me down, put me down” and preserves their dialogue after release. See PDF p. 12.
- [x] Have villagers ask for help with hostile forest wolves. Wolves drop Thanksgiving wolf pelts. A turkey buys them and has wolf-pelt floor rugs.
- [x] Build the pastel Easter forest with hidden eggs, a humanoid Easter Bunny in costume, a pink bunny costume, and an egg-to-chocolate exchange. Ten eggs buy chess, and twenty eggs buy the handheld console.
- [x] Make the portable isometric chess set fully functional with standard rules, animated pieces, captured-piece areas, three character opponents at distinct difficulty tiers, and an opponent status overlay.
- [x] Support mouse and controller board selection. Highlight legal moves blue and mark a legal move red when the moved piece can be captured. Save on close and resume, start a new game, and allow unlimited undo and redo until a move branches the history.
- [x] The twenty-egg handheld summons the existing in-world console and controllers and launches Wildbound's own 2D platformer. Victory returns participating players to the start place. Pause can return to the lobby. The native test exercised the transition and advanced the original engines to victory.

## Ocean edge, lighthouse, and reindeer

**Work prompt.** Replace the rectangular edge with a “slightly organic” sea perimeter, “void water” with starry ripples and reflections, and a lighthouse overlooking it. The bell reindeer “should walk on the surface of water.”

- [x] Shape the existing ocean perimeter around the islands. Show a lip, mist and splash above reflective starry lower water fading toward the galaxy. Put the same stable shape on the main minimap, with a faint pulse and ripple.
- [x] Splash, ripple and safely return ordinary swimmers or jumpers near their entry. Winged flyers reach a farther bobbing orb boundary and return swimming to the nearest safe upper water.
- [x] Add zone-dependent faint cloud shadows and matching water reflections. Tie density to clear, rainy, and lightning weather.
- [x] Extend the original north-central shoreline into roughly a third of the adjacent ocean with desert terrain. Show the top of a buried pyramid near the center. Verify dry approach and stone collision.
- [x] Put the broken lighthouse and rear dock at the northern drop. Connect machinery and pipes, the keeper's living and work area, and the top beacon with ladders and hatches. The keeper tells of ghost ships that never came to the dock even when the light worked. Verify dark start, repair and separate beacon lighting.
- [x] Near the lighthouse, a Void Elf merchant sells Moonwalker Shoes. Wearing them enables swimming under the main waterfall in void fog, followed by a surface ripple and pop back to upper water at the boundary.
- [x] Moonwalk while grounded with the shoes equipped. Take “eight steps backwards” while facing forward, with harmless descending shards. Pass through walls and rocks, then use the nearest walkable point or the starting point. Pets retain ordinary pathfinding and leash behavior.
- [x] The bell summons a regular-sized, roughly half-scale reindeer that stays close, leaves sparkling hoofprints and avoids combat. Walk it over water without swimming. Verify noncombat and checkpoint restore.
- [x] Grow shared, walkable ice beneath and behind its hooves. Let the platform crack and melt fifteen seconds after departure. Verify a second player can stand on it and swims once it melts.

## The Nothing and the Windows desktop

**Work prompt.** Make a lake-shaped “hole in the program” with a quiet pixel rim and actual desktop below. Desktop Drop items are “promptless” and vanish after three seconds.

- [x] On the small northern island, place the lake-shaped aperture, three subtle layers of edge particles and three nearby NPCs puzzled by the Nothing. Verify real compositor transparency in the existing Electron window.
- [x] A leap makes the explorer pop below the game. Keep the avatar softly visible through the aperture and outlined when occluded. Trees remain opaque as it passes below. Walk out past the edge and back under the game.
- [x] Keep avatars within actual monitor edges. Cross into adjacent monitors and respect gaps, offset origins and display scale. Verify one physical display and simulated additional display geometries.
- [x] Fly with Succubus wings to the separate island in the Nothing. The Childlike Empress grants her Pearl and explains its return action. Use it from normal play and the desktop to return safely.
- [x] Keep normal Drop controls on the desktop. Remove a dropped item's visual after three seconds with a subtle puff and no prompt or message. Preserve quantity and metadata through Field Kit Recovery and a saved-game reload. Keep the Pearl available for the return. See PDF p. 18.

## Optional review and choices

PDF pp. 21–23 distinguish proposals from requested mechanics. These suggestions guide review and do not add quests or controls by themselves.

- **Priority 1** covers a complete playable Redwood loop, an isolated Windows aperture proof, desktop recovery, transactional item movement, shared collision and map boundaries, and recovery from interrupted moving traversal.
- **Priority 2** covers native system reuse, chess legality and worker cancellation, readable spell and ice feedback, controller focus, and measuring the visual workload together.
- **Priority 3** covers optional museum clues, compact holiday rooms, keeping the lighthouse story unresolved, and short character details such as the turkey's rug sign and Easter Bunny's chocolate joke.
- The other two tree doors stay unassigned. Christmas exits back to its tree. Chess costs ten eggs and undo or redo steps by a full player-and-AI turn. The museum has one active copy of each exhibit per expedition. The nearby Nothing island is reachable with Succubus wings. Desktop Escape offers safe recovery if the explorer arrives without the Pearl.
- The treetop mapmaker, a second museum character, and a ghost-ship payoff remain optional proposals. The flying magical bird can be seen in the canopy. Its gameplay role remains open.

## Integration and release

- [x] Compare the original PDF against the transcript. Record the Starfall area correction, the observer count, recoverable desktop drops and the optional recommendations.
- [x] Apply the follow-up visual direction from completed Wildbound tasks to the redwoods, village, and forest floor. Compare the active scene at matched scale with the native foliage and Greyhaven work.
- [x] Complete the Pearlwater follow-up for the squid rig, tentacles, steering, clipping, and foreground layering. Check both hatch sides and the grip and squeeze poses in Electron. Recreate the concept as native pixel assets, with textured deep-water ground and caustics below the actors and glass.
- [x] Make the “fish more pixel art” and use local flocking, obstacle lookahead, and independent schools that scatter around the squid and regroup. Review Sebastian Lague's boids video for steering and avoidance, then verify reef and train clearances in the game.
- [x] Move chess and its AI into a Wildbound popup. Artify the frame, give the Easter set its own board and square colors, and “be viewed in 8 angles of rotation” with selections, move animations, and captures preserved while turning.
- [x] Make Easter a complete pastel biome with at least 30 distinct props, seven animated assets, three animated interactions, and a butterfly. Generate concept art for the new NPCs and recreate them natively. Add atmosphere particles for Easter and Halloween. Give all three Easter buildings enterable interiors and roofs that hide for the player inside.
- [x] Improve the telescope's real-world star accuracy with authoritative catalog data. Add Stockton and its local time zone, follow the local horizon with true angular spacing, and verify known patterns, brightness, and dates. Rebuild the physical telescope prop.
- [x] “Make the forest fill the yellow area” and “make the beach surround the desert” on the annotated map. Blend native desert materials, dunes, beach and forest, with dry access to the buried pyramid.
- [x] Draw the Nothing's rim in pixel art and verify it follows the Windows opening and Empress islet. Add grass and plant detail outside the edge, let terrain visibly break apart in the narrow rim, and draw the Empress at a scale comparable to nearby people.
- [x] Create a grounded chestnut pinto for Greyhaven and an original winged Celestial Steed summoned by the museum's Astral Bridle. Verify visible gaits and silhouettes in all eight directions. Generate a stable concept and rebuild its architecture and yard props in native art.
- [x] Create concept art for a “small but cool” museum and rebuild it with individual alcoves and mounts. Refine King Arthur's Crown both worn and displayed, and verify its borrow, equip, and return loop. Give the house-car-inspired hovercar a retro silhouette with four visible rider seats and separate driver controls.
- [x] Generate concepts for all fourteen selected Christmas Carol visitors before recreating their sprites. Add the Cratchits, narrators, Fozziwig, Belle, Marleys, Scrooge, Fred, and the three spirits throughout Diagon Alley. Preserve the silence of Christmas Yet to Come while making it interactable. Update the five Mystery Inc. lines and branches with distinct original voices, including Scooby’s R sounds.
- [x] Generate a full Easter concept, list seven improvements per zone, and make the return portal clearly visible with a lit threshold and a Redwood plaque. Walk to it and return to the original tree.
- [x] Generate a Halloween Town area map, five walking-camera concepts, and character turnarounds. Recreate the Pumpkin Gate, Lantern Square, Mooncake Row, Bell Chapel, and Batwood using native art. Capture the five playable areas and each character in all eight directions.
- [x] Restore the telescope’s pixel treeline at Stockton’s projected horizon while preserving its celestial coordinates and local clock. Check daytime, nighttime, and panning with the recovered silhouette.
- [x] Add seabed shadows that follow each Pearlwater fish and stay below the foreground. Set the far ocean lip to spill out of view and put a visible drop at the near lip into its own lower Void Water surface. Verify the Moonwalker swimmer enters and exits that tier.
- [x] Add two independent tracks and trains, A for the mainland and B for the northern islands. Build a two-platform Wilds Junction with two ticket vendors. Give Avery Flint and Iona Reed separate conductor menus and have each explain where to switch for a destination on the other line.
- [x] Polish the waterfall where it meets the void. Use shader distortion and colored reflections, a dark galaxy pool, fog beyond it, soft foam, water and waterfall ambience, and visible ripples at the lower-tier landing. Ordinary swimmers return to safe upper water. The Moonwalker Shoes allow entry to the lower pool.
- [x] Give Easter, Halloween, Thanksgiving and Christmas a larger street and building scale. Keep the Easter and Halloween rooms enterable. Build three working Thanksgiving rooms, improve their grounds, and give the turkeys shadows, distinct routines and normal carry and release behavior.
- [x] Update Christmas Town with Wildbound's winter biome tiles, trees, ice and props. Add five snowmen and twelve new visitors from the approved concepts. Buddy and Jovie walk together and sing at four doors on a loop. Keep the original Santa and leave Klaus out per the later direction.
- [x] Add Jack, Sally, Zero, the Mayor, Oogie Boogie, Dr. Finkelstein, Lock, Shock, Barrel and Behemoth to Halloween Town. Give them native sprites, routes and original dialogue. Leave the Harlequin, Clown and Vampire Brother designs out following the rejection of their sheet.
- [x] Improve the Redwood landing, plank and rope layers, ground cover and squirrel silhouette. Document seven improvements and seven visible issues in each of the three baseline scenes. Capture the reworked village, bear and den, and Starfall Staff cast at Redwood Lake.
- [x] Give the fourteen Carol visitors new conversational choices and give Dickens a rounded, uncurling nose in his concept and directional sprite. Make the telescope controls fit compact windows after restoring the treeline.
- [x] Verify existing saves and in-progress source alongside new mechanics. Run focused Node and muted Electron checks across keyboard, simulated controller, local co-op, relevant window sizes, checkpoints and native gameplay art.
- [x] Reserve 1.2.214, package the Electron desktop game, verify the executable and manifest, and match 2,315 runtime files to the checkout.
- [x] Create and resolve a numbered Desktop shortcut using `Play Wildbound.cmd`, pinned to the tested normal-profile build. Build 1.2.214 uses modified source based on `a5537f3d36015b49f44f3073354d6e1d1329f98f`.
