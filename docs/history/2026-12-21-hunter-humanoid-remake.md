# Hunter normal humanoid remake — BUG-01076 / BUG-01064

The user requested that the Hunter be remade on the normal humanoid rig with updated gear. This supersedes the earlier Captain-based face repair. The Hunter now copies the shipping player's V1 skeleton, normal face, fitted clothing path and locomotion. Six Hunter rifle clips use those proportions; the regular hurt/death behavior remains available. The face uses the standard cropped hair and grey goatee controls.

The outfit has a fitted eight-facing pith helmet, orange pocket vest with lapels, cargo trousers, brown leather gloves and boots, low epaulettes, and a charcoal cape with red lining and broad folds. All seven equipment pieces have separate native 48 × 48 inventory painters. The rifle grip and barrel follow the new arms, including profile views. Actor appearance and equipment overrides retain precedence.

Existing shared `authored/rigs.json` was left intact. Its old stock Hunter upgrades to the normal skeleton on load. Changed legacy clips are retargeted; changed joint positions/editor metadata, palettes, wearables, bone art and related editable fields are carried forward. Tests cover the actual shared stock rig and representative custom edits. No personal saves or editor drafts were rewritten.

Reference and scale: local Pixel art reference studies 126 (`bacb4dbec5e5e447159fed6c4356725a.jpg`, clothing turnaround and grouped planes) and 135 (`c1289bf2245d3d7d08454ad07af46eb0.jpg`, face/equipment separation); lookup found no pinned Hunter/face reviews. The actual player in the encounter supplied proportions, camera and grounding. Hunter/player display sizes remain 47/43, with the player's normal V1 gameplay scale. Character surfaces use the existing half-unit native grid; icons are authored directly at 48 pixels.

Internal review passes:

- First implementation: the old rifle formula shortened/obscured the barrel in profile, and the kneeling knee crossed the ground plane. Repositioned the two hand targets, extended the barrel from their shared axis and corrected its foreground attachment order.
- Fresh refinement: raised the kneeling stance, added restrained cape folds and vest lapels, and matched item palettes to the fitted outfit and native icons. The full reload review exposed compressed idle weight shifts; replaced them with a planted stance while the loading hand moves.

Verification:

- 43 distinct focused tests pass across Hunter art/rig, native inventory art, night equipment and encounter behavior. Coverage includes the exact normal skeleton and walk legs, fractional-frame arm lengths, planted aim/reload, real shared-rig migration, authored edit preservation, icon bounds/distinction, rifle timing/ballistics, encounter pause and victory cleanup.
- Muted isolated Electron review renders 1,864 frames across eight facings, covering idle, walk, kneel, shoot, reload, retreat and death. Final scene/native/hero, complete or sampled cycle sheets, inventory and zero-error report are under `test-output/safari-hunter/remake-final/`. Compared with `remake-before`, `remake-pass1` and `remake-pass2`; inspected the final encounter beside the player and reviewed the motion contact sheets. This is automated source rendering, not hardware controller playtesting or an FPS claim.
- The additional broader gear run passes 11/12 checks. Its remaining failure is `rainwright_sandals` in the older generic boot-cuff fixture; the Hunter's formerly fractional fallback shoulder marks were corrected. The Rainwright fixture is outside this task.
- Native art audit regenerated and inspected: character entry and all seven inventory pieces are Native. Equipped rows retain the audit's generic Review classification. Scoped `git diff --check` passes; global unrelated working changes include existing CRLF whitespace reports.

Source work on `Wildbound_worlds`, base commit `a4561b1d2da885ef2d025831ace0fffbaa6617e3`. Other dirty work is preserved. No commit, push or numbered package was requested or created. `Play Wildbound.cmd` and desktop shortcuts are unchanged; installed packages do not yet include this remake. Verification used `node scripts/verify-safari-hunter.cjs --stage=remake-final` with temporary isolated profiles, neither the normal nor `--preview` player profile. Visual acceptance remains with the user.
