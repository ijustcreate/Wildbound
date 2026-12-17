# A lighter loot economy

BUG-00489 through BUG-00495. Modified Wildbound_worlds source based on 42689d83. No package, shortcut change, commit or profile migration. Use `npm start` for the normal source Electron game. Tests used a separate, muted Electron profile.

## What changed

Ordinary equipment used to target an exact level tier. Equipment now rolls a distribution subject to biome caps. The existing Unique save key displays as Epic in the new UI. Rolls are attached to individual items. Equipped rolls travel alongside equipment sockets and return to the correct item on removal. Uncommon, Rare and Epic gear receive one, two and three bonuses respectively. Previously owned equipment keeps its original properties.

The Wilds homestead victory gives each participating explorer one choice from three pieces and 3–8 gold. The party shares one magic essence. Completion marks cap at five. At levels 7–10 the named legendary offer chance starts at 5%, rising to 20% at level 11. Each mark adds two percentage points and each previous eligible miss adds three, capped at 50%. A legendary offer resets the streak. The legacy expedition and TV paths retain their separate two-item rewards. Existing unclaimed home loot remains accessible.

Twelve one-time regional finds use existing site anchors. Keys are opening flags for Fern Glade and Driftwood Cove. Cursed chests take 20% of current health once, rounded up with one HP preserved. Visit the left side of the Garden Villa garage to check discoveries, temper gear, reroll a bonus, craft arrows or salvage gear. Fully tempered ancient finds can be exchanged with one legendary essence. Restore the Compass there after six discoveries and a board win. Regional progress belongs to the world. Personal offers use the hero profile ID with player ID as a fallback.

## Review

Native references were the starter chest, Garden Villa garage and existing 24-pixel equipment art. The first review found low contrast on parchment, similar weapons in one offer, and duplicated base art. The revised menu uses solid backgrounds, prefers different slots and shows base stats. Revised the icons and checked both players' menus together.

Run `node scripts/verify-wilds-board.cjs --final --treasure` for the muted Electron scenario. It starts at the final hold, opens three regional sites, exercises garage upgrades and checks simultaneous keyboard and simulated Xbox choices. Screenshots are under test-output/final-expedition/source. A seeded sample of 10,000 skeleton defeats produced 521 general gear drops and 251 fallback swords, with at most one equipment item per defeat.

The broader run also saw lane clearance and fleet count assertions on the changed nine-vehicle Maple Court layout and a sealing redraw assertion in the crowd renderer. These changes were outside the loot work. No physical controller, full campaign, custom garage or long-run multiplayer balance playtest.

Final checks passed all 100 focused Node tests and 14 muted Electron assertions, with no renderer errors.
