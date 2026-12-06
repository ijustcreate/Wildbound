# Wildbound Alpha desktop and web release

This release brings the eight-facing explorer chest and arm layering, proportional split-screen menus, and Final Game Homestead follow and map markers into the source already carrying mobile Guard-to-Attack, companion follow spacing, and Reed Shark cover and wakes.

Both builds package clean runtime commit `f62bde880fa5c16e109776e51703a8dd32d6d8fd`.

- Windows test build 1.2.349 is at `dist/1.2.349/Wildbound-win32-x64/Wildbound.exe` in the release checkout. The `Wildbound (alpha_v0.1) [1.2.349]` shortcut targets that checkout's `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.349\Wildbound-win32-x64"` and uses the normal save profile.
- Browser build 1.2.348 is at the [permanent Alpha address](https://ijustcreate.github.io/Wildbound/alpha/) and the [numbered release address](https://ijustcreate.github.io/Wildbound/releases/1.2.348/). The [project presentation](https://wildbound-worlds-pitch.felix13.chatgpt.site/) links to both.

Electron passed 75 split-screen and board-travel checks on source and on the packaged runtime. The packaged layering review captured eight sheets and checked 96 layer orders. The exact executable passed muted lobby boot in an isolated test profile on retry with software rendering. The staged numbered and permanent Alpha addresses booted in fresh iPhone-sized WebKit with no page errors. The permanent Alpha retained its Home Screen start URL, install scope, and icon. Physical phone and controller testing remain open.

The 45 focused Node tests passed. The broader run reproduced an existing enemy-roster catalog failure for the Mako Reed Shark. The same assertion fails on the previous published source commit `82bcef83`.
