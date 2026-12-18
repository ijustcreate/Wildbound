# Ready dialog · BUG-00708

The Camp theme overrode the ready dialog frame and buttons. Repeated controller hints competed with the party state and a lone player used half the row. Scoped the shared theme, restored settings-sign-v2 and accept-v1 with fallback colors, grouped the settings on parchment and put readiness beside the roster. Study 117 informed icon spacing. The first correction added button clearance and a secondary border. The second separated difficulty effects and clarified mixed-input toggling.

All 12 playable lobby tests and seven muted verify-ready-icons Electron cases passed, including The Wilds at 892 × 577, four players at 740 × 480, keyboard, simulated Xbox and Switch, mixed input and 480 × 600. The broader verify-lobby-layout-ready check stopped at D-pad navigation to Ice before reaching ready. No physical controller test. Modified source on cefaa602, isolated test profiles, no package or launcher change.
