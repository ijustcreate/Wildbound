# Holiday cast · BUG-00245–248

Modified source on Wildbound_worlds at e8e9ed35. No package, shortcut or save changes. Run the source checks with the local Electron binary and --mute-audio. They use temporary profiles.

Some dialogue portraits fell through to a generic humanoid, including the polar bear and three turkeys. The room and conversation now use drawHolidayCast. It keeps existing resident rigs and visitor looks, adds timed hand poses and seasonal props, and draws the hosts and flock at their own scales. Named birds retain their costumes when carried. The personal question above Goodbye cues a gesture and an individual reply without changing quest progress. Pose and costume variations participate in the player frame cache.

Local reference studies 7u6mjucealy31.png and Witch-Pixel-Character-Sprite-Sheets-Pack.gif informed hat silhouettes and costume contrast. Compared the original in-game portraits with the new cast at portrait and town scales. No reference pixels imported.

Muted isolated Electron checks
- verify-holiday-cast.cjs covered all 35 distinct replies and portrait renders, 13 samples per gesture at fixed idle time including matching endpoints, and a town view in each world. Images under test-output/holiday-cast/after.
- verify-holiday-stories.cjs covered eight endings. verify-holiday-world.cjs covered travel, trades, turkey carry, chess and console interactions. verify-halloween-town.cjs checked town art and dialogue.
- No hardware controller, packaged release or frame rate assessment.
- verify-easter-residents.cjs passed costume attachment checks and the butterfly bell interaction through landing after aligning the fixture with the selected gameplay rig, scaled positions and current scene scale.
