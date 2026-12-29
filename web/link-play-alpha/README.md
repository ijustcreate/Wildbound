# Wildbound Web Alpha Link Play companion v1

This opt-in companion for the regular Web Alpha launches the host-provided local pairing URL as a top-level navigation. The static GitHub Pages edition stays intact. The installed Windows Link Host supplies the guest's independent screen and controls. The companion is not a web-hosted multiplayer server or the normal offline game.

- Public entry: `https://ijustcreate.github.io/Wildbound/alpha/link-play/`
- Versioned source route: `alpha/link-play/v1/`
- Regular Alpha 306: `https://ijustcreate.github.io/Wildbound/alpha/`

Open Link Play on the PC host, select a private LAN interface, and open a room. Paste its complete `http://private-IP:port/join[#32-hex-token]` link on a device connected to the same trusted local network. The companion validates a strict private IPv4 URL, rejects public hosts, credentials and query strings, stores no token, and never attempts an insecure socket from a public HTTPS origin. Top-level navigation is explicit; if the browser blocks HTTP local connections, use the exact host URL directly, not browser-security changes.

Verification: `node --test tests.cjs` (23 passing cases). `test_browser.py` uses Python Playwright and a Chromium binary to verify responsive 720x480, 390x844 and 1280x800 browser entry points. It intercepts a simulated host URL without contacting a real local network. `test_webkit_https.py` repeats the 24 browser checks in actual WebKit, including the HTTPS-to-local-HTTP top-level navigation through a disposable localhost test certificate and simulated host response. It uses an installed Playwright WebKit runtime or the `WEBKIT_EXECUTABLE` path to a compatible headless WebKit launcher. Both WebKit and Chromium passed all screen-size checks. The actual iPhone Safari, Windows PC and handheld network still need physical validation. This does not advertise USB or Bluetooth support.

Deployment: publish only `index.html` plus `v1/` into `gh-pages:alpha/link-play/`, preserving the complete numbered game, /alpha shell, original, all release trees and the bounded Pages workflow. Roll back by reverting the companion-only branch commit; the prior Alpha is unchanged.
