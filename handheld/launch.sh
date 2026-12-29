#!/bin/sh
# Run only from the dedicated app folder; never edit firmware or global settings.
set -eu
BASE="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
DATA="$BASE/data"
RUNNER="$BASE/runtime"
GAME="$BASE/wildbound-handheld"
BIN="$RUNNER/retsurf.aarch64"
mkdir -p "$DATA"
LOG="$DATA/launch.log"
if [ -f "$LOG" ]; then mv -f "$LOG" "$DATA/launch.prev.log"; fi
exec > "$LOG" 2>&1
echo "Wildbound Handheld Alpha H700-A1: $(date)"
echo "Architecture: $(uname -m)"
printf 'libc: '; getconf GNU_LIBC_VERSION 2>/dev/null || true
case "$(uname -m)" in aarch64|arm64) ;; *) echo 'Requires 64-bit ARM Linux.'; exit 64;; esac
[ -f "$GAME/index.html" ] || { echo 'Wildbound game files missing.'; exit 66; }
[ -f "$BIN" ] || { echo 'Bundled RetSurf runtime missing.'; exit 66; }
[ -f /lib/ld-linux-aarch64.so.1 ] || { echo 'AArch64 glibc loader missing; stock image not yet compatible.'; exit 69; }
# FAT/exFAT cards may report all files executable. chmod only our own binary.
if [ ! -x "$BIN" ]; then chmod u+x "$BIN" || true; fi
if [ ! -x "$BIN" ]; then echo 'Cannot execute runtime on this card (mount noexec?).'; exit 69; fi
# ABI check: use the dynamic loader for the bundled binary, then optional local
# font libraries supplied upstream only when a required shared object is absent.
deps="$(LD_TRACE_LOADED_OBJECTS=1 "$BIN" 2>&1 || true)"
case "$deps" in *'not found'*) export LD_LIBRARY_PATH="$RUNNER/libs:${LD_LIBRARY_PATH:-}";; esac
deps="$(LD_TRACE_LOADED_OBJECTS=1 "$BIN" 2>&1 || true)"
printf '%s\n' "$deps"
case "$deps" in *'not found'*|*'version `GLIBC_'*) echo 'Missing stock runtime library or glibc 2.30+; not modifying OS.'; exit 69;; esac
if [ ! -f "$DATA/config.toml" ]; then cp "$BASE/retsurf-default.toml" "$DATA/config.toml"; fi
if [ ! -f /etc/fonts/fonts.conf ] && [ -f "$RUNNER/etc/fonts/fonts.conf.in" ]; then
  # Escape replacement characters in path; output only in private app data.
  escaped="$(printf '%s' "$RUNNER" | sed 's/[&|\\]/\\&/g')"
  sed "s|@GAMEDIR@|$escaped|g" "$RUNNER/etc/fonts/fonts.conf.in" > "$DATA/fonts.conf"
  export FONTCONFIG_FILE="$DATA/fonts.conf"
fi
# Optional device-specific SDL GUID mapping; install only a text line verified
# by the on-device input check. Never remap the firmware's global controls.
if [ -s "$DATA/controller-mapping.txt" ]; then
 export SDL_GAMECONTROLLERCONFIG="$(cat "$DATA/controller-mapping.txt")"
fi
export HOME="$DATA" XDG_DATA_HOME="$DATA"
export RETSURF_DATA_DIR="$DATA" RETSURF_CONFIG="$DATA/config.toml"
export RETSURF_DOWNLOAD_DIR="$DATA/downloads" RETSURF_LOG_FILE=- RETSURF_LOG_STYLE=never
export RETSURF_MAX_FPS=30 RETSURF_MENU_QUIT=1
cd "$BASE"
case "${1:-game}" in
 game) exec "$BIN" --kiosk "$GAME";;
 controls) exec "$BIN" --kiosk "$GAME/controller-check.html";;
 lan)
  [ -s "$DATA/lan-url.txt" ] || { echo 'Configure the verified private PC join URL in data/lan-url.txt first.'; exit 64; }
  url="$(tr -d '\r\n' < "$DATA/lan-url.txt")"
  # Restrict the launch target to the private IPv4 room URL, not a capability,
  # account token, shell command or remote file. Link-local permits supported
  # USB/Bluetooth network interfaces (still requires an actual IP network).
  printf '%s' "$url" | grep -Eq '^http://(10\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}|192\.168\.[0-9]{1,3}\.[0-9]{1,3}|172\.(1[6-9]|2[0-9]|3[01])\.[0-9]{1,3}\.[0-9]{1,3}|169\.254\.[0-9]{1,3}\.[0-9]{1,3}):[0-9]{1,5}/join$' || { echo 'Use the private IPv4 HTTP join URL from the PC host, without any room code or fragment.'; exit 64; }
  authority=${url#http://}; authority=${authority%/join}
  printf '%s\n' "$authority" | awk -F '[.:]' 'NF!=5 || $1>255 || $2>255 || $3>255 || $4>255 || $5<1 || $5>65535 {exit 1;}' || { echo 'Invalid LAN address or port.'; exit 64; }
  # RetSurf 0.14.0 crashes on --kiosk --open before a browser tab exists.
  # A local launcher document followed by Game Mode navigation is tested.
  # A separate guest data profile (including settings) never touches offline saves.
  LAN="$DATA/lan-runtime"
  mkdir -p "$LAN/lan-start" "$LAN/bookmarks"
  cp "$BASE/retsurf-default.toml" "$LAN/config.toml"
  if [ -f "$DATA/lan-key-input.on" ]; then
   mkdir -p "$LAN/input_maps"
   cp "$BASE/lan-keys.toml" "$LAN/input_maps/wildbound-lan-keys.toml"
   sed 's/^input_map = "none"$/input_map = "wildbound-lan-keys"/' "$BASE/retsurf-default.toml" > "$LAN/config.toml"
  fi
  # The URL has passed a strict grammar, and therefore cannot escape this JS string.
  printf '<!doctype html><meta charset="utf-8"><title>Wildbound LAN Join</title><p>Connecting to the PC host...</p><script>location.replace("%s");</script>\n' "$url" > "$LAN/lan-start/index.html"
  export RETSURF_DATA_DIR="$LAN" RETSURF_CONFIG="$LAN/config.toml"
  export RETSURF_DOWNLOAD_DIR="$LAN/downloads"
  exec "$BIN" --game-mode "$LAN/lan-start";;
 *) echo 'Unknown launch mode.'; exit 64;;
esac
