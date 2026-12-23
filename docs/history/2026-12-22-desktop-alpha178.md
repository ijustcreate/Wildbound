# Desktop Alpha 178 - December 22
BUG-01095. Versioned normal-profile desktop shortcut requested.
Prior verified Alpha 176 used clean 4a27997f. Candidate uses the same base
plus the scoped current game runtime/assets and test changes. The original
working checkout was retained; 4a27997f's Rainwright sandal and Vixen cowl
corrections are preserved. Alpha 177 was staged but not exposed as a shortcut.
Alpha 178 is built from modified local source, not a GitHub publication.

Included: station fallback, Maple driveway rendering, outdoor portable
vehicles/companions/mounts, lobby toy train, shrine dialogues, six monarch
buried treasures and flavor, tapered slime trails, orange saber Quick
Recovery, Scooby whistle loss recovery and Mystery Machine boarding/dismount.

Candidate path: dist/release-current-dec22/dist/alphav0.178/Wildbound-win32-x64.
Shortcut: Wildbound (alphav0.178).lnk on user's resolved Desktop, targeting
dist/release-current-dec22/Play Wildbound.cmd with pinned build directory.
Checked using actual launcher with exit code 0; normal profile, not preview.
Packaged executable booted in an isolated muted test profile, ready lobby,
zero errors, version 178; 32 scoped runtime/asset hashes verified.
Integrated subset: 139/144 initially passed; five old Scooby tests created
a bond without the matching whistle. Corrected only those fixtures and
reran both related suites (6/6 passed). Separate final candidate gear,
Rainwright, Vixen, Scooby pass 35/35. Syntax checked 1933 runtime files
and 8167 static imports; prior native targeted checks retained.
Full repository suite and real user's saved character not tested.
No personal saves, prior shortcuts, GitHub, or live web Alpha 174 changed.
