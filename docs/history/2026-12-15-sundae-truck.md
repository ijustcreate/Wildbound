# Maple Court ice cream truck

BUG-00177, BUG-00218 and BUG-00219. Wildbound_worlds at e8e9ed35 with unrelated edits. Source only. Use npm start for normal-profile Electron. No package, shortcut, profile migration or commit.

The old van was a flat side view with a short timer and outdoor purchases. The replacement uses the car projection, wheel arches, wheels, shadow, glazing, seated driving pose and pixel shader with a custom box body. No matching truck in the local reference lookup. Used car-art.mjs, car-interior.mjs and the Maple Court sedan for scale. Rear steps open a walkable cutaway. Talk to Maisie, move between tubs and interact. Leave via the left steps. The truck is vendor-operated.

The first approach starts at 88 seconds of expedition time. At 100 seconds it parks north of the park for 300 seconds, extended while occupied. Maisie walks to the cab, turns into the westbound lane, exits and waits 300 seconds off map before returning. Collision is for the parked and boarding phases. Driving follows the road without traffic simulation.

42 targeted vehicle, Maple Court and story tests passed after a transient concurrent Reedwatch import failure cleared. Five story tests passed again after adding escape from a newly occupied parking bay. Muted isolated scripts/verify-neighborhood-stories.cjs passed 33 scripted checks including restoring inside, purchase, departure hold and return. The first sound assertion sampled a rest and now samples a note. Reviewed stills at test-output/neighborhood-stories/source including fleet, inside, walk, turn, drive. Used clock skips. Full continuous loop, audio mix, hardware and multiplayer unverified.
