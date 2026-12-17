# Camp and developer tabs

Session actions and settings shared a scrolling panel. Pause now focuses Resume in Camp. Direct settings opens Interface and skips Camp. Graphics, Audio and Controls retain the existing preferences. The Dev shortcut opens Diagnostics, Travel (Wild Lands and Railway), Events & party or Items, with one panel visible. Bumpers cycle visible tabs. From Resume press Up twice to reach Dev.

Review used the existing settings-sign-v2.png frame and native Camp screenshots. Corrected low contrast on Resume and inactive developer tabs, then fitted the audio mixer and added focus hints. Muted source Electron with isolated test data passed verify-camp-navigation.cjs --settings-only (239 checks) and verify-lobby-settings-controller.cjs (80 checks). Xbox and Switch inputs simulated. No physical pad or web validation. The settings-camp, lobby-settings-controller and ui-repair unit suites passed 25 checks. The wider Camp script stopped at the separate board-ready frame and confirm artwork assertion, with no border image and a gradient button.

Wildbound_worlds at 42689d83 with local modifications. No package, shortcut or player profile changes.
