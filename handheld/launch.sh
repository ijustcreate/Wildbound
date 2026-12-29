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
  # Private IPv4 addresses only. No quotes, backslashes or shell metacharacters.
  printf '%s' "$url" | grep -Eq '^http://(10\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}|192\.168\.[0-9]{1,3}\.[0-9]{1,3}|172\.(1[6-9]|2[0-9]|3[01])\.[0-9]{1,3}\.[0-9]{1,3}):[0-9]{1,5}/[A-Za-z0-9._/%?=&#+-]*$' || { echo 'Invalid LAN URL; use the exact private IPv4 HTTP URL from PC host.'; exit 64; }
  mkdir -p "$DATA/bookmarks"
  map=none
  if [ -f "$DATA/lan-key-input.on" ]; then
   mkdir -p "$DATA/input_maps"
   [ -f "$DATA/input_maps/wildbound-lan-keys.toml" ] || cp "$BASE/lan-keys.toml" "$DATA/input_maps/wildbound-lan-keys.toml"
   map=wildbound-lan-keys
  fi
  printf 'name = "Wildbound LAN Join"\nurl = "%s"\nlaunch = "game"\n[game_mode]\ninput_map = "%s"\n' "$url" "$map" > "$DATA/bookmarks/wildbound-lan.toml"
  exec "$BIN" --kiosk --open wildbound-lan;;
 *) echo 'Unknown launch mode.'; exit 64;;
esac
