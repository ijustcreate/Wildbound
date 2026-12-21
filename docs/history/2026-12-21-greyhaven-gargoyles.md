# Greyhaven stone gargoyles

BUG-01021, BUG-01022 and BUG-01023. Eight stone imp statues perch on the four tower collars of Castle Greyhaven in the Wilds. They wake near players after dark, fly into melee range and strike with a visible windup. At daylight, active gargoyles away from their perches fall and break into stone fragments. Broken or defeated statues return at the next nightfall.

The skin uses the imp rig with a grey stone palette, carved surface marks and folded wings at rest. Castle flight follows an air path over the tower footprint. Perched actors draw above the castle exterior so the tower artwork does not hide them.

Four focused lifecycle tests and 24 construct tests passed. The native inventory art tests passed. A muted, isolated Electron scene checked daytime placement, night pursuit, melee and dawn breakage with no renderer errors. The castle collision and draw order were corrected during visual review. The full suite was stopped during the desktop rebuild because of its lengthy run; the complete suite remains unverified. Runtime syntax and import checks passed across 1,905 files.

Desktop build `alphav0.166` was packaged from modified source at commit `2fff45927306ac7dc75eed9a2dd25be384430abd`. The gargoyle runtime files match the package. The `Wildbound (alphav0.166).lnk` desktop shortcut targets `Play Wildbound.cmd` with `-BuildDirectory "dist\alphav0.166\Wildbound-win32-x64"`. The launcher identity check passed. This uses the normal save profile. No source was committed or pushed for this assignment.
