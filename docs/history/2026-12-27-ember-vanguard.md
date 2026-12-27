# Ember Vanguard: an original Wildbound run-and-gun cabinet

Source only, prepared against public Wildbound_worlds Alpha282 commit
`2dae9962488896632b9f675337ba6d332d5e7dfc`; newer desktop source must merge and
rebuild. No player profiles, existing desktop builds, or deployed web files changed.

Eight authored zones: Redwood Outpost (side-scrolling), Hollow Gate (three
perspective chambers), Silkfall Ascent (vertical ledges), Sunken Vault (four
chambers and protected moving seals), Frostmere Ridge (slippery terrain), Ember
Works (timed vents), Ironwood Docks (upper cargo ledges), Heart of Twilight
(final boss summons). Explicit distinct boss patterns and native visual wards.
Pulse/Rapid/Scatter/Flare/Beam, floating breakable capsules, temporary shield,
healing, score/lives; movement and diagonal/up/prone aiming, jumping and
down+jump through ledges (A/Z fire, X jump on the cabinet). New Game default,
resumable personal local initials, per-character score and free resume through
the existing arcade host. Final integration shares the common title-flow update
and room annex layout; game ID `ember-vanguard`, marquee Ember Vanguard, serial
029. No franchise names, maps, art, music, or copied game code from Konami.

## Provenance

`src/vendor/ember-vanguard-rng.mjs` is Epoch Strike's deterministic RNG and
coordinate hash, MIT, exact upstream commit
`72b85c2f96bc6671c88d0f620f79aa1a19a35fea`, https://github.com/bimalendu/epoch-strike.
Its feet-anchor/one-way landing principle informed simplified native movement.
Full notice `docs/licenses/FELIX-ARCADE-EMBER-VANGUARD-MIT.txt`. Epoch Strike
credits explicitly state original source and no third-party assets; only RNG
source and license copied, no music, assets or audio implementation imported.
Classic campaign scope/control facts verified in the original NES manual
https://www.digitpress.com/library/manuals/nes/Contra.pdf (eight zones, varied
camera, directional aiming, jump, capsules, stage-clear lives).
Original native Wildbound 32px eight-facing creature atlas plus terrain atlas
reused. Project art workflow followed; user's Windows Desktop reference library
was unavailable on this cloud machine. First review found projector too high,
stage banner obscuring play, repetitive flat foliage. Correction attached it to
the hand at chest level, shortened the shape, synced shot origin, moved banner
above combat, added material planes. Second refinement differentiated waterfall,
forge, corridor stone/perspective and each boss's visual ward. Title uses
animated native hero/creature frames, parallax forest, flickering portal and
sparks. No new externally sourced soundtrack; original local projectile foley
routed through the existing arcade mixer.

## Tests and limits

`node --test tests/felix-arcade-ember-vanguard.test.mjs` passed all 3 substantive
checks, including observation-only full campaign, 8/8 zones and 8/8 bosses,
38,850 score, 75 kills, all five weapon types, 214.12 simulated seconds. The pilot
used only real update/aim/jump/fire inputs, never state edits. Exact seeded save
round-trip, invalid stage and oversized projectile-array rejection, directional
aiming, prone fire and pause checks passed. Visual review rendered existing atlas
with installed native canvas: two title frames plus all eight environment
compositions and iterated twice.

Cloud Chromium wrapper lacked executable and Playwright's CDN denied download HTTP403. A separate npm Chromium 158.0.8127.0 runtime successfully exercised the actual desktop cabinet fixture: New Game selected, title frames changed, normal keyboard held fire/movement, pause, save, close and reopen, exact free Continue resume, per-character isolation and personal-best retention. The common code selector is part of the separate title-flow merge. Actual gameplay capture also revealed one invulnerability frame entirely hid the player; final art now uses translucent blinking so the sprite never vanishes. Electron package/dependencies and Dell laptop remain unavailable.
`tests/verify-ember-vanguard-native.cjs` is the actual cabinet-entry and
keyboard/controller, pause, save, code, resume, personal-best and viewport
verification script for the merged Windows build. Run the native check after
merging shared animated title-flow and annex; also perform physical touch and
controller testing. Native source-only test and native canvas review are not
claims of packaged Electron, physical iPhone, controller, or desktop completion.
