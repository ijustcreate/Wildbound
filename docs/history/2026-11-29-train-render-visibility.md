# Train visibility and rider masks

Train drawing now uses the current pane’s view for cast preparation, exhaust, headlights, wreck particles, and prompts. The cast descriptors can be shared between split panes. The coverage tests retain a visible beam even when the locomotive is outside the pane. The route, movement, boarding, and support checks continue through the original simulation.

Rider masks query an ordered index of projected coach geometry. Empty queries skip mask composition while using the existing actor raster. The mask and coach painter share wall and aisle visibility decisions. Seated mask keys retain relevant coverage changes, and moving coal can reuse the surrounding tender geometry. Per-pane roof cutaways, shared standing masks, tighter actor buffers, motion interpolation, and GPU composition remain future work.

The 1.2.234 Windows package was built from modified `Wildbound_worlds` at `a5537f3d36015b49f44f3073354d6e1d1329f98f`. All eleven changed runtime files match the package. The normal-profile shortcut `Wildbound Worlds (1.2.234).lnk` targets `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.234\Wildbound-win32-x64"`. The isolated muted lobby boot passed on retry with occlusion throttling disabled for the test. The first hidden attempt timed out without a renderer error.

The exact package passed seven muted checks that kept a rider on the moving car while another pane skipped the cast and exhaust. Drawing returned on the first nearby frame. Source verification also passed 57 focused train/co-op checks, 166 rider probes, and 280 layer cases. Four targeted native captures matched 1.2.231 pixel for pixel. Sustained display FPS and physical controller behavior remain unmeasured.

The local report and five gameplay captures are under `test-output/world-visibility-report/`. They document current streaming, late loot proposals, durable world changes, NPC simulation tiers, and thirteen visual improvements.
