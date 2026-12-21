# Combined web, source and desktop release

BUG-01010, BUG-00929 and BUG-01017. The integration includes phone pass-and-play and Christmas chess, board projection and army art, Maple Court and Western homes, vehicles and the whale encounter, train and travel updates, inventory, rendering and performance work. The individual December 19–21 notes record the checks and open issues for each feature. No local profiles, feedback catalogue, review workspaces or playtest recordings are part of the source handoff.

## Web alpha

The versioned web builder produced `alphav0.164` from modified `Wildbound_worlds` at `f939494705ad9690376d286c447a5ebc510748e5` before the source commit. Pages commit `ea60f179` added the numbered release and updated Alpha. The accumulated deployment archive reached 11,055,558,656 estimated tar bytes and GitHub rejected it.

Pages commit `38d86a0b` shares identical archived rig files by Git blob ID, retains the old 1.2.78 absolute rig URL and keeps imports used by small worker scripts. Only the disposable archive omits unused concept sheets from older games. All original releases remain in Git. The dry run checked 60 shared rig paths and estimated 9,615,333,888 bytes. The active release stays intact.

## Source checks

The first suite run passed 3,754 of 3,755 tests. The remaining garage check assumed the previous acceleration. The sedan reversed 3.75 units in 0.6 seconds and 10.27 in one second under the revised handling. The test now checks reverse speed and the same distance threshold after one second. All 23 driving and homestead checks passed on rerun. Gameplay stayed unchanged.

Compared 2,934 runtime files and generated outputs with the numbered web build. The app, three workers and CSS matched byte for byte. Four unbundled modules differed only in whitespace after cleanup. The staged iPhone WebKit boots checked the version, touch landing screen, settings, manifest, icon, shared chess and heraldry on both routes.

The final 140 focused checks passed. Workflow 50738905429 deployed the site. Fresh iPhone-sized WebKit sessions booted both [the numbered release](https://ijustcreate.github.io/Wildbound/releases/alphav0.164/) and [Alpha](https://ijustcreate.github.io/Wildbound/alpha/), loaded the exact JavaScript bundle and displayed the correct version in Input Settings. The Mossroot board image initially returned HTTP 503. Its direct retry returned 200 and matched all 2,198,613 bytes.

## Desktop handoff

Use the release commit containing this note for the normal-profile Electron package. The shared allocator assigns the next desktop version after the source push. The executable and `wildbound-build.json` belong in `dist/<version>/Wildbound-win32-x64`. The numbered shortcut targets `Play Wildbound.cmd` with that directory pinned. No preview or personal save migration is involved. Live hardware controllers and a physical iPhone remain unverified.
