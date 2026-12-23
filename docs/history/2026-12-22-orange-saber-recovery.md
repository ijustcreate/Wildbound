# Orange saber quick recovery — December 22
Task BUG-01092. Source change only in Wildbound_worlds; no package, push,
shortcut, or live profile changes.

Ember Pilgrim now grants Quick Recovery: 12% shorter ordinary sword attack
cycles, rather than +12 melee reach. Base reach is again 90 and damage 36.
The forge path supplies both existing and new/custom-named orange items.
The stat is included in item tooltips; dual orange blades cap the bonus at
12%. Dash trajectory/duration, charge, melee geometry, damage, ignition,
physical saber artwork, and all other colors are unchanged.

Node forge/energy tests passed 21/21. Muted isolated Electron exercised the
Orange swatch, standard reach, named-item forging/equip, tooltip, and actual
single and dual sword attack cycle; both comparison cycles were 0.300s
without the perk and 0.264s with it. Manual play/balance and packaged builds
remain unverified.