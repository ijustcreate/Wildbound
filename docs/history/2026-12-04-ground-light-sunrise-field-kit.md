# Ground shadows, sunrise and Field Kit Skills

Desktop 1.2.293 was packaged from modified source on Wildbound_worlds at 17c883788fcd0096ef7fe855dfd7513015d6ddb3. The numbered desktop shortcut launches the normal save profile through Play Wildbound.cmd with -BuildDirectory "dist\1.2.293\Wildbound-win32-x64".

Ground loot had a fixed dark ellipse and most items sat still. Drops now hover independently above a smaller stationary contact patch. Darken blending keeps deep shade from receiving another dark stamp. Embedded arrows stay planted. Standard enemy and NPC paths, including followers and room-local actors, use physical contact or a colored ground glow. The solid temple guardians retain shadows. Individual scripted encounters were not exhaustively playtested.

Dawn uses the moving sun direction, weather attenuation, a reduced-resolution bright pass and lens ghosts. The Skills spread shows training balance, level progress, unlock requirements and ranks, with compact wrapping and the existing controller actions.

The packaged executable passed its muted, isolated lobby smoke check. The packaged runtime rendered a coastal dawn and a midday lineup of a skeleton, ghost, fire elemental, water elemental and potion. Skills was exercised at desktop and compact widths with one rank purchased. Isolated canvas checks covered adjacent split panes, midday bypass, item hover and deep shade. Focused contact, follower, well, Patronus, split-shadow and tree tests passed. No sustained frame rate or physical controller measurement was taken.

The package includes this rendering work. A concurrent piano-perch change in train-world-art.mjs appeared in the working tree after the package copied it.
