# Maple Court yard play

BUG-00226 through BUG-00229. Supersedes the resident-only equipment note in 2026-12-15-maple-yards.md. The old yard props were scenery with effects driven exclusively by the residents. The new interaction path uses existing Interact prompts and the expedition input loop. Borrowed equipment, scores, parking and snack cooldowns live in memory for the expedition.

- Use Interact at either bike or a scooter, steer with movement, then use Interact to park. The equipment returns home after 30 seconds. The repair rack stays in place.
- Approach a short end of the Parks' table. Move vertically and use Interact as the ball arrives. Jump leaves early. First to three wins. For a neighbor game, visit around 15:40 on the in-game clock. An empty table offers practice.
- Light the BBQ, wait for the flip prompt, then wait for the eat prompt. Movement cancels cooking. Meals heal up to 25 HP and snacks up to 8 with a one-minute cooldown per player per station. The other hobbies use short animations or repeat until stopped.

Wildbound reference 26 informed the broken wood highlights, thin rims and warm shadows. Reference 96 informed spacing around props. No matching bike or BBQ review was available. Kept the native yard coordinates, chair art and ground sorting. The renderer draws player and resident equipment from the same pixel recipes.

Verification uses node scripts/verify-wilds-board.cjs --final --court with a muted isolated Electron profile. The yard-play, yard, walk, residents, home and court-plans suites cover reachability, lending, return trips, scoring, meals and occupied seats. No physical gamepad or packaged test.

Working source on Wildbound_worlds at e8e9ed35fad7221ebf6d80785b5010d9c986fc52. Launch source with npm start for the normal profile. No numbered package or shortcut update.
