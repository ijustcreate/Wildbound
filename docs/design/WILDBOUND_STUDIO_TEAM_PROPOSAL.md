# Wildbound Studio | Bringing new content creators onto the team

**Proposal for the Wildbound team · 12 December 2026 · Desktop first**

## The decision

Build a project workspace around the existing Studio tools. Start with one complete assignment that a new designer can finish, play and submit on day one. Keep the game running in Electron so authors see the same camera, collisions, interactions and character animations that players see.

**The first milestone is a quest that changes hands successfully.** A new member should be able to open an assigned area, build a short quest, play it from the map, hand it to a teammate, receive a correction and submit a revision. The reviewer should need only the matching game build and the submitted project. Neither person should have to edit source files, hand-write JSON, copy a profile or ask a programmer to connect the pieces.

Approve a pilot with one content designer, one tools engineer and one reviewer. Invite an artist to test replacing one visual independently. These are responsibilities that a small team can combine. Defer simultaneous online editing and a full conversion of the existing world until the pilot works.

### Why start here?

The [Studio audit](STUDIO_CAPABILITY_AUDIT_2026-12-12.md) found 18 tabs with useful specialists behind them. A designer can duplicate a creature and add it to an encounter. The standard Keeper quest still accepts only three defeat targets. An artist can build a prop, but applying the artwork is limited to five registered targets. A designer can save a scene, yet the next person may lack the same local overrides.

Those gaps show up at the boundaries between tools. The first release should make a small set of content travel together from draft to gameplay to review. Expand that set after a teammate successfully uses it.

## 1. What opening Studio should feel like

Take the familiar world-editor pattern of a map, object catalog, property inspector, trigger editor and **Test Here** button. Make the assignment the starting point.

**Home** shows My assignments, Continue draft, Learn Studio and Browse examples. Every assignment includes its owner, reviewer, approved area, starting revision, expected player experience and completion checklist. A newcomer can open a working example, play it, then inspect how it was built.

### Example workspace

```text
Wildbound Studio    Lanterns at Dusk    Draft 3    Saved locally
[Undo] [Redo]     [Test Here] [Test from Start] [Check] [Submit]

LIBRARY             MAP · Heartwood clearing       INSPECTOR
Search objects      [Ground] [Props] [Actors]      Lantern 02
Favorites           [Routes] [Triggers] [Light]    Based on Trail lantern
                                                     Edit this copy
▾ My assignment         Keeper                       Edit shared template
  Quest giver             ○ ─ ─ ─ ①                 Used in 3 places
  Trail lantern                     ②               Starts unlit
  Reward token               ③                      On interact → Light
  Return marker         Spawn ▷                     Show linked quest

[Quest steps] [Triggers] [Problems 1] [Changes 4] [Review notes]
Warning · Lantern 02 overlaps the return path     [Locate] [Fix]
```

The center stays on the playable scene. Double-click a warning to focus the object. Select a quest step to highlight every participant. Select a prop to see which quests use it. Press Escape during a test to return to the same selection, camera and undo history.

The existing rig, particle, house and animation editors open from **Edit asset**. On return, Studio restores the original task. Keep all specialist tabs accessible from a Tools menu so experienced members can continue their current work.

### Five actions a newcomer should understand immediately

| Action | What it changes |
|---|---|
| Place | Creates one instance connected to a reusable template. |
| Edit this copy | Stores only the changed fields on that instance. A reset arrow restores inheritance. |
| Edit template | Shows affected placements and projects before creating a shared change for review. |
| Make independent | Creates a new template ID from the current appearance and behavior. Other instances keep their original link. |
| Test here | Starts an isolated play session at the selected point. Test rewards and progression disappear when the author resets it. |

Show a persistent scope label such as **This lantern**, **All 3 lanterns in this quest** or **Shared across 12 scenes**. Offer a before-and-after preview for changes affecting other assignments.

## 2. First assignment — Lanterns at Dusk

**Player brief.** A keeper at a woodland crossing needs help lighting three trail lanterns before travelers arrive. Light them in any order, then return for a token. The crossing should be readable from the starting camera without an explanation from the designer.

**What the lead provides.** A small isolated Heartwood training scene, a named starting point, one existing NPC rig, a lantern with lit and unlit states, a token icon, a short style guide and a completed example in a separate read-only project. These are proposed starter resources.

**What the new member owns.** Placement, the keeper’s name and dialogue, the trail arrangement, the quest’s start and completion conditions, feedback, reward quantity and a short test note. The assignment deliberately uses existing art so the first lesson stays focused on authoring.

