# Winter gameplay and character polish — Desktop Alpha 228
December 23, 2026. Modified source 4a27997fc8ce62c7bcea0144b0fe8192d96d1301, packaged 20:02:41 UTC. Desktop shortcut Wildbound (alphav0.228) points to hockey-possession-release-work/Play Wildbound.cmd and the numbered build. 26 runtime hashes byte-identical; isolated muted boot passed. All 60 combined focused tests and six exact packaged native verifiers passed: hockey possession, ice breakout, whale retreat, wardrobe portal, wizard mouse, map visibility. No saves changed, physical controller or global FPS claim. No GitHub push or web release.

Hockey: puck follows the fitted blade in eight directions using frame geometry. No duplicate puck: deterministic possession, physical rival interception with cooldown, release on swing/unequip/jump/blocked blade, preserved net collision, scoring, sinking, charm. Native broad shot animation, held windup and stronger released shot, LT preview shows exact vector and does not fire by itself. Existing rink regression passes, native 19 possession checks.

Ice: both land and ceiling jumps yield connected 2×2 native cells / 32×32 units, seeded irregular rim cracks and existing healing, protected rail and decks. Deeper dive renders player visually smaller; actual native silhouette 469→151 pixels from ceiling to depth. No cracks until ascent reaches ice underside, air and existing escape/heat/vehicle behavior retained. 53 native checks.

Whale: retain in-range hunt object, position and age during brief lost reach/jump. Shadow retreats, scales/shrinks/fades, then reemerges on return; no instant swallow on jump. Clear actual region/scene exit or death. 23 focused and native pixel/gameplay tests.

Character art: Lucy native humanoid at 77.1% adult height (27 vs 35 pixels), eight moving/idle views, period clothing, matching portrait, nonblocking quest and wandering. 50 native checks. Mouse witch hat now taller pointed crooked cone and 15px swept brim, native rig attachment including fallen pose; 400 pose samples and 17 captured layers, 6 focused checks.

Radar: default enabled for every new/saved character without a preference, stored with character identity; selected character options row, independent co-op panes, save/reload and D-pad full map retained, ignores global legacy preference. 39 native checks on desktop/portrait. Prior Alpha227 terrain cache retained.

Source sync: 39 source/test files plus one surgically inserted index options change, preserving unrelated discovered-map wording. Test reports in stage test-output. User's proposed hidden alien cave is brainstorming only, no cave code added in this release.

