# Fleet handling

BUG-00953. Modified source based on f9394947, Wildbound_worlds. No package, launcher or player profile change.

The previous flat acceleration and exponential coast drag made most cars reach 88 mph in about 1.5 seconds and lose over 80% of their speed in one second off throttle. The shared vehicle controller now applies speed-dependent drive, rolling resistance, aerodynamic drag, class-specific brakes and speed-sensitive steering. Hard turns cost speed. Reverse tops out at 18 mph. The skiff keeps its separate movement. Hovercars retain a quick launch. Forward speed limits and the 88 mph threshold are unchanged.

This replaces the earlier Maple West acceleration figures. At 60 Hz on dry ground, simulated 0–60 mph took about 3.0 seconds in the time machine, 5.4 in a sedan, 6.2 in a pickup and 8.5 in the RV. The muted source Electron check measured 97 steps of 50 ms and 581 world units to 88 mph. In the same three-second run, sedan, pickups and RV reached 35, 30 and 22 mph respectively. One second of coasting reduced those readings to 30, 26 and 18 mph.

The 31 focused Node checks cover vehicle handling, repairs, collisions, fleet, water and museum relics. The Electron survey stages starting positions and exercises braking, exit, repeated jumps, split views, both seats and the Wilds flash. Keyboard and simulated pad checks include 30 and 120 Hz. No physical controller drive or subjective player assessment.
