# Wilds access after a Wildbound win

BUG-00707. The picker accepted The Wilds without a win and the board kept its winner on the session. Both winning calls now record the winning explorer in the character library. The picker, board choice, fresh launch, Floo, restart and local drop-in respect the lock. Each party member must qualify. Prior saves have no reliable per-character win history, so unmarked heroes need one victory. Existing checkpoints are preserved.

31 focused tests passed. Muted Electron on source and packaged files at 1000×720 and 760×480 exercised a new hero, accelerated board finish, reassigning a saved winner, and switching to a fresh character with a draft open. The broader game-feel script stopped on an unrelated fall debris assertion. No physical controller or network test.

Desktop alphav0.105 from modified cefaa602dcaa, normal profile. Play Wildbound.cmd -BuildDirectory "dist\alphav0.105\Wildbound-win32-x64" passed --check. No web deployment.
