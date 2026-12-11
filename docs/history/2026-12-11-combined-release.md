# Combined Wildbound release — December 11, 2026

The release combines completed terrain transitions, campsite depth/log seating/fire feedback, consistent chest and inventory layouts, touch dragging and rarity glows, the dice tray, held-arrow attachment, portrait HUD notices, arcade touch controls, audio-preview isolation, and the dedicated mobile landing artwork with orientation support. Published Alpha gameplay, update handling, build numbering and Home Screen support were reconciled into the working source. The original working changes were preserved in commit `1abff934`; release integration was performed in an isolated existing checkout.

## Build identity and launch

Both artifacts were built from clean source `1aa0ae98fe1a39f127da676c6d0ee32d833717b8`.

- Desktop: `dist/release-preflight-20261204/dist/alphav0.10/Wildbound-win32-x64/Wildbound.exe`.
- Shortcut: the current user's Desktop `Wildbound (alphav0.10).lnk` targets `dist/release-preflight-20261204/Play Wildbound.cmd`, with `-BuildDirectory "dist\alphav0.10\Wildbound-win32-x64"`. Normal save profile; no `--preview` argument. The release checkout remains pinned to the build source so the launcher identity remains valid.
- Standalone web: `dist/release-preflight-20261204/dist/web-alphav0.11`.
- Intended public routes: `https://ijustcreate.github.io/Wildbound/alpha/` and `https://ijustcreate.github.io/Wildbound/releases/alphav0.11/`.

## Verification

1,620 runtime syntax checks passed. The actual packaged EXE booted with no renderer errors in a muted isolated test profile. All 2,623 runtime and asset files (283,042,335 bytes) matched the package. Shortcut creation and `Play Wildbound.cmd --check` passed. Electron verified desktop landing/keyboard entry, chest layouts/touch drag/rarity glows, campsite layering/seating/fire feedback, and arcade D-pad entry/exit. Standalone and staged Alpha passed iPhone WebKit checks across five layout states, settings, touch entry, and portrait-landscape-portrait resizing.

Windows WebKit rotation checks explicitly dispatch resize, as documented in the mobile landing handoff. Physical iPhone, Home Screen rotation and hardware controllers remain untested. Neither normal nor preview saves were changed. Artifacts, profiles, screenshots and local shortcuts are excluded from Git.

The broad regression suite is still running at this handoff checkpoint. A transient merge overlapped some test imports; all 131 affected/focused checks passed after rerunning against the clean source. Older boss-drop and build-allocation assertions were updated to the published behavior. Further failures include the retired breather event's missing flavor fields and pet balcony sequence (both reproduced in the pre-integration source), plus older landing-effect and head-size assertions and an item-silhouette check; final results and disposition will be recorded after the run. Do not describe the full suite as passing.

Publication and live verification are pending at this checkpoint. Existing historical Pages releases are preserved.

## Publication checkpoint

Source was pushed to `Wildbound_worlds` as `bd0bdf22`. Pages commit `3eb549c6b109e470e598e513baf84b83b4e7e133` was pushed to `gh-pages`; workflow run `48862581159` is still building/deploying. The live URL must be checked after completion.

Three source-only test updates now match the existing runtime: retired zero-weight breather records are exempt from active encounter flavor requirements, landing feedback is asserted through `landingDust`, and the approved head scale is 0.83. The event suite passed 11 checks; the focused output also confirms landing feedback and head-fit checks pass. These edits do not change either packaged artifact. Additional broad-suite failures remain under investigation and are not represented as passing.

## Deployment failure and regression limits

GitHub workflow `48862581159` built and uploaded the artifact successfully, then failed deployment. The deploy log reports an 8,661,215,881-byte compressed artifact and rejects content over 10 GB. The committed Pages tree contains 10,979,167,283 bytes. The live Alpha update is therefore **not verified or complete**. Increasing the configured timeout does not help: deploy-pages clamps it to 600,000 ms, and this failure was a size rejection.

A local-only smaller deployment proposal retains the legacy root, original game, current `alphav0.11`, and previous `alphav0.6`, leaving all historical files intact in Git. Deploying it would remove older numbered versions from the public site, so it has not been published: `BROWSER-PLAY.md` explicitly says to keep original and earlier releases unchanged. A user decision is required before that hosted archive change.

The broad suite ended without a final summary after 2,401 passing records and 35 failure records; its command session is no longer present. It must be treated as **interrupted/incomplete**, not a completed 2,436-test run. Transient merge import failures and outdated boss/version assertions passed the 131-check rerun. Retired-event, head-fit, and landing-effect assertions passed their corrected focused runs. Unresolved recorded failures concern the pet balcony sequence, shared potion icon, necromancer/Hunter rewards, Hunter timeout/raster behavior, ghost reset/cap behavior, succubus drops, and ritual-dagger ally behavior. The pet balcony failure was also reproduced before integration. Remaining failures have not all been isolated against the prior published baseline. Logs remain in ignored `test-output/combined-*.txt`.
