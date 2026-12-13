# Studio Projects | Lanterns at Dusk pilot

The original editors saved different parts of a design independently. A new contributor could change artwork or quest data without a self-contained way to submit a playable example. The Projects tab implements a bounded training assignment from the [team proposal](../design/WILDBOUND_STUDIO_TEAM_PROPOSAL.md).

## Try the assignment

1. Open the source desktop game and choose **Studio → Projects → Open example copy**. Choose **Start assignment** instead to place the keeper and lanterns yourself.
2. Drag a lantern or edit X and Y. Choose **This copy** to override its color or **Shared color** to change all inheriting lanterns. Select **Inherit** to restore the link. Each placement retains an ID when renamed or moved.
3. Under **Quest**, choose how the quest starts, which order to light the Trail group and when to grant the token. Edit dialogue and test reward. Use {remaining} in the reminder. The example uses three lanterns. Smaller and larger groups are allowed.
4. **Test from start** resets local test progress. **Test here** starts fresh at the next valid ground click. Walk with WASD or arrows and press E. **Esc** returns to editing. **Resume test** restores objective and reward state at the starting point. The full-inventory checkbox exercises a failed grant.
5. Under **Review**, enter author and reviewer, add a note and choose **Submit & export**. Send the downloaded JSON to the reviewer. **Export copy** also works for unfinished drafts.
6. The reviewer chooses **Import project copy**, plays the revision, selects an object and uses **Review** to pin a note. **Changes requested** and **Approved** export the response. The author imports the response and chooses **Start revision**. Earlier copies remain in Local assignments. Compare the changes before submitting again.

## Boundaries

Projects use separate local storage keys under wildbound-clearing-v1. Test state stays local. The portable format wildbound-clearing-1 contains scene data, trigger settings, review metadata and a comparison baseline. It requires compatible built-in artwork and code. Imports create copies. There is no shared server, authentication, automatic merge or game publication. Review status is a workflow label. Back up drafts with Export copy.

The sandbox uses native Wildbound artwork with a dedicated clearing, movement, collision and quest runtime. The keeper and lantern templates, trigger choices and simulated reward are scoped to this assignment. A live world, arbitrary assets, other Studio tabs and player inventory are outside the pilot. Normal profile and preview profile storage remain distinct.

## Verification

Source checkout on Wildbound_worlds, base 39f32ce278a4057dea6d8e0bf4afa95a1cc7ac39 with pre-existing changes. No numbered package, shortcut change, commit or push. Run node --test tests/studio-projects.test.mjs for the project model. The focused Studio, world authoring, NPC, location and Live Edit test selection passed 57 tests including six new project tests.

Run the local Electron binary with --mute-audio scripts/verify-studio-projects.cjs. The harness uses temporary storage, a separate reviewer partition, and source index.html. It exercises placement settings, quest progress, delivery retries, downloaded project exchange and a compact viewport. This is same-machine automation. Physical second-machine handoff, packaged launch, real contributor timings and broader production use remain unverified.
