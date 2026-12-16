# Reedwatch exterior and Nightsister complexions

BUG-00264 and BUG-00265 on Wildbound_worlds, modified source at e8e9ed35fad7221ebf6d80785b5010d9c986fc52.

The old camp used flat platforms and nearly identical shelters. A cypress covered the duel floor. Separate complexion overrides gave the Sisters different skin tones. The camp supply chest could disappear under the ground art, with the prompt available behind the roof.

Rebuilt the bayou at one pixel per world unit with cached stone, planks, reed banks, a counter tent, a thatched lookout and a turning mill. The crescent shrine shares carved stone, bone and fabric with the temple. The duel uses the trial's pixel warning renderer. Fixtures fade over the player. Ward lamps sit nearer the edge of the boards and keep their lesson targets aligned. The supply chest renders at the front of the tent with its original contents and save key. Its 42-unit reach and 20-unit interaction priority keep Talia and the chest separately usable.

All ten Sisters use #f6f5fd on their own rigs, including portraits, duel and temple appearances. The spirit retains transparency. Bald heads have warmer relief shading. The player, mirror opponent and Night Trooper keep their own skin.

Compared the swamp, bayou hut, temple and native player at gameplay scale. Local reference studies 156 and 149 informed the under-deck shadows and legibility of the shrine. Studies 96, 404 and 126 informed the camp silhouette, vegetation and face contrast. No reference images ship as scenery.

All 77 Node tests passed across Reedwatch, energy blades, gear art, Atelier, knockback, boundless world, starter chest, Glaive cache, Wild Lands progress, Wild Lands and bayou upgrade. The muted `node scripts/verify-reedwatch.cjs` run passed 88 checks with no renderer errors. Reviewed day, night, the ten faces, the 12-frame wheel, occlusion, the three chest states and the slid-open shrine. The local images are in `test-output/reedwatch/source`. The script walks the dry route, then uses positioning, gear setup, a simulated broken chest and accelerated combat. Manual feel, physical controllers, a packaged build and the full suite remain unverified.

Launch from the checkout with `npm start` for the normal profile. Desktop packages and `Play Wildbound.cmd` were left unchanged. The walkthrough uses an isolated temporary Electron profile with audio muted before loading.
