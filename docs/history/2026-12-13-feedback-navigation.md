# BUG-00033 Local feedback navigation

On a 780 x 564 screen the detail panel appeared below all reports and the arrow missed clicks. The compact view now opens a full-window report over a scrollable list. Row arrows, Back to list, browser history and Escape support navigation.

Verified in the live local tab and with scripts/verify-feedback-navigation.cjs in muted Electron at four sizes. Both desktop-feedback tests passed. Built feedback/index.html from modified source based on 2d01cb2e. No desktop package or game profile changes. User verification pending.
