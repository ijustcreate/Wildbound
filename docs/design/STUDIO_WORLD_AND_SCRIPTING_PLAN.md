# Wildbound Studio | Universal world editing and gameplay scripting

**Implementation plan · 12 December 2026 · Proposed desktop-first architecture**

## 1. The decision

Build **one world editor and one gameplay runtime**. A designer should be able to click a door in the running game, inspect its destination, change what opens it, test both sides and submit the room with all its dependencies. The visual trigger editor and a text scripting language should operate on the same objects and obey the same gameplay rules.

**Start with a working crossing in the real game.** Port Lanterns at Dusk out of its dedicated training simulation. Put the keeper and lanterns in a streamed forest, connect an interior, open a gate when the trail is lit and award a real item in a disposable test save. Duplicate the crossing into a second forest. Neither copy should affect the other. Make that work across a restart and a clean reviewer installation before expanding the palette.

This sequence proves the hardest shared problems early. The player can leave the region, objects can disappear from memory, a designer can move or rename them, and a quest can still be waiting for those same objects when the player returns.

### What the two promises mean

| Promise | What an author should be able to do | Where engineering still enters |
|---|---|---|
| Universal world editing | Inspect any visible scene element and its owner. Create, reuse, move, replace or suppress supported objects. Edit terrain, layouts, layers, connections and rules across world types. | New rendering techniques, physics primitives and scene families need native support. Every unsupported target must say what owns it and which operation is missing. |
| Arbitrary gameplay scripting | Invent mechanics using state, math, functions, collections, loops, events, timers, spatial queries and game actions. Use visual rules for common cases and text for custom algorithms. | A script can combine any exposed gameplay operation. An engine feature with no exposed operation needs a reviewed extension. Projects cannot execute desktop or operating-system code. |

**Definition of ready.** A content team can make a quest, a room puzzle and a custom encounter without changing Wildbound source. Each project survives export, clean import, load, save, revision and rollback. A new member can see why a rule did or did not fire. Coverage is reported per world family and operation, so a working forest does not imply a working railway.

## 2. Why the pilot must change

The [team proposal](WILDBOUND_STUDIO_TEAM_PROPOSAL.md), [capability audit](STUDIO_CAPABILITY_AUDIT_2026-12-12.md) and [pilot handoff](../history/2026-12-12-studio-projects.md) describe the starting point. These are the source constraints that determine the implementation order.

