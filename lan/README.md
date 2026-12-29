# Wildbound Link Play — second-screen test edition

This is a dedicated Link Host test branch based on Desktop Alpha307 source
`f736f69704ff4085d9fc92a8779c02655dcf9219`. The regular desktop launcher,
web publication, and normal profile directory are not modified.

## Run

- In the Windows Link Host portable package, extract into a **new** folder and
  run `Start Wildbound Link Host.cmd`. Source checkout alternative: install the
  repository's existing npm dependencies with `npm ci` and run that same file.
  The host uses a separate Windows application-data folder, **Wildbound Handheld
  Link Host**. Use fresh test characters; it does not import your normal saves.
- Select one local explorer in the real lobby (keyboard or PC controller).
  Click **Link Play** in the top-right party menu, choose the actual private
  network interface (e.g. Wi-Fi, USB Ethernet, or Bluetooth PAN), then Open room.
- On an iPhone, open the complete displayed link in Safari directly; it is a
  temporary HTTP page on your PC, not public Web Alpha. For the yellow handheld,
  open the non-secret `http://IP:PORT/join` in its LAN Join launcher, enter the
  displayed eight-digit code using the keypad, then Join. Name is optional.
  With a complete pairing link, the code field is omitted.
- Close the PC's Link panel, play in the lobby, and agree at the board together.
  One host + one guest. Each gets their own view; the PC's game engine owns the
  only simulation. Bluetooth controllers presented to the browser as standard
  gamepads work via Gamepad API; the handheld also has a keyboard-map fallback
  in its separate RetSurf launcher if private HTTP cannot expose a gamepad.
- End room from Link Play (lobby or pause menu). The link and code expire when the
  room ends. A disconnected guest's input is released and the expedition pauses;
  reconnect using the same browser session to resume that explorer.
- Wi-Fi is the intended default. USB or Bluetooth PAN is supported when the
  computer and device already have usable private IPv4 connectivity over that
  interface. No USB gadget, Bluetooth HID peripheral firmware, driver, hotspot,
  external firewall, router, or system configuration is installed or changed.
  This is separate-screen play, not Bluetooth HID-only controller mode.
- Do not port-forward or share links outside your trusted LAN. If Windows asks
  for app network access, the expected use is a trusted private home network;
  never allow public-network access just to troubleshoot.

## Scope

The host streams a 360×240 native private camera, capped at 12 requested image
frames/s with only one encoding in flight; the guest upscales nearest-neighbor.
Controls are sampled independently from frame delivery. This avoids duplicate
world simulation, raw save snapshots, or a large game download on the phone.
The host keeps other local game modes and profiles intact. Guest is ephemeral,
not authenticated to the host's existing character records. The full LAN link
includes a high-entropy random capability; standalone keypad uses a random
eight-digit code with bounded guessing attempts. Only one enrolled guest is
accepted and a browser session secret protects reconnects. Traffic stays HTTP/
WS on the selected trusted private network, not encrypted against someone
already able to capture your LAN traffic. No cloud or account dependency.

This is a playtest vertical slice. Remote lobby and core world movement, basic
combat, interaction and a compact inventory summary are implemented. Remote
advanced panel/arcade/TV/chess, every world/portal path, audio streaming,
controller-specific rumble, performance on the actual H700, iPhone Safari and
hardware-level USB/Bluetooth are not verified. The normal local arcade engine
has explicit network-player guards; don't assume independent LAN arcade play
until those are separately implemented and tested. The remote guest uses
new ephemeral identity; no device-side persistent profile synchronization.

Tests: `NODE_PATH=<installed-ws> node --test tests/lan-room.test.mjs`; source
browser QA: `CHROMIUM_BIN=<headless-chromium> python scripts/verify-lan-browser.py`.
The latter is a real two-browser simulation with a test-only HTTP IPC shim;
production uses existing Electron IPC. Both use fresh isolated profiles.

## Character selection and mid-expedition joining
A paired guest now chooses an unused saved explorer or creates a named explorer before the host adds them to the game. The host can open a room from the lobby or from the pause menu during an active expedition (one selected local explorer). The host retains the same run and player; guests receive their own view. An existing linked guest reconnects to the same explorer. When a linked user disconnects before choosing, the host is not paused. The full link is for phones, and Copy address supplies the private address without the room token for the handheld; enter the displayed eight digits separately. Gamepad and keyboard hints use the physical positions. No new LAN room is started automatically.
