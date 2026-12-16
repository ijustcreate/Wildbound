# Christmas resident faces and wardrobe · BUG-00271–272

Modified source on Wildbound_worlds at e8e9ed35. No release, executable, launcher, shortcut or save changes. Source tests use isolated muted Electron profiles.

Several visitors shared a face, curls and a striped scarf at gameplay size. The existing player rig now attaches resident-specific art at the head and between chest and pelvis. Christmas-only layer ordering keeps hems and beards visible. The town Santa uses a separate cap and coat treatment without editing the collectible gear. Snowcap, Max and Rudolph keep their custom drawing paths. Updated the dialogue zoom for Yukon and Buddy.

The local reference search returned no Christmas-specific reviews. Used the supplied cast, the earlier character study 7u6mjucealy31.png and the pre-change native captures in test-output/holiday-routines/before. The face and coat colors come from the existing roles. No imported character pixels.

Review scripts
- verify-holiday-routines.cjs captures the Christmas roster, a walking sheet across eight directions, and the carolers at a door. It advances a full day per town and checks that talking stops movement.
- verify-holiday-cast.cjs covers the live dialogue portraits and gesture loops. The first check caught a clipped hat on Yukon. The second camera framing includes his pom-pom.
- No hardware, packaged release or performance benchmark.
Final source runs of both scripts exited 0 with no reported issues. Reviewed the 16-character sheet and the choir view.
