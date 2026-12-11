# Dedicated mobile landing and orientation support

The old mobile title used the desktop landscape artwork as a small strip. The mobile landing now selects a separate portrait illustration, fills the live viewport, and presents a gold touch-play button, secondary input settings, and controller instructions. Short landscape viewports place the buttons side by side. The portrait illustration was generated with OpenAI image generation; the selected revision directs the girl's gaze down at the game board. See `2026-12-11-mobile-landing-art.md` for the exact prompts and asset path.

The active release-source checkout is `dist/alpha-publishing-source`, based on `3682f219f47c1f5c92accfafd8a03ef9311ef75d`. Its web manifest builder had `orientation: 'portrait'`; it now emits `any`. The same explicit unrestricted setting and landing changes are retained in the main working checkout, based on `bbfb9f783e6b0df790e82644dd0acf1288bdbfc5`. Existing dirty work was preserved. Touch controls update a viewport-height CSS variable on resize/orientation events and clear held input during viewport changes.

Verification: both controller landing unit checks pass. A muted isolated Electron session booted the main source, rendered the desktop illustration and keyboard prompt, and joined by keyboard. Screenshots and reports are under `test-output/mobile-landing`. The numbered web build was tested in iPhone WebKit at 390x844, 844x390, back to 390x844, 320x568, and 768x1024, including settings, touch entry, and resizing after joining.

Windows WebKit's `setViewportSize` changes `innerHeight` but does not emit resize or update its visual viewport, reproduced independently on a blank page. The test therefore explicitly dispatches resize. These are simulated rotation checks, not physical iPhone or installed Home Screen app verification. No hardware controller testing was performed. Packaging reports existing unrelated warnings about duplicate `owner` and missing `SAFARI_HUNTER_GEAR`.

No commit, push, Pages deployment, desktop package, or shortcut change is part of this task. Web output is built from modified release source. Existing public URLs continue serving their previous release until a separate deployment.

Final verified local package: `dist/alpha-publishing-source/dist/web-alphav0.9` (modified source at `3682f219f47c1f5c92accfafd8a03ef9311ef75d`). All five WebKit layout states and interaction checks passed on this exact package. No desktop launcher or shortcut was created or changed.
