# Wildbound Alpha 1.2.352 and Windows test build 1.2.353

The final combined build adds Reedwatch’s wearable gear and Ventress’s telegraphs, updated Harbor hair masks, and the board departure notice. It carries the earlier touch, split-screen, Homestead travel, and character layering changes. Explorer arm fit applies to free locomotion while Greyhaven’s scripted cast and duels retain their original pose paths.

Both builds were packaged from clean runtime commit `d22ed83b743d97993aed08a378cafda0496507c8`. The Windows executable is `dist/1.2.353/Wildbound-win32-x64/Wildbound.exe` under the final release checkout. The `Wildbound (alpha_v0.1) [1.2.353]` shortcut targets that checkout’s `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.353\Wildbound-win32-x64"` and uses the normal save profile.

The exact executable passed a muted lobby boot in a temporary profile. The packaged runtime passed 75 split-screen and board-travel checks, the Reedwatch walkthrough, and 2,514 sampled arm poses. Eight packaged art and runtime files matched the final checkout. The 48 focused Node tests passed. The previous broad run reproduced the existing Mako Reed Shark enemy-catalog assertion, which also fails on the previous published source. Full suite and physical hardware checks remain open.

The [permanent Alpha address](https://ijustcreate.github.io/Wildbound/alpha/) and [numbered release](https://ijustcreate.github.io/Wildbound/releases/1.2.352/) share the current browser saves. The staged permanent address booted in iPhone-sized WebKit and retained its Home Screen install path and icon.
