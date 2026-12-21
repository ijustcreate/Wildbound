# Night station arrivals

## Reflected color

BUG-01004 on modified f9394947, source only. A uniform blue tint ignored the river and grass at Lakewood. Cache each visible vent's terrain palette or nearby station lantern glass color for that stop. Keep warm headlight steam. The first flat tint dulled the highlights, so concentrate reflection below the silver tops and reuse finished stamps across cameras. No screen pixel reads.

Muted isolated Electron, Lakewood at 1.1 and 0.25 zoom through 5.2 seconds, plus controlled water, rose lantern and snow inputs. Seven visibility and arrival tests passed. Alternating warm software Canvas comparison on the whole train, 160 batches of eight draws each. Untinted and tinted median times were 0.163 and 0.175 ms, p95 times 1.05 and 1.075 ms. Both had seven batches above 3 ms per draw, with worst batch averages of 37.05 and 15.21 ms. No whole-game FPS or cold-start guarantee.

## Camera and perspective follow-up

BUG-00998 and BUG-00999 on modified f9394947. The first version drew all clouds for a nearby car across its roof. Check each camera, cloud stamp and glint. Paint the far bank before the train and the low near bank after night lighting. Vary the curls and soften the gold at the nose. A first wide timing was slower, so reduce overlapping puffs, reuse heading trigonometry and halve the blurred stamp dimensions.

Muted isolated Electron Lakewood stop, one player, shadows off, 1120 by 540 at 1.1 and 0.25 zoom. Reviewed the upper boiler, bent five-car train, wheels and fade through 5.2s. Sixteen 240 by 160 camera crops matched unrestricted effect pixels at four ages. Four train-render-view tests passed. Offscreen drawImage and fillRect calls fell from 178 to zero. Whole-train effect at 1.1 seconds fell from 666 to 330 calls. Warm software Canvas median, p95 and worst across 21 batches of eight draws were 1.06 / 2.40 / 2.56 ms before and 0.86 / 1.69 / 2.13 ms after. These are isolated draw samples, with no whole-game FPS or split-screen hardware measurement.

## Initial implementation

BUG-00995 and BUG-00997. Modified Wildbound_worlds source at f9394947. No package or shortcut changes.

The short piston exhaust disappeared when the train stopped. Capture night at station stop completion, excluding off-platform Christmas pickups. Sample the existing service stop clock for five seconds. Boiler.png and native exhaust informed the scale. The first pass formed straight rows. Vary the rise, curl across the boiler, wrap the ends and cache blurred silhouettes with warm headlight tones. Vary glitter size and taper the bright points to break up matching crosses.

Muted isolated source Electron at Lakewood, close and wide views from stop through 5.3 seconds. Checked the bent five-car train, headlight, message and fade. No renderer errors. The broader journey harness hit an unrelated small cab prompt width assertion, so the visual run isolated the station sequence. All 22 arrival notice, journey, conductor destination and ticket service tests passed, including night boundaries and parked updates. Other station angles and hardware performance remain unmeasured.
