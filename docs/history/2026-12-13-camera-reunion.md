# Closer multiplayer camera reunion

BUG-00048. Full regroup used the wide zoom floor, so the panes zoomed out on approach. The timer now uses the close gameplay scale and merge ratio, allowing space for adjacent players on small screens. The fade and shared view use the same panel-adjusted framing. Outward splitting and partial regroup rules are unchanged.

Modified source based on 2d01cb2e960de2c6227fb8cba0bb9d9606e6d5ce. No package or shortcut changes. 29 Node checks passed across multiplayer-camera, split-screen-motion and play-camera-scale. A muted isolated source Electron probe passed 10 checks at 320 by 210 logical pixels. Horizontal separation split at 365 and merged at 121, vertical split at 196 and merged at 35. Both returned to 1x with no renderer errors. No physical controller playtest.
