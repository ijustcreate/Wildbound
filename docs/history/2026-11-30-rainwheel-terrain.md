# Rainwheel Temple on the Wild Lands terrain

The old Jade Courtyard drew a painted concept map over the clearing and sent players into separate rooms. The court, archive and summit now occupy three raised terraces in the original temple lot south of Jungle Ruins station. The main staircase and two side approaches meet the surrounding forest ground. Carved jaguar spouts, channels, pillars, paving, braziers, the ritual chest and the bronze wheel are individual game assets. The original supply cache still works.

Taking the sacrificial dagger wakes Sunspot and Nightglass on the archive terrace. Their paw seals open the summit gate. The Rainwright fights on the upper terrace and drops the Rainwheel Eye there. Older Wild Lands chamber saves move the party, encounter and loose items onto their corresponding terrace. The standalone Jungle Temple expedition retains its own rooms.

Desktop 1.2.282 was packaged from the modified `Wildbound_worlds` checkout at `17c883788fcd0096ef7fe855dfd7513015d6ddb3`. The normal-profile desktop shortcut `Wildbound Worlds (1.2.282).lnk` targets `Play Wildbound.cmd -BuildDirectory "dist\1.2.282\Wildbound-win32-x64"`. The package is `dist/1.2.282/Wildbound-win32-x64/Wildbound.exe`.

The versioned launcher identity check passed. The packaged executable reached the lobby with audio muted and zero renderer errors. The 22-check Electron walkthrough passed against both source and packaged game files, including the three approaches, quest progression, save restoration, legacy chamber migration and reward pickup. All 24 related regression checks passed. In-game captures are in `test-output/rainwheel-terrain/`. Physical controllers and multiplayer were not exercised in this pass.
