# Rainwright humanoid remake — BUG-01065

The Rain Crown boss previously drew one 46 × 50 image with a whole-body bob. The user requested a remake, then specified the existing humanoid rig and custom eight-direction pixel equipment. Both standalone Jungle Temple and the Wild Lands summit now use the same equipped humanoid painter.

The new Rainwright copies the stock native humanoid's 21 joints, facial handles, IK, and existing walk/run/jump/hurt/death clips. Three additional editable clips hold the staff outside the mask, plant both feet during the surge, and recover from its release. The boss faces the chosen target, recoils after a dagger interruption, and holds the channel pose during a bypass clamp. Damage, timing, progression, and the single Rainwheel Eye reward are retained.

Eight separate NPC-only items provide the bronze mask/headdress, feather shoulders, woven vestment, split wrap, brass bindings, sandals, teal cloak, and rainwheel crozier. Native procedural parts follow the regular equipment pivots and per-facing layers; headwear and hand/foot overrides still take precedence. Dedicated 48-pixel inventory painters bypass the legacy detail filter. The Rainwright is registered in Animation Studio and project rig serialization. Existing shared authored rigs and personal profiles were not modified.

Art brief: retain the original bestiary's bronze Eye, teal feather fan, and crooked staff identity, using the native humanoid camera and foot origin. Separate the bright mask from quiet cloth planes, show a closed wrapped hood in rear views, and narrow the staff wheel in profile. Local reference 379 (unrated necromancer) informed face/staff negative space only; its full-image measurements included a black background and were not used as proportion targets. The project bestiary and live player supplied scale. No generated artwork was used.

Review passes:

- First humanoid implementation: staff disappeared behind the front headdress and the stock cast lifted a foot. Authored planted clips on the same skeleton and moved the grip outward; shortened and broadened the feather clusters and opened the mask's eye recesses.
- Fresh refinement: replaced bulky generic boots and gloves with open sandals and short wrist bindings, kept the clamp pose raised, retained native inventory pixels, and stabilized headwear rasterization around the joint before translating it.

Verification:

- Seven focused Rainwright/native-art tests pass: exact stock skeleton and locomotion, planted feet, fixed arm lengths at fractional frames, override preservation, native icon bounds/distinction, and all-eight-facing attachment stability.
- Muted isolated Electron review covers 320 poses (eight facings × eight actions × five samples), 112 captured editable layers, actual Animation Studio, the equipped inventory character, creation preview, standalone crown and outdoor summit. Zero renderer errors. Screenshots and checks are under `test-output/rainwright-art/final/`.
- The 22-check muted Electron temple walkthrough passes: stairs, archive notes, dagger chest, both jaguars, summit, clamp, save/restore, dagger interruption, Eye drop/pickup, legacy-room migration, and both side approaches. Updated its fixture to close the newer supply-cache inventory panel before walking.
- The broader 31-test temple/gear/native run passed 30 tests. Its remaining failure is the concurrently edited safari shoulder painter's half-pixel marks against the older integer-only shared gear fixture, outside this remake. The dedicated Rainwright attachment test passes.
- Art-resolution audit regenerated; new character and icons are classified Native. Hardware controllers and multiplayer summit feel were not tested. Visual approval remains the user's.

Source work on `Wildbound_worlds`, base commit `a4561b1d2da885ef2d025831ace0fffbaa6617e3`, with other concurrent dirty work preserved. No commit, push, numbered package, or launcher change was requested or performed. These checks ran source Electron in isolated profiles, not the normal or `--preview` player profile. Existing installed packages do not include this source-only remake.
