# iPhone web playtest

Web build 1.2.306 packages source commit `e00bd2be8ec840f1bf12be8d53751c54c0e501e6` from an isolated checkout based on `Wildbound_worlds`. The package manifest records a clean source tree. The playtest uses browser storage.

On-screen controls default to Automatic. The title screen offers Play with touch and Input settings on touch devices. Touch uses the keyboard explorer slot and paired controllers join separate slots through the browser Gamepad API. A controller can also start the game by itself. The numbered HTTPS release provides the Wildbound Home Screen icon and standalone launch metadata.

The package passed syntax checks for all runtime files and 35 focused input, lobby and storage tests. Windows WebKit at iPhone 15 portrait and landscape sizes covered character creation, the control setting, simultaneous joystick and attack input, pointer cancellation, controller-only play and both orders of joining with touch and a controller. The test muted audio and supplied simulated gamepad snapshots. Physical pairing and Home Screen launch on an iPhone remain unverified.

The desktop browser shortcut targets the numbered Pages release at `https://ijustcreate.github.io/Wildbound/releases/1.2.306/`.
