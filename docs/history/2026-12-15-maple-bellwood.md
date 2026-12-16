# Maple park and Bellwood Island

BUG-00252 through BUG-00255. Open park lawns and the southeast bank lacked cover and a reason to cross the creek. Added 20 park trees, 12 island trees and planted shrub groups. Trees use the court grove, trunk blockers, fade and sun shadows. Shrubs remain passable. The art library had no matching squirrel or butterfly reviews. Reused forest-props, redwood-fauna-art, sparrow-art, easter-butterflies and northern-reef-life at the native camera scale.

The creek schools follow distance along the existing channel and render before the bridge. Squirrels, sparrows and butterflies run animated routes and have no collision or collection mechanic.

Follow the east bridge sign, ring the acorn, sparrow and butterfly chimes in any order, and open the oak cache. The expedition's finalGame stores the bellwood bit mask and bellwoodOpen flag. The first opener receives five coins. Replays trigger the tune and butterflies again. No personal saves were edited.

Checked 25 neighborhood tests including fish clearance, bridge-to-cache reachability, repeat rewards after JSON round trip, and resident schedules. Used scripts/verify-wilds-board.cjs --final --court in isolated muted Electron. The overview exposed trunks on paving and branches over play equipment and chimes. Repositioned trees and checked the revised routes. No hardware or audible sound test.

Modified source on Wildbound_worlds at e8e9ed35fad7221ebf6d80785b5010d9c986fc52. Use npm start from this checkout for normal-profile desktop play. No numbered package, launcher or shortcut changes.