| Step | The contributor does | Studio teaches |
|---|---|---|
| 1. Explore | Play the example, open the assigned clearing and inspect its bounds. | How to enter play, return and recover a draft. |
| 2. Build | Place the keeper and three lanterns. Select the lanterns and name the group Trail. | Snapping, collision overlays, groups, templates and local changes. |
| 3. Write | Add an invitation, an in-progress reminder and a completion line. | Dialogue preview, speaker selection and a live remaining-count field. |
| 4. Connect | Choose Light each object in group, select Trail, then choose Return to keeper and grant one token. | References selected on the map, quest states and rewards. |
| 5. Test | Try the wrong order, use a lantern twice, leave and return, finish and talk again. | State inspection, restart, checkpoints and reward protection. |
| 6. Submit | Review the changed objects, attach a playtest note and send the draft for review. | Ownership, dependencies, feedback and revisions. |

### What the visual logic editor should show

Start with readable **When / If / Do** rows. A graph view can come later. Each object field offers a picker, a map target and a link to the definition. Text fields are for player-facing words.

| When | If | Do |
|---|---|---|
| Player accepts the keeper’s request | Quest has not started | Start the quest and show 0 of 3. |
| Player interacts with a Trail lantern | Quest active and this lantern has not been counted | Record this instance once, light it for the quest and update the count. |
| Every distinct Trail lantern has been counted | Quest active | Set the quest to Ready to return and highlight the keeper. |
| Player speaks to keeper | Ready to return and reward unclaimed | Grant one token and mark complete in one saved operation. If delivery fails, leave it claimable. |
| Player speaks to keeper | Quest complete | Show a closing line. |

For the pilot, progress belongs to the individual player. Keep the training scene single-player until party rules are implemented. Derive the target count from group membership. Preserve counted instance IDs across reloads. Show **2 of 3** and the two counted lanterns in the test inspector. A trace should explain a failed interaction in plain language, for example “This lantern already counted. Select the remaining lantern.”

**The reviewer’s requested change** is to move the second lantern away from the return path and revise one line. The second submission should show exactly those changes, retain lantern identity and preserve partial quest progress. This small revision tests whether the workflow supports real collaboration.

## 3. Who uses Studio and what they need

| Contributor | Landing workspace | First useful contribution | Review focus |
|---|---|---|---|
| World builder | Map, palette, layers, collision and routes | Dress a clearing and create a reusable campsite | Walkability, sightlines, scale, entrances and performance |
| Quest designer or writer | Dialogue, objectives, conditions and rewards | Build the lantern quest or a second branch | Clarity, reachable states, retries and completion |
| Artist or animator | Asset browser, reference art, rig and in-game preview | Replace the lantern art on a private variant | Native size, pivot, lighting, facing and visual consistency |
| Encounter designer | Creature templates, spawn groups, arena and loot | Make a variant using approved behaviors | Difficulty, telegraphs, spawn clearance and repeat rewards |
| Tester or reviewer | Playable revision, changes, state trace and comments | Reproduce a problem and pin it to an object | Reproduction steps, regressions and handoff completeness |
| Content lead | Assignment list, ownership, shared catalog and approvals | Define an area, approve a reusable template and promote a revision | Scope, dependencies, balance and compatibility |

Give everyone a sandbox. Use role defaults to simplify navigation. Keep shared-library approval and release publication separate from everyday editing. A draft should never silently update the base game.

### The onboarding kit

- A first-run check for the correct desktop build, project version, writable draft folder and required assets. Offer repair instructions specific to the failed check.
- A guided ten-minute tour with a playable example, followed by an unguided assignment. Let people skip or replay any lesson.
- A small glossary for template, instance, override, trigger, quest state and revision. Put examples beside the relevant control.
- A curated starter shelf of approved reusable objects. Each entry shows a gameplay thumbnail, dimensions, collision, interaction type, supported scenes, owner and example use.
- A one-page checklist for each role. Include Wildbound-specific examples of acceptable sprite scale, interaction distance, dialogue length and encounter difficulty supplied by the relevant lead.
- A **Request missing capability** action that captures the selected object, project revision and desired player outcome. Give engineers a reproducible request when an author reaches a genuine limit.

## 4. What Studio needs underneath the workspace

### A shared library with clear ownership

Give every project, level, scene, template, placed instance, group, quest, dialogue node and reward a stable ID. Generate IDs automatically. Show authors friendly names and thumbnails. Renaming “Trail lantern” must leave its connections intact.

