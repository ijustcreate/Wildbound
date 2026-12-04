# Astral Steed ground riding and flying jumps

The Astral Bridle used to summon the steed directly into the broom’s continuous hover. The steed now stands and walks on the ground with folded wings. Tap Jump for a short hop, or hold Jump for a wingbeat and a longer leap. The rider lands on the same horse and can keep moving even with Jump held. A second jump needs a fresh press. A deep-water landing dismisses the steed and transitions to swimming. Use Loot to dismount on land.

The steed uses the existing jump, collision, and water-contact rules. The renderer uses the existing native horse rig for the ground gait, jump, and wing-assisted flight. Ordinary brooms still hover, and the Astral Bridle remains a reusable item.

## Verification

The exact desktop package passed 33 muted Electron checks covering summoning from the backpack, ground movement, short and long jumps, automatic landing, repeat input, train-door restrictions, bridle save and reload, ordinary broom hover, shoulder wings, and water landings. Twenty focused Node checks passed across the museum, horse rig, broom shop gear, jump, and Twilight suites. The broad rebuild stopped after the Hogwarts portrait import error was reproduced on the clean source commit.

## Desktop build 1.2.255

The build was packaged from modified source at `17c883788fcd0096ef7fe855dfd7513015d6ddb3`. Its executable and manifest reported 1.2.255. The muted normal executable booted to the lobby, and the content check matched all 2,389 files. The `Wildbound Worlds (1.2.255).lnk` shortcut targets `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.255\Wildbound-win32-x64"` and opens the normal save profile. Captures are in `test-output/astral-steed-jump/1.2.255/`.
