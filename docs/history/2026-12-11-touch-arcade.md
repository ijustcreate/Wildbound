# Lobby TV touch controls — December 11, 2026

Touch TV play now lifts the movement joystick 146px and reveals a separate four-direction arcade pad underneath. The 360ms transform transitions reverse naturally, with a small overshoot and 2% reveal stretch; button presses compress slightly. Reduced-motion settings remove the transitions.

The touch input frame follows the keyboard explorer's actual lobby TV membership. D-pad input controls only the arcade; the raised stick moves the lobby explorer. Touch movement retains the TV controller until the existing 103px distance boundary is crossed. Keyboard and gamepad release behavior is preserved. Leaving disables the D-pad immediately, clears held directions and returns the stick to its normal position. The full-screen TV world retains joystick steering.

Validation: 39 existing lobby/TV tests passed. scripts/verify-touch-arcade.cjs passed 13 muted Electron checks in a temporary profile: interaction, raised layout, 44px targets, independent input, cancellation, short walk retention, walking out of range, and final hidden/restored positions. Native pointer handlers were exercised with synthetic events; physical touch hardware and subjective animation feel remain unverified. The busy test renderer needed longer observation waits than the CSS transition duration.

Source-only change in the existing heavily modified Wildbound_worlds checkout. No package build, release, commit, push, or shortcut change was requested or performed.