Start with a read-only catalog of supported game definitions. Author changes in a project layer. A placed instance stores its template reference, position and local differences. Let authors save a group of objects, routes and triggers as a reusable **prefab**. On placement, create fresh instance IDs, reconnect internal references and ask the author to supply external links such as a quest giver or destination.

Every catalog entry should show what the game actually supports. Use labels such as **Placeable**, **Appearance only**, **Supports interaction**, **Requires a specific scene** and **Needs engineering**. If an author selects a prop that has no interaction support, explain why and suggest a compatible template.

### A common set of gameplay building blocks

Keep the pilot vocabulary small. Each entry needs a runtime implementation, an editor control, validation, an example and a test.

| Family | Pilot | Expand after the pilot |
|---|---|---|
| Objects | NPC, two-state prop, item reward, group, spawn point | Creatures, containers, doors, merchants, lights, vehicles and buildings |
| Events | Accept quest, interact, speak, group complete | Enter area, timer, defeat, collect, weather change and party change |
| Conditions | Quest state, distinct instance, reward claimed | Inventory, skill, time, region, faction and party membership |
| Actions | Show dialogue, change state, update objective, grant item | Spawn encounter, open route, play effect or sound, change stock and start another quest |
| Tests | Fresh start, partial progress, ready to return, complete | Full inventory, disconnect, split-screen, multiplayer ownership and migrated saves |

Offer approved building blocks instead of executable scripts in content packages. Engineers can add a new action once and expose it to multiple tools. A creator should be able to use the same Give item action in a quest, encounter or board card with the same validation and delivery rules.

### How to reuse the current code

