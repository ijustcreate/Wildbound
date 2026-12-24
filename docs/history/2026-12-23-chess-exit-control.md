# Restore gameplay control after leaving chess

Felix reported loss of character control leaving 2P chess. The live diagnostic
showed two connected, claimed controllers (Xbox index 0, Switch index 16),
both with no gameplay input and no renderer exceptions. The prior Alpha 235
native regression confirmed that the inactive seat's back button was ignored.
The controller-owner event guard also blocked the actual mouse Close button.

Turn ownership now gates moves but not exit: either local participant can
leave with their right face button when it is not their turn, and mouse/touch
Close and Escape work even on controller-owned turns. An unassigned third
pad cannot end a match. On chess exit, only individual held buttons are
suppressed until released, not sticks or the entire device. Device assignment,
saved character identity, and multiplayer joins remain untouched.

The muted source regression passes 72 assertions, including sparse native
controller index 16, both off-turn exits, active-seat exit, Close, Escape,
held exit suppression, and actual movement of both original lobby explorers.
The first regression failed on the unchanged Alpha 235 package. Physical
controllers remain the user's final verification.

Desktop Alpha 236, source 4a9ea64e9fbb097163feb7c38042c4b2bf76a3db (modified), passed all 72 packaged regression assertions, 67 focused Node tests, exact runtime hashes and native muted preview boot. The normal-profile shortcut points at the verified numbered package. Web and Git source not published in this task.
