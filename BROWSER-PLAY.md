# Wildbound browser edition

- [Choose a version](https://ijustcreate.github.io/Wildbound/)
- [Play Alpha](https://ijustcreate.github.io/Wildbound/alpha/)
- [Latest build](https://ijustcreate.github.io/Wildbound/latest/)
- [Preserved original](https://ijustcreate.github.io/Wildbound/original/)
- [Permanent 1.2.93 snapshot](https://ijustcreate.github.io/Wildbound/releases/1.2.93/)
- [Earlier 1.2.79 snapshot](https://ijustcreate.github.io/Wildbound/releases/1.2.79/)
- [Earlier 1.0.74 snapshot](https://ijustcreate.github.io/Wildbound/releases/1.0.74/)

Bookmark Alpha or add it to your iPhone Home Screen for a fixed address that runs the current browser build. In Camp Settings, open Interface and select Check for updates. If Alpha has a newer build, select Save and update Wildbound to save your progress and reopen Alpha. For offline play on iPhone, open Alpha from its installed Home Screen web app, then choose Camp Settings > Interface > Download for offline play while connected and wait for Offline download complete. Avoid clearing site data: this can remove saves and offline downloads. Add the Alpha link afresh if your existing Home Screen icon opens a numbered release. The original is the exact root game from gh-pages commit 68c739c03499648f686f44ceb73508f62fb0808e, copied into original/ without modifying its game files. The root now provides a version chooser. Existing root asset URLs remain available for historical bookmarks.

## Local play

Windows: double-click **Play Wildbound Browser.cmd**. It starts a local server and opens a fullscreen Chrome or Edge app window. F11 toggles fullscreen; Alt+F4 closes it.

Mac/Linux: run node scripts/launch-browser.cjs with Node.js installed. Browser play does not require Electron. The local address is http://127.0.0.1:4173/.

Play in a desktop browser with a keyboard or compatible gamepad, or use the on-screen controls in iPhone Safari. Controller availability depends on the browser. Native file integration and content-pack installation require the Electron desktop edition. Online multiplayer is not available.

## Saves

Electron, localhost and GitHub Pages have separate storage. Historical versions use the original browser save keys. Published new builds load src/web-storage.js before the game and use the wildbound-current: namespace, preserving the original's keys. Future current snapshots retain that namespace. No automatic migration or deletion is performed. This is key separation inside one browser origin, not a separate security origin or separate storage quota. Clearing the site's browser data can remove both editions' saves.

## Publish an update

1. Verify source and tests, then run `node scripts/build-web.cjs --versioned`. It checks runtime syntax, takes the next number in the shared desktop and browser build sequence, and writes `dist/web-<build version>/` with the runtime, assets, shared rigs and world manifests. Existing output folders are never overwritten.
2. Use a separate checkout of the latest gh-pages. Run node scripts/assemble-web-pages.cjs <pages-checkout> <web-build>. The first run preserves the old root in original/. Every run refuses to overwrite an existing versioned release.
3. The assembler updates the chooser and the `latest/` redirect. It generates the stable Alpha game page, Home Screen manifest, and update metadata from the same numbered release. Alpha assets come from that immutable release.
4. Run `scripts/verify-web-build.cjs` with the exact web build directory. Set `WILDBOUND_WEB_VERSION` to the assigned build version when running `scripts/verify-web-pages.cjs` against the assembled Pages checkout. Verify browser loading, Workshop, Worlds, game rendering, save separation, historical file hashes and links. Commit and push source and Pages without force-pushing, then check the live build identity.

Keep original/ and earlier releases/ unchanged. Do not publish local saves, credentials, test profiles, dependencies or desktop packages. web-build.json identifies the source commit and whether it contained modified source. Publishing Pages does not update desktop packages or create a downloadable GitHub release.

For 1.2.79, the published edition reuses byte-equivalent media and shared rigs from the immutable 1.2.78 edition. Run node scripts/share-web-assets.cjs <pages-checkout> 1.2.79 1.2.78 after assembly to verify and share them. The standalone web build remains complete. Keep 1.2.78 assets intact; the Pages smoke accepts WILDBOUND_PAGES_DIR for an alternate checkout.

Version 1.2.93 includes the dev railway, eight-view train parts and full railway workshop. Open the developer menu during an expedition to enter the train test map.
