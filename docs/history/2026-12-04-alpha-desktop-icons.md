# Wildbound alpha desktop icons

Starting at numbered desktop build 1.2.345, the normal window title and Windows executable product name are **Wildbound (alpha_v0.1)**. The package folder, executable version, build manifest and shortcut still identify the numeric build. The default is Golden Spiral, the gold-ring icon in the supplied close-up and the fifth tile on the top row of the supplied sheet.

In a numbered Windows package launched with the normal profile, open **Camp Settings → Display → Desktop shortcut icon**. The picker shows all 28 transparent designs from the supplied sheet. Each Windows icon includes sizes from 16 to 256 pixels. Choosing one writes the current build's desktop shortcut and preserves its launcher and build arguments. The Windows shortcut itself stores the choice.

Branch `Wildbound_worlds` at `bbfb9f783e6b0df790e82644dd0acf1288bdbfc5` was the base for these local source changes. `Play Wildbound.cmd --check` reported the normal-profile executable at `dist/1.2.300/Wildbound-win32-x64/Wildbound.exe`. The first alpha package is pending the shared allocator reaching 1.2.345. Its normal-profile shortcut will target `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.345\Wildbound-win32-x64"`.

The muted Electron check uses an isolated profile and Desktop. It exercises the threshold, all 28 icon previews, keyboard and simulated controller navigation, a real Windows shortcut update and preservation of the launcher arguments. The executable resources and Explorer appearance of the future alpha package still require verification when that build is made.
