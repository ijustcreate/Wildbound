# Wildbound Rally

Original 384×216 racing cabinet, built against the exact local Alpha264 vehicle source. Three distinct circuits, three checkpoint-validated laps, three rivals, and every current road-car asset.

## Open-source engine starting point

Selected [Turbo Circuit](https://github.com/jibarclay2006-sketch/turbo-circuit/tree/1af73beec3ae179500792bb958b09d93da7deeeb) by James Barclay. Actual cloned commit: `1af73beec3ae179500792bb958b09d93da7deeeb`. Its [MIT LICENSE](https://github.com/jibarclay2006-sketch/turbo-circuit/blob/1af73beec3ae179500792bb958b09d93da7deeeb/LICENSE) was read at that exact commit. Complete unmodified notice is in `docs/licenses/FELIX-ARCADE-RALLY-MIT.txt`.

The code starts with a vendored MIT subset (first 172 lines) of the upstream [core.js](https://github.com/jibarclay2006-sketch/turbo-circuit/blob/1af73beec3ae179500792bb958b09d93da7deeeb/src/core.js) in `felix-arcade-rally-geometry.mjs`. It actively uses the closed Catmull–Rom track geometry, nearest-sample hint search, wrapped delta, angle/normal calculations and seeded PRNG for actual track building, AI lookahead, accurate sequential checkpoints and deterministic physics. The track points, drive/drift solver, SAT chassis collision contacts, AI roles/controls, race flow, time penalties, rendering, scenery, title and HUD are adaptations/original new Wildbound code. No third-party illustration, sound, music, track geometry layouts, names, car art, or audio API code copied.

Alternatives checked: [Circuit Racer](https://github.com/stasik5/circuit-racer) advertises MIT in README but pinned commit `cd6b1b5d609647d59947565da9664088449a4e6d` lacks a LICENSE file, so no code reused. [Apex Racing](https://github.com/aboelnaga/apex-racing) is Phaser, not a lean host-owned Canvas fit; [Shaymark Car Racing](https://github.com/shaymark/car-racing-game) is a close game template but the verified Turbo geometry is easier to separate from global input and audio. [Webracing](https://github.com/markclausing/webracing) has unnecessary lockstep/network dependencies for the current cabinet. No external music.

## Exact car audit

The authored current garage vehicle types are enumerated by house-builder.mjs and the Green Villa sedan is defined in published-garden-villa.mjs/house-design.mjs. makeCourtCars() in maple-court.mjs returns 9 actual models: 5 individually painted street sedans, 2 pickups, time-machine coupe and RV. truckAt(88) in maple-visits.mjs is the driveable Sundae Truck. Portable cars are the Mystery Machine from mystery-machine.mjs (65×102) and the museum hover car from museum-hovercar.mjs (60×84). Total: **13 current ordinary/portable car appearances**:

1. Villa Sedan (green, 80×128)
2. Maple Red (court-car-0; 72×144)
3. Maple Blue (court-car-1; 72×144)
4. Maple Gold (court-car-2; 72×144)
5. Maple Violet (court-car-3; 72×144)
6. Maple Teal (court-car-4; 72×144)
7. Black Pickup (80×160)
8. Red Pickup (80×160)
9. Time Machine (80×144)
10. Motorhome RV (96×208)
11. Sundae Truck (96×208)
12. Mystery Machine (65×102)
13. Museum Hover Car (60×84)

The Charon void skiff is a boat/ferry, not a car; horses, wagons, trains, ships and broomsticks are also not cars. No duplicates from parked copies. This roster deliberately contains the five actual car enamels as separate appearances, not imagined new cars. Native handlingFor values checked in the authoring audit: sedan, truck, coupe, van, coach and hover profiles are real. Individual paint colors have arcade tuning variation only, not invented changes to the underlying Wildbound model. Heavy coaches have slower acceleration and turning but every car is winnable because rivals obey the same physical simulation and speed cap scales to the player's chosen vehicle.

## Native art

`assets/felix-arcade/rally-native-cars.png` consists of **416 captures** (13 cars × 32 native headings) of existing actual `drawCar` and `drawMuseumHovercar`, rendered with unoccupied seats into a transparent canvas then downsampled nearest-neighbor at 1/4 scale; model-specific coach and portable shells, trim, colors, windows, wheels and original silhouette remain exact. The actual 2560×1040 atlas has 80×80 cells, anchor (40,50) and a verified nonempty bounded opaque region for every cell. SHA256 `5ecfd1f5525ba07a5e45c77a92fa23f4ee55ef14aa5d88b006d9fa40cebb6c54`. Existing Wildbound Alpine terrain atlas supplies roadside props in forest, snow and amber environments. No assets added from upstream code. Original road geometry and decorative pixel clusters authored for this game.

Authoring record and reproducible isolated bake HTML in `docs/arcade-rally-tools/`. To regenerate, serve the repository locally and open `docs/arcade-rally-tools/bake-native-cars.html`. It imports the native renderers from the current repository and sets `window.result.encoded` to PNG data URI, `stats` and `court` to source audit data; save the PNG under the atlas path. This authoring-only page is not loaded by the cabinet.

## Game and controls

- Title selector displays all 13 actual cars simultaneously, enlarged rotating native car, 4 tuning bars, track preview. Left/right chooses car, up/down chooses track, X next car; A starts.
- Held A accelerates; held X brakes. Steering uses left/right analog x. Up/down joystick or keyboard supports alternate gas/brake. Brake while steering produces more lateral slip, visible dust and steering effect. No reverse needed: use direction and drift recovery.
- Three 3-lap circuits: Maple Circuit (forest), Frost Pass (snow, reduced grip), and Emberwood Loop (amber forest). Four drivers, real progress, ordered checkpoint sequence (three gates plus start/finish), live race position, lap/time, best lap, score, high score, minimap. Shortcuts or driving straight through the terrain do not count laps. Real oriented-chassis SAT contacts, knockback/bumping, off-road slowdown, barrier penalties and recovery. Penalties affect both corrected time placement and score. Legitimate slow racers can finish second/third/fourth and lose; 150s timeout if unable to finish; first place wins. Restart retains vehicle, track and record; returnToTitle supports re-selecting another car and track.
- Engine has no requestAnimationFrame, listeners, external network, localStorage, or audio. Host calls `update(dt,{x,y,fire,action,secondary})` + `draw()`. Standard `getState(), start(), restart(), setPaused(), dispose()`, selector methods `selectCar(),cycleCar(),selectTrack(),cycleTrack(),returnToTitle()`. `assetsReady` and `snapshot()` for QA; latter returns copies of racer state and supports deterministic independent sessions.

## Integration files

- `src/felix-arcade-rally.mjs` (export createWildboundRallyGame)
- `src/felix-arcade-rally-car-art.mjs`
- `src/felix-arcade-rally-geometry.mjs`
- `assets/felix-arcade/rally-native-cars.png`
- `tests/felix-arcade-rally.test.mjs`
- this note, MIT notice, optional authoring audit/bake HTML.

Shares existing `src/felix-arcade-sprite-art.mjs`, `assets/felix-arcade/alpine-terrain.png`. Do not include the cloned upstream checkout, test server, or unmodified duplicate assets.

## QA recorded

- 9/9 `node --test tests/felix-arcade-rally.test.mjs`: all 13 current IDs and distinct handling, every 416 source cell location, closed spline/wrap, selection cycling, SAT collisions, countdown, throttle/brake/steering/slip, **all 39 car×track combinations complete three legal laps**, at least 30 win with standard race bot, deliberate slower run finishes all three but loses; idle times out; attempted shortcut does not earn lap; pause, restart, stored high score, title return, disposal, same-seed independent session determinism.
- Actual Chromium test host: selected and drew all 13 native model previews, three distinct circuits, successful 3-lap winning Time Machine run with score 10533; no render/network failures. Captures `captures/rally-title.png`, `rally-grid.png`, `rally-maple-race.png`, `rally-frost-hover.png`, `rally-ember-sundae.png`, `rally-finish.png` plus each car select image. Native atlas visually inspected and all 416 cells validated no clipping. Native road car colors and all unique chassis clearly recognizable.
- Actual WebKit 393×852 emulation: RV/Frost track with native atlas; countdown then 4.33s race clock, speed 127.1, canvas changed while driving, zero renderer/network errors. DOM cache canvas preferred over OffscreenCanvas if available.
- Standalone test harness is not a substitute for actual cabinet room interaction; separate cabinet integration owner verifying official Alpha264 game entry and host/controller routing. Physical hardware is not claimed.