| Current foundation | Proposed change | Guardrail |
|---|---|---|
| [Studio shell](../../src/designer.mjs) and [desktop entry](../../app.mjs#L2808) | Add project home and open existing specialist tools with the selected object. | Preserve the current standalone workflows. |
| [Live Edit placement](../../src/live-edit-placement.mjs) and [state](../../src/live-edit-state.mjs) | Reuse selection, transforms and undo. Add a project destination and a preview of what will be promoted. | Keep profile overrides separate. Existing personal edits remain private unless explicitly copied. |
| [World design](../../src/world-authoring.mjs) and [world creation](../../src/world-instances.mjs#L20) | Resolve project scenes and ecology by level ID, with environment selecting the generator. | Preserve legacy matching for existing worlds until an explicit migration. |
| [Quest schema](../../src/npc-quest-data.mjs#L83) and [world quest progress](../../src/world-runtime.mjs#L114) | Introduce a separate general quest format with typed objectives and references. | Keep Keeper, Brinebell and discovery quests on their existing paths initially. |
| [Definition pack](../../src/definitions.mjs#L939) and [project rigs](../../src/project-rigs.mjs#L10) | Add catalog readers and explicit export coverage for each supported type. | Compare what was requested with what was serialized. Block incomplete submissions with a list of omissions. |
| [Prop bench](../../src/studio-prop-bench.mjs) and [stack registry](../../src/sprite-stack-props.mjs#L15) | Allow a project-scoped visual variant with its own footprint, anchor and preview. | Existing global replacement controls should display their impact before saving. |
| [World pack store](../../pack-store.cjs) | Reuse file checks and add a separate project manifest, dependency checks and staged installation. | Continue to support existing world.json packs. Validate the whole submission before activating it. |

## 5. Working together without overwriting each other

### A project that travels

Use a folder of readable, versioned records for development and a single portable package for review. Store one logical object per file where practical. Keep the format friendly to source control while making ordinary contributor work possible through Studio.

```text
lanterns-at-dusk/
  project.json               identity, owner, base revision, compatibility
  scenes/clearing.json       boundaries, level ID, placement references
  objects/                   templates, instances and groups
  quests/                    objectives, dialogue and reward links
  assets/                    project-owned art and audio
  tests/                     starting states and expected outcomes
  dependencies.json          required built-in IDs, versions and asset hashes
```

A submission includes project-owned dependencies and identifies the base assets supplied by the game. Record schema version, compatible desktop build, author, revision, parent revision and asset provenance. Exclude personal saves, local paths, unrelated drafts, credentials and test progress. Keep editor layout preferences local.

**Save draft** writes locally with autosave, crash recovery and named checkpoints. **Submit** freezes a reviewable revision. **Approve** identifies the accepted revision. **Publish** is a separate lead-controlled operation that includes the accepted content in a release. A rejection leaves the author’s work intact.

### Review and conflict handling

1. The lead assigns a scene or content folder. The author starts from a known approved revision.
2. Studio lists additions, removals, changed properties, moved objects and affected references. The author can inspect a visual before/after view and exclude unrelated edits.
3. A reviewer opens that exact revision in an isolated desktop session, plays from a supplied starting state and pins feedback to an object, location or quest step.
4. The author submits a revision. The reviewer sees what changed since the previous review and can replay the same test.
5. The lead promotes the approved revision and keeps the previous one available for rollback. If a save migration is needed, require a compatibility check before promotion.

For the pilot, use file exchange and one owner per scene. Two people can work independently on dialogue and art. Preserve both contributions when they change separate records. If both edit the same field, show the base value and both proposals. Let the owner choose or keep both as variants. Never silently accept whichever file arrived last. Flag binary art conflicts for visual review.

### Validation authors can act on

| Severity | What the author sees | Studio response |
|---|---|---|
| Block submission | “Trail points to a deleted lantern.” | Highlight the reference and offer Replace or Remove. |
| Block submission | “The keeper can offer the quest, but no path reaches completion.” | Show the disconnected step for supported quest patterns. |
| Block submission | “This asset exists only on your computer.” | Offer to include the source asset or choose an approved replacement. |
| Block submission | “The project requires an action this build cannot run.” | Identify the action and compatible build. Preserve the draft. |
| Warn | “The lantern may block the return path.” | Highlight the footprint and provide a walk test. |
| Warn | “Changing this template affects other assignments.” | List affected scenes and offer Make independent. |

Allow incomplete drafts. Run inexpensive checks while editing and deeper checks on submission. Distinguish a failed check from a test Studio cannot perform. Reachability checks cannot prove that every player can finish a quest.

## 6. Delivery plan and staffing

The sequence below is a proposed scope. Estimate dates after the first engineering spike reveals how cleanly the game can load and unload a project layer.

| Phase | Owner | Deliverable | Exit test |
|---|---|---|---|
| 0 · Prove isolation | Tools engineer | Load one training scene and an editable prop over the running game. Save, restart and discard. | Normal player saves, shared rigs and unrelated editor drafts remain unchanged. |
| 1 · Prove handoff | Tools engineer + world builder | Project home, limited catalog, stable IDs, map inspector, local variants, Test Here and portable export. | A second machine opens the package with the same positions, appearance and collision. Renaming and moving a prop preserve its links. |
| 2 · Prove gameplay | Gameplay engineer + designer | Lantern quest, dialogue, group objectives, reward, test states and trace. | Any order works. Repeat interactions cannot inflate progress. Reload preserves state. A failed grant can be retried without duplication. |
| 3 · Prove teamwork | Content lead + reviewer | Assignment kit, checks, change review, pinned feedback, revision comparison and rollback. | Two newcomers independently finish the assignment and respond to feedback without an engineer editing their content. |
| 4 · Expand production | Discipline leads | One real side quest, one encounter and one reusable location, followed by selected existing content conversions. | A separate contributor reuses each approved template in another scene without changing its original. |

**Bring a small pilot group in after Phase 2. Open regular content onboarding after Phase 3 passes.** Prioritize the next features using observed blockers. If three designers need a merchant, make one reusable merchant template before building a large economy editor.

### Readiness scorecard

These are proposed targets for an observed onboarding exercise. They have not been measured.

- **First play within 10 minutes.** Starting with a working desktop installation, each participant opens the example and starts a test.
- **First independent submission within 90 minutes.** Each participant builds the lantern quest using the kit. Record every point where another person has to intervene.
- **Review starts within 5 minutes of receipt.** A reviewer with a compatible build can open and play the submission on a second machine without manual file repair.
- **One clean revision.** The reviewer requests a move and text edit. Only the intended records change. Existing progress survives.
- **No shared-data damage.** Verify normal saves, shared art, other assignments and unrelated drafts remain unchanged after submit, reject, crash recovery and rollback.
- **No missing dependencies or duplicate rewards.** Run fresh, partial, completed and failed-delivery scenarios in muted Electron tests. Check a compact window and keyboard navigation. Have a human reviewer play the complete quest.

Time misses identify where the workflow needs improvement. Data loss, silent overwrites, broken handoff or reward duplication block regular onboarding regardless of speed.

## 7. First implementation ticket

**Open a training clearing, change one lantern and give the result to another person.**

Create a Studio project from an approved clearing. Place two lanterns from one template. Change the light color on only one. Save, close, reopen and export. On a second machine, import and play the scene. Confirm that both lanterns render, only one changed, both have the intended collision and the original world is untouched. Return the project with one requested move. Confirm the original author can apply it while retaining the same object ID.

This ticket tests the foundation needed by every future role. Once it passes, add the keeper, quest logic and reward to the same project.
