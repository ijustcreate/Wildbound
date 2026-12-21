# Wildbound victory and Maple Court

BUG-00938 and BUG-00939, modified source at f9394947 on Wildbound_worlds. No new package or shortcut. Classic and free exploration retain their separate endings.

The last call awarded treasure and saved wildboundWon on the caller, but left the expedition open. Both Wildbound victory paths now restore Maple Court, reset the expedition mist and first hunt, restore traffic, and recall distant companions while retaining the chest and neighborhood state. The timed call waits for the closing effect. The existing lobby rule requires every selected character to have won.

The first pass could stack distant companions on the winner. The correction looks for clear indoor spots. The follow-up checks a distant teammate, traffic, session restore and board replay. The two focused suites passed 20 tests and the expanded co-op test passed separately. The muted Electron check at 1000×720 and 760×480 now reloads a temporary local profile before choosing The Wilds and switching heroes. It uses renderer storage, without the packaged desktop file bridge or personal saves. No physical controller test.