| Current behavior | Risk | First engineering change |
|---|---|---|
| [Training project](../../src/studio-project.mjs) has keeper and lantern records, a quest-specific state machine and simulated tokens. [Clearing](../../src/studio-clearing.mjs) has dedicated movement and collision. | The lesson can pass while the same interaction fails in a real expedition. | Keep the v1 reader and regression fixture. Add a converter and run converted scenes through normal gameplay in an isolated session. |
| [Scene lookup](../../src/world-authoring.mjs#L47) collects matching environments. [World creation](../../src/world-instances.mjs#L20) takes ecology from the first match. | Two forests can share props while using unintended wildlife. | Add explicit project, level and scene selection to lookup, generation, ecology, shadows and restore. Preserve old lookup for unconverted worlds. |
| [Scene prop IDs](../../src/world-authoring-runtime.mjs#L11) include the array index. [Streaming](../../src/boundless-world.mjs) reconstructs regions. | Reordering a list can redirect a reference. Unloading a region can erase a pending interaction. | Persist authored IDs at creation, resolve references independently of loaded objects and index each object's owning region. |
| [Live Edit](../../src/live-edit-state.mjs) saves five categories of profile overrides. The [workbench](../../src/live-edit-workbench.mjs) already supports grouped placement and reversal. | Personal changes can be confused with shared content. | Reuse the interaction tools. Add a project edit destination and an explicit, reviewed copy operation from personal edits. |
| [Event chains](../../src/core.mjs#L1422) dispatch messages and loot using list positions. | Complex objectives require custom handlers. Reordering can change what has already run. | Translate supported chains into rules with stable IDs. Preserve their actual drop behavior. |
| [World snapshots](../../src/world-instances.mjs#L50) reconstruct terrain and scenery from seed and changes. [Session storage](../../src/session.mjs) handles runtime state. | Copying loaded objects into a project can duplicate actors, harvested plants or loot. | Keep authored content and play state separate. Persist only the latter in a versioned runtime section tied to an exact project revision. |

## 3. The editor a contributor should see

```text
Project ▸ Greywake ▸ North crossing       Draft 12    Undo    Check    Test here
World    Objects    Terrain    Paths    Triggers    Scripts    Tests    Review

OUTLINER            PLAYABLE VIEWPORT                        INSPECTOR
Forest A            [Art] [Collision] [Routes] [Signals]     Gate · East
  Crossing                                                  Instance override
    Keeper           ① ─── ② ─── ③                           Based on Timber gate
    Trail × 3               │                               Opens into Storehouse
    East gate  ◀─────────────┘                               Used by 2 rules
    Arrival point                                           [Edit rule] [Find uses]
Storehouse          Layer · Ground     Region · 0,−1         [Reset] [Make unique]

Problems 1    Changes 6    Event trace    Variables    Test results    Review pins
Gate arrival overlaps a shelf in Storehouse                  [Show both ends]
```

### Daily workflow

1. **Open an assignment.** Load the approved revision and highlight editable bounds. Let contributors view neighboring areas without changing them accidentally. Offer a scratch project for experiments.
2. **Select in context.** Click the rendered object, cycle overlapping hits or search by name, tag or ID. Use the same camera transform for selection, dragging and numeric placement. Provide an object tree and numeric controls for keyboard users.
3. **See ownership.** The inspector identifies the source as a placed object, generated candidate, prefab child, profile override, transient actor or renderer detail. Show which properties are inherited, overridden or runtime-only. Offer **Select owner** for details painted into a larger sprite.
4. **Edit at a clear scope.** Default to this instance. Editing a template previews every affected instance and highlights conflicting overrides. Making a copy independent preserves its current appearance. Show the changed records before applying.
5. **Connect gameplay.** Drag an object from the map into a trigger or script argument. Click the reference to return to its map location, including an unloaded room. Show incoming references before delete, replace or transfer.
6. **Play and inspect.** Choose a spawn, selected point, saved test state or full launch. Return to the same camera, selection and undo position. Promote a deliberate placement change from playtest only after reviewing it.
7. **Submit.** Show visual differences, logic differences, changed dependencies, test results and expected save impact. The reviewer opens that exact revision and can reproduce a failure from a pinned test case.

On a compact display, keep the map available while the library and inspector alternate in one dock. In split-screen testing, choose a player view explicitly. Give brushes, drag groups, prefab placement and connection edits one undo entry each. Escape cancels the current gesture before it exits the editor.

## 4. Universal world editing

### 4.1 A shared identity and coordinate model

| Record | Required information | Rule |
|---|---|---|
| Project revision | Project ID, revision ID, parent, format, compatible build range, enabled modules and dependency hashes | Submitted revisions are immutable. Editable drafts point at a base. |
| Level | ID, generator and version, seed policy, ecology, streaming grid, default spawn | Terrain type chooses a generator. Level ID chooses authored content. |
| Scene or interior | ID, parent level, local frame, bounds, floor, entry anchors, streaming policy | An interior owns its coordinates. A doorway links anchors across frames. |
| Template | ID, version, art reference, components, defaults, overridable fields | Updating a shared template previews consumers. Projects pin the adopted version. |
| Instance | Permanent ID, template reference, parent, local transform, overrides, tags | Moving across chunks, renaming and sorting preserve the ID. Duplication allocates a fresh ID. |
| Generated candidate | Generator version, seed, original region, generation key and original fingerprint | Suppression or replacement attaches to the source key. Never recalculate identity from the moved position. |
| Runtime entity | World-instance ID, authored ID or spawn ID, lifetime and current state | Multiple runs of the same project never share quest flags by accident. |
| Connection | Source and destination IDs, named anchors, allowed direction, requirements, fallback | Validate both ends, return travel, floor and clearance before play. |

**Transformation rule.** Store positions in their owning frame. Convert to world coordinates through the parent chain and to pixels through the active camera. Keep elevation, draw order and walkable floor distinct. Use the existing region size from [world simulation](../../src/world-simulation.mjs) where applicable. Test negative coordinates, chunk edges, nested interiors and moving vehicles. Reject circular parent links.

**Generated content has three edit modes.** Modify a generation rule for future candidates, override one candidate, or convert a candidate to an authored instance and suppress its generated original. Converting preserves references through an explicit alias. A generator upgrade produces a reconciliation report. Ambiguous or missing matches require a decision, never a nearest-object guess.

### 4.2 One editing contract for each scene family

Create a registry of adapters. An adapter is the small piece of code that reads a native scene and applies an edit through its owning game system. It declares supported operations per object type. Keep existing specialist renderers and physics.

| Operation | Adapter responsibility |
|---|---|
| Discover and inspect | Return stable handles, owner, bounds, pivot, available fields, supported actions and reasons for unavailable edits. Include nonvisual records through overlays. |
| Plan a change | Produce before/after records and the list of affected entities, chunks, lights, routes, destinations and cached geometry. Make no lasting mutation. |
| Validate | Check type, project scope, references, geometry, clearance, reachability and dependencies. Separate errors from warnings. |
| Apply or undo | Update the owning records together. Refresh collision, interaction, shadows, navigation, minimap and draw order as applicable. Reverse the whole operation on failure. |
| Save and reload | Write authored differences to the project, then reconstruct them from the same base. Compare results after unload and re-entry. |
| Expose to logic | Publish allowed events, queries and actions with typed inputs and explicit errors. Scripts use these same runtime operations. |

**Example.** Moving a building across a region boundary updates the exterior footprint, entrance trigger, sign, attached light, resident approach and spatial index. The interior remains in its local frame. Its return anchor follows the door. If one destination is invalid, show the issue and keep the entire building at its previous location. Undo must restore the original region index as well as the image.

### 4.3 Coverage and conversion order

Track each row separately for inspect, create, transform, duplicate, remove or suppress, connect, script, save, reload and export. Mark a cell **verified** only with a fixture and a passing native test. Use **read-only**, **unsupported** or **not applicable** elsewhere.

| Wave | Authoring tools | Hard acceptance case |
|---|---|---|
| A · Streamed forest | Props, actors, lights, interaction radius, collision, groups, spawn anchors, one linked room | Two forests share coordinates. Only one changes. A moved gate retains its rule after both chunks unload. |
| B · Houses and interiors | Walls, doors, floors, stairs, seats, storage, surfaces, roofs, lighting and arrival points | Move a furnished room, enter from outside, sit, use storage and exit at the revised anchor. |
| C · Terrain and ecology | Material brushes, water depth, elevation, slopes, paths, bridges, vegetation, biome masks and spawn tables | Paint a river through a chunk boundary, bridge it and verify movement, water behavior, pathfinding and map display on both sides. |
| D · Wilds and settlements | Generated landmarks, towns, vendors, daily routes, encounters, travel nodes and local weather | Relocate a market and demonstrate vendor inventory, resident arrival, map marker and quest access after a day change. |
| E · Special spaces | Railway cars, ships, castle floors, dungeons, portals, expedition layers and arena rooms | Attach an interaction to a moving ship, enter its room, restore a checkpoint and return to the correct deck. |

**Brush design.** Separate appearance from physical meaning. Gravel paint need not change collision. A water brush previews depth, traversal and bank changes. A bridge creates a deck over water so removing it reveals the original surface. Store changed cells by chunk with border checks and reversible strokes. Rebuild only affected regions. Offer seeded scatter with density, exclusion distance, slope and habitat filters, plus a preview of additions and removals.

**Reusable locations.** A prefab is a versioned group of objects, internal links and optional rules. Mark external inputs such as destination, quest giver, permitted faction or reward. Placement remaps internal IDs, asks for missing external inputs and creates a local state scope. Updating a prefab shows inherited changes separately from local overrides. Test two copies of the same puzzle beside each other. Solving one must leave the other untouched.

## 5. Arbitrary gameplay scripting

### 5.1 Three authoring surfaces, one execution model

| Surface | Best use | Example |
|---|---|---|
| Guided recipe | First assignment and common patterns | Light every member of a group, return to an NPC, receive one reward. |
| Visual rules | Designers building branching behavior | When a storm begins, if the bridge is occupied, warn the party, wait for evacuation and raise the bridge. |
| Text modules | Authors defining reusable algorithms and state machines | Score candidate spawn locations by cover, distance and recent use. Choose a weighted encounter for the current party. |

A recipe generates ordinary editable rules. The rule editor offers **When**, **If**, **Do**, **Otherwise** and **On failure**, with nested conditions and named subroutines. Each row has an ID for debugging and reviews. The map picker supplies references of the correct type. Where possible show a plain-language preview, such as “Once per player, after all three lights are on.”

**Avoid promising perfect visual round trips.** Visual rules store structured data. Their generated text is readable and can be extracted into an independently editable function. Handwritten functions expose typed input and output sockets and appear as one callable block. Preserve handwritten text, comments and formatting. Never regenerate a handwritten module from a graph.

### 5.2 Language and execution choice

Start with a typed rule format and a small deterministic interpreter. Before committing to a text language, implement the same three sample scripts in a constrained, embeddable language runtime and in a thin text front end for the rule interpreter. Prefer the shared interpreter if it can support functions, collections, diagnostics and interruptible execution with acceptable development cost. If an embedded language wins, make visual rules compile to the same versioned execution target and retain the same host interface. Ship one runtime.

Make the decision with a short prototype. Measure cold load, per-event overhead, memory under repeated reloads, loop interruption, source-level error location, saved-timer restoration and replay equality. Use the gate puzzle, encounter director and reusable merchant as fixtures. Reject a candidate that cannot stop a runaway function without hanging the renderer or cannot restore scheduled work without serializing an entire language stack.

**Required author features**

- Booleans, bounded numbers, strings, enums, vectors, durations, records, optional values and typed references such as Door, Actor, Item, Region and Group of Lanterns.
- Lists, sets and maps with defined iteration order. Arithmetic, comparisons, pattern matching, conditionals, loops, functions, return values, reusable modules, local variables and declared persistent variables.
- Named events, validated custom payloads, subscriptions, timers, cancellation, seeded random streams and spatial queries. Offer path distance, proximity, line of sight and region membership where the native adapter supports them.
- Named states with entry, exit and transition actions. Support parallel objectives, choices, failure, reset, retry, timeouts and cooldowns.
- Explicit result values for actions that can fail. Distinguish missing, unloaded, busy, invalid destination, inventory full and unsupported operation. Let designers choose the response for each expected failure.

An author can compute a novel mechanic with these tools. A giant list of prebuilt quest types alone would not meet the goal. At the same time, a project gets no direct access to Electron, the DOM, desktop files, networking, arbitrary imports, host JavaScript, raw game objects or unrestricted clocks. Native extensions go through the normal source review and build path.

### 5.3 What authors can ask the game to do

| Module | Events and queries | Actions |
|---|---|---|
| World | Enter or leave area, region available, time, weather, terrain, nearby tags | Set object state, request travel, open a door, change a light, apply a scoped weather override |
| Characters | Interact, dialogue choice, route arrival, health threshold, faction standing | Speak, offer choices, follow a route, set a goal, change disposition |
| Encounters | Spawn, defeat, group cleared, phase changed, party size | Spawn a validated group, change phase, choose targets, start or end an encounter |
| Inventory and economy | Quantity, capacity, vendor stock, purchase outcome | Reserve, grant, consume, exchange and restock through the existing inventory rules |
| Quest and progression | Objective state, discovered location, flag, prerequisite | Start, advance, fail, reset, unlock and claim a reward |
| Presentation | View owner, visible actor, sequence completion | Show a message, play an approved sound or effect, focus a camera, restore player control |
| Custom systems | Declared module events and typed inputs | Call a reusable function, emit an event, schedule or cancel named work |

Start with the operations needed by the crossing. Publish an in-editor reference generated from the module declarations. Each operation lists its arguments, return values, supported worlds, state ownership, failure modes, cost and a runnable example. Unsupported references should fail validation at the authoring site.

### 5.4 Worked example — The storm crossing

**Design.** A storm shuts a gate. Three lamps restore power for 30 seconds. Each player who crosses can collect a token once. The gate cannot close on an actor. The entire crossing can be placed twice.

The prefab requires a keeper, a gate, a lamp group, a safety zone, a far-side trigger and an item. Power and the timer belong to the crossing. Token claims belong to each player and quest run. The following is proposed pseudocode, not a language available in the current build.

```text
state crossing.lit = Set<Lantern>()
state crossing.powered = false

on Interact(player, lamp in Trail):
    if crossing.powered or crossing.lit.contains(lamp): return
    crossing.lit.add(lamp)
    lamp.setLit(true)
    if crossing.lit.count == Trail.count:
        gate.open()
        crossing.powered = true
        schedule("powerOff", after = 30 seconds, replace = true)

on Timer("powerOff"):
    if safetyZone.hasActors():
        schedule("powerOff", after = 1 second, replace = true)
        return
    gate.close()
    for lamp in Trail: lamp.setLit(false)
    crossing.lit.clear()
    crossing.powered = false

on Enter(player, farSide) when crossing.powered:
    result = awardOnce(player, questRun, self, "crossing", token, 1)
    if result == InventoryFull:
        show(player, "Make room and speak to the keeper.")
        markClaimPending(player, questRun, self, "crossing")

on Interact(player, keeper) when claimPending(player, questRun, self, "crossing"):
    retryPendingClaim(player, questRun, self, "crossing")
```

**Authoring test.** A non-programmer builds this in visual rules. A technical designer then replaces the fixed duration with a function of storm strength, party size and difficulty. The same test cases run against both versions, with the function configured to return 30 seconds for the baseline.

**Proof of generality.** Build two more mechanics without new engine handlers. A merchant computes stock and discounts from persistent regional supply and player reputation. An encounter director ranks safe spawn points, avoids the previous two waves, allocates a threat budget and ends when its objective is met. If either requires adding a merchant-specific or encounter-specific branch to the interpreter, identify the missing general operation before expanding production.

## 6. Runtime rules that keep worlds playable

### A simulation tick

1. The authoritative game collects input and native events. Assign simulation tick, sequence, source and payload. Deliver in documented order. Sort ties using stable IDs.
2. Dispatch only to registered listeners for that event and world scope. Evaluate conditions against a consistent state view. Each handler sees its own proposed changes.
3. Record typed commands and state changes. Validate required resources, target versions, permissions and placement. Resolve conflicts in deterministic order. If two players take the last item, one succeeds and the other receives a defined failure.
4. Commit the accepted operation together with its state updates. Enqueue resulting gameplay events for the next tick to avoid recursive cascades. Send presentation effects only after commit.
5. Save committed state at checkpoints and replicate accepted changes to clients. The trace connects event, rule, command, result and resulting event.

**Failure and budget policy.** Instrument instructions, memory, query results, timers, event depth and command counts per module and per world. Require explicit yield points for long jobs. A runaway handler loses its uncommitted changes and produces a diagnostic with the responsible rule and object. Throttle repeated failures and suspend the offending module while keeping the editor responsive. A script failure must release camera or input locks. Set production limits from measurements on representative scenes. Use simulation work counts for deterministic scheduling and elapsed time for diagnostics.

### State ownership and persistence

| Scope | Example | Lifetime |
|---|---|---|
| Handler | Nearby object list | Ends with the invocation. Cannot be saved as a live pointer. |
| Encounter | Current wave, active enemies | Ends on encounter reset or completion, survives supported mid-encounter checkpoints. |
| Instance or prefab | Gate state, lamp set | Persists across streaming and restart within this world. |
| Level or world | Regional supply, storm stage | Bound to the world ID and content revision. |
| Party | Shared escort progress | Explicit party identity and rules for late joins, splits and departures. |
| Player | Personal dialogue, claim status | Bound to the persistent character and quest run, independent of controller slot. |
| Presentation | Camera focus, temporary highlight | Local to the affected viewport. Clean up on interruption. |

Store module schema version, stable state keys, pending claims, timer IDs, due simulation ticks, named continuations, random-stream state and last committed sequence. Use explicit checkpoints at waits. Forbid the persistence of raw engine references or interpreter stacks.

**Streaming.** The location index knows where an unloaded target belongs. Reading an unloaded actor's live position returns Unloaded. A durable state change such as unlocking a gate can update the stored state and apply on materialization. An action needing a live actor must explicitly defer, request a bounded load or fail. Do not auto-load the whole map to answer a query. Region re-entry must not register listeners twice.

**Time.** Use simulation time by default. Make offline progression opt-in per timer class. When many timers expire while away, choose run once, coalesce or skip explicitly. Bound catch-up work. Pause isolated playtests without advancing the production world.

**Rewards and crashes.** Key each claim by world, quest run, recipient, source instance and action ID. Save inventory change and claim together when they share storage. Across stores, use a durable pending record and an idempotent inventory operation keyed by that claim. On recovery, reconcile before retrying. Test interruption before delivery, after delivery and before acknowledgement. Full inventory leaves a claim recoverable even after the gate closes.

**Multiplayer.** Retain host authority. Clients send interaction intent and receive results. Compare project revision and runtime compatibility before joining. Never run the same reward logic independently on two clients. Test simultaneous interaction, disconnect, reconnect, late join, split-screen visibility and host save/restore. Until this passes, clearly restrict new scripted projects to local testing.

### Debugger and creator feedback

Show a filterable event history with the actor, object, state before and after, failed condition, timer deadline and cost. Clicking a row opens the exact visual block or source range. Provide breakpoints, step, pause, watch expressions, event injection and reset in isolated tests. Let the author capture a reproducible case containing seed, starting fixture, project revision and inputs. Exclude personal saves.

The most valuable message is specific. For example, “Gate stayed closed because East lamp belongs to Crossing B. Select the lamp or change the Trail group.” Offer navigation and a preview of the fix. Avoid silently repairing references.

## 7. Project storage, review and migration

Use editable records for authors and a compiled, immutable package for testing and release. Hold drafts in a dedicated workspace. Reserve browser storage for preferences and recovery pointers once projects outgrow the pilot. Keep the current profile data intact.

```text
project.json                 identity, base revision, dependencies, build compatibility
levels/<id>/level.json       generation, seed policy, ecology, entrances
levels/<id>/regions/         chunk-owned placement records and terrain patches
interiors/<id>/              local geometry, floors and anchors
templates/                   component defaults, prefabs and public inputs
rules/                       visual rule data and stable node IDs
scripts/                     handwritten modules and public signatures
assets/                      owned source files and attribution
tests/                       isolated starting states, input sequences, expected results
```

The build derives a dependency graph, spatial index, validated command tables, script instructions and source maps. Rebuild only affected dependencies during editing. Production receives the approved package and a compatibility manifest. Never ship draft history, local file paths, review conversations or player data as gameplay content.

### Migration sequence

1. **Snapshot and inventory.** Record the exact base revision and generator versions. Export a copy of the original. List current IDs, links, unsupported features and expected changes before conversion.
2. **Convert into a new project.** Map v1 keeper, lanterns, Trail membership, sequence, colors, text, reward quantity and review targets. Preserve stable IDs. Require the author to bind a simulated token to a real catalog item before production play. Keep existing training progress in its original sandbox.
3. **Adapt legacy worlds by opt-in.** Capture the old environment lookup and index-to-object mapping before reordering anything. Give index-based records permanent IDs once and store aliases. Where two levels currently overlap, show a preview and ask the author which placements belong to each. Leave ambiguous links unresolved.
4. **Translate supported event chains.** Retain start, delay and clear semantics and any exceptions. A ground drop remains a ground drop. Mark specialized unsupported behavior as native and read-only. Never run both old and new handlers for the same event.
5. **Compare and promote.** Replay baseline fixtures on old and new revisions. Check placements, collision, dialogue, outcomes and rewards. Promote only after review. Keep the approved previous package and its compatible save checkpoint.

**Revision policy.** Presentation-only changes and moves retain identity. Changes to active objectives, reward definitions, timers or state types require a declared migration or a pinned old revision. For a quest already two-thirds complete, adding a fourth lamp must offer a deliberate policy such as keeping the original required set for existing runs. A completed claim never reopens because text, order or geometry changed.

**Collaboration.** Merge disjoint fields by stable ID against a common base. Show both edits for the same property. Treat deleting an object while another author edits its script as a conflict. For terrain, compare changed cells and show overlapping strokes. For binary assets, preview variants. Use ownership hints before simultaneous editing. Start with reviewed package exchange, then add shared synchronization after merge and recovery are reliable.

**Release and rollback.** Validate package contents and dependency hashes before activation. Stage the package separately and switch only after successful validation. A failed update keeps the prior revision available. Restoring an older package requires a compatible checkpoint or reverse migration. Never overwrite a newer save with older state automatically. Separate author, reviewer and release authority. The current pilot's approval label alone does not authorize publication.

## 8. Build sequence and ownership

Each phase ends with a playable demonstration. The suggested roles can be combined. Dates depend on team availability and the results of the first two technical investigations.

| Phase | Primary owners | Depends on | Deliverable and exit test |
|---|---|---|---|
| 0 · Baselines | Gameplay engineer, QA, designer | Current pilot | Capture the existing lantern run, two overlapping forests, a linked room, a moving vehicle and an interrupted reward. Record save hashes and performance baselines. Produce the first coverage matrix. |
| 1 · Identity and isolation | World and persistence engineers | 0 | Project revisions, stable references, level lookup, disposable gameplay session and one-way pilot importer. Reorder objects, restart, then verify every link and unchanged personal data. |
| 2A · Native editing | Tools and world engineers | 1 | One streamed clearing, native selection, linked room, gate, collision, movement across chunk boundaries, undo and prefab duplication. Play through both copies after reload. |
| 2B · Rule execution | Gameplay and tools engineers | 1 | Typed event and command registry, state scopes, scheduling, trace, budget enforcement and the language prototype decision. Replay the same inputs twice and compare outcomes. |
| 3 · Joined workflow | Quest designer, gameplay engineer, QA | 2A and 2B | Complete the storm crossing with visual rules in the actual game. Demonstrate a full inventory retry, a region unload and a reviewer edit without resetting accrued progress. |
| 4 · Programmable content | Runtime engineer, technical designer | 3 | Text functions, modules, debugger, source maps, custom events and automated fixtures. Build the merchant and encounter director without new case-specific code. |
| 5 · Expand world coverage | World, art and content leads | 3, with 4 for new mechanics | Convert waves B–E one family at a time. Publish the verified operation matrix, performance results and remaining native-only cases for each wave. |
| 6 · Team release | Tools, persistence, multiplayer and QA | 4 plus coverage of the intended release area | Clean-machine install, conflicts, migration, rollback, host authority and onboarding exercise. Enable only the tested world families and play modes. |

**Parallel work.** After identity is fixed, map editing and rule execution can progress independently against the same sample scene and mock command contracts. Begin clean-import and save-recovery tests in Phase 1. Add multiplayer event ownership to the data design immediately, even though network release comes later. Defer real-time co-editing, wholesale conversion of every named story and a second browser authoring interface.

### First engineering backlog, in dependency order

| ID | Work item | Likely starting points | Done when |
|---|---|---|---|
| F01 | Freeze regression fixtures and build the coverage worksheet | [Pilot tests](../../tests/studio-projects.test.mjs), [Electron harness](../../scripts/verify-studio-projects.cjs) | Existing behavior can be replayed without loading personal profiles. |
| F02 | Define project manifest, stable references and validation errors | [Training model](../../src/studio-project.mjs), [pack store](../../pack-store.cjs) | Unknown types, broken links, duplicate IDs and incompatible versions produce precise errors before activation. |
| F03 | Separate level identity from generator selection | [World design](../../src/world-authoring.mjs), [instances](../../src/world-instances.mjs), [authored props](../../src/world-authoring-runtime.mjs) | Two identical forest coordinates remain isolated across creation, shadow lookup and restore. |
| F04 | Index objects by owner, generation key and stable ID | [Streaming](../../src/boundless-world.mjs), [placement](../../src/live-edit-placement.mjs) | Reordering, renaming and moving a prop preserve its reference. Deleted procedural objects stay suppressed. |
| F05 | Launch a disposable native game with separate storage | [Application](../../app.mjs), [projects UI](../../src/studio-projects.mjs), [session](../../src/session.mjs) | A real pickup, quit, crash and restart leave the normal profile, shared rigs and unrelated drafts unchanged. |
| F06 | Convert the training project on a copy | [Pilot model](../../src/studio-project.mjs), [NPC schema](../../src/npc-quest-data.mjs) | Imported visual settings and order match, pinned notes still resolve and an unbound reward is reported. |
| F07 | Build the first native edit adapter and reversible transaction | [Editor](../../src/live-editor.mjs), [workbench](../../src/live-edit-workbench.mjs) | Moving the gate updates collision, interaction, linked light and return point. A failed operation and Undo both restore the previous scene. |
| F08 | Define event envelopes, typed actions, state, trace and runtime limits | [Existing chains](../../src/core.mjs#L1422), [world runtime](../../src/world-runtime.mjs) | Run lamp interaction, timer and claim tests without rendering. Duplicate delivery and runaway rules are contained. |
| F09 | Add the rule inspector, map picker and test-state browser | [Designer](../../src/designer.mjs), [project workspace](../../src/studio-projects.mjs) | A designer connects the crossing from the map, changes a condition and identifies a failed rule without inspecting JSON. |
| F10 | Export, review, revise and recover the crossing | [Project verification](../../scripts/verify-studio-projects.cjs), [world save](../../src/world-instances.mjs#L50) | A clean reviewer moves a lamp and changes one line. The author sees exactly those differences, resumes partial progress and can restore the prior revision. |

### Suggested new code boundaries

Keep the existing editor shell and adapters thin. The following are proposed directories, not existing implementations.

- **src/studio/project/** owns format validation, manifests, references, dependency analysis, revisions, import and migration.
- **src/studio/world/** owns selection, inspector metadata, edit transactions, prefabs, brush tools and scene adapters.
- **src/gameplay/logic/** owns types, language front ends, compiled instructions, execution, timers and state. Keep it runnable without a DOM.
- **src/gameplay/bindings/** connects events, queries and commands to the actual game. No UI code here.
- **src/studio/logic/** owns rule editing, source editing, watches, test fixtures and traces. It must call the same compiler as production.
- **tests/fixtures/studio/** holds small projects and expected outcomes. Keep generated packages and personal saves out of source control.

## 9. Verification and release gates

| Area | Required evidence |
|---|---|
| Editing | Native pointer and keyboard checks at normal and compact sizes. Move, undo, redo, cancel and reload. Verify actual collision and interaction at both old and new positions. |
| World identity | Duplicate a prefab, cross a chunk boundary, change a generator version, unload a room, restore and inspect both copies. No stale links, duplicate spawns or lost suppressions. |
| Logic | Type errors identify a node or source span. Replay tests compare event order, state, random choices and committed outcomes. Cover recursion, endless loops, event storms, invalid targets and cancellation. |
| Recovery | Interrupt installation and reward delivery at every durable boundary. Verify recovery, one successful grant, a preserved original package and a usable checkpoint. |
| Performance | Compare editor closed, open, actively painting and playing scripted content. Use the same seed, camera, build, population and machine. Record median and p95 frame time, simulation and render cost, memory, touched chunks, script time and queue backlog. |
| Team handoff | A different machine with a compatible build imports only the submitted package, runs the fixture, comments, returns a revision and rolls back. Repeat in a clean profile before claiming portability. |
| Author experience | Two newcomers independently complete the assignment. Record time to first play, first submission, review and every intervention. Reuse the proposed 10, 90 and 5 minute targets from the team proposal. They are goals, not measured results. |

**Initial performance targets to validate.** At a 60 Hz target, a frame has approximately 16.7 ms. Start by reserving at most 1 ms p95 for gameplay scripts in the normal test scene, and aim for under 5% p95 regression with the editor closed against the same unmodified fixture. Measure a busy station, a dense combat scene and two active crossings as well as a quiet forest. Calibrate budgets from actual hardware. Do not accept an average that hides a long stall, a growing event backlog or dropped rewards.

Run automated Electron tests muted before loading the game. Report physical hardware and co-op testing separately. Verify the numbered desktop build and launcher when packaging a release. Source tests alone do not establish packaged behavior.

## 10. What to authorize first

Fund Phases 0 and 1 as the first work package. Require a demonstration using two independently authored forest levels, the same coordinates and different ecology. Use a test fixture to place a lamp in one, link it to a gate, reorder the objects, move the lamp across a region boundary and restart. Verify the link, the other forest and the original player profile. At this stage a test harness can make the edits and inspect the link as data. Its execution belongs to Phases 2 and 3.

Once that succeeds, build the native editing tools and rule runtime together around the storm crossing. The strongest sign of success will be a designer inventing the next mechanic, diagnosing it in Studio and handing it to another member without asking an engineer to edit a game file.
