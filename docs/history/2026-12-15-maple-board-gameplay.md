# Maple Court and board playtest — BUG-00082 through BUG-00091

Modified Wildbound_worlds source at 2d01cb2e. No package, commit or push. Use npm start from this checkout for normal-profile source Electron. Play Wildbound.cmd still runs the existing desktop package.

Car depth used its center and the collider ignored elevation. Maple Court now projects the hood at height 24 and sorts the near side separately. Open leaves were omitted from damage and the hearth was only a drawing. Cottage doors and the Homestead fireplace now retain damage. A broken fireplace loses its collision, stockings and Floo destination.

The opening lion spawned beside the piano. It starts on the lid and leaps down, with tabletop overlap recovery and pursuit around blocked approaches. Injured enemies have health bars. The new invitation illustrates the board and shows each player's controls. Defense and survival account for 26 of 43 built-in cards. The visible reveal now includes two-line clues, including the actual roll and return instruction on five and eight. Separate House Worlds rules are preserved.

87 focused Node checks passed in two runs. Muted isolated source Electron verified the jump from ground, door and fireplace impacts, invitation, piano height 32 with zero stun, escape from a forced board overlap, and both portal totals. Screens and reports are under test-output/driveway-review, driveway-travel and driveway-eight. No full suite, physical gamepad, remote co-op or packaged build verification.
