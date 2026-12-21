# Cemetery flame skull and buried lich treasure

BUG-01018, BUG-01019, BUG-01020. Added a night-only cemetery boss with three health phases, green flames, a synthesized laugh, and a death emote using a nearby headstone inscription. The eastern grave area contains a shovel discovery. Interact with the rising chest to collect the Broken Phylactery. Its offhand bonus increases spell damage and visual size by 20%.

The initial desktop test run exposed missing combat catalogue and encounter audio entries. The affected tests passed after correction. The broad suite was interrupted before completion. Focused tests passed 90 checks. Muted Electron checks verified daylight rejection, night spawning, digging, looting, and the rendered scene in source and packaged builds. Manual combat and audio listening remain unverified.

Desktop build alphav0.167 was packaged from modified source at `2fff45927306ac7dc75eed9a2dd25be384430abd`. The Desktop shortcut `Wildbound (alphav0.167).lnk` targets `Play Wildbound.cmd` in this checkout and uses the normal profile.

The request described one enemy and a treasure encounter. A second enemy awaits a description.
