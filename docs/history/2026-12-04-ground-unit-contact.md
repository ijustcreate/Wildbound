# Ground-unit contact and crowd rendering

Desktop 1.2.287 and local web 1.2.290 were packaged from a modified Wildbound_worlds checkout based on 17c883788fcd0096ef7fe855dfd7513015d6ddb3. Other work was in progress between the two packages.

Ground actors previously relied primarily on post-movement separation. Ordinary movement now checks body clearance on each terrain substep, including long moves. Ghost enemies and spirit companions can overlap ground actors. Temple guardians remain solid. Room-local contact was added to storage, temple, and old-well movement. Existing specialized movement such as controlled companions and train riders retains its own handling.

Routine route refreshes reuse a usable path while waiting for a turn. A fresh route and changed world geometry can still request immediate work. Cached actor poses reuse their drawing buffers. The optional 75% canvas setting keeps camera coordinates stable and defaults to full resolution. The web package includes Pixel Studio runtime dependencies and stamps the version into the browser title.

The packaged desktop booted in an isolated muted profile. A separate muted Electron probe of its runtime passed ten checks. Twelve wolves pursued two players for 180 ticks with a minimum observed center distance of 23.1 pixels. A twelve-agent obstacle run issued twelve initial searches in both versions. At routine expiry, 1.2.285 issued twelve together and 1.2.287 issued three on each of four ticks. This measures route searches. Sustained FPS and physical controller feel were not measured.

Two overlapping focused Node runs passed 80 and 68 checks. The final web verification passed 16 checks with zero renderer errors or missing requests. Earlier local web attempts 1.2.288 and 1.2.289 failed packaging checks. Use web-1.2.290. Local receipts are in test-output/unit-contact and test-output/web-1.2.290.

The desktop shortcut Wildbound Worlds (1.2.287).lnk targets the repository Play Wildbound.cmd with -BuildDirectory "dist\1.2.287\Wildbound-win32-x64" and launches the normal save profile. The local web package is under dist/web-1.2.290. No release upload or Git push was performed.
