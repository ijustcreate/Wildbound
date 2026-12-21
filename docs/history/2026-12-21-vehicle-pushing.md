# Vehicle pushing and reverse speed

Source changes for BUG-01043, BUG-01044 and BUG-01045. No desktop package or player profile was changed.

Ordinary vehicles now have stronger low-speed launch force that tapers away by 60 mph. The time machine keeps its existing acceleration and 88 mph crossing behavior. Reverse speed is capped at 26 mph for standard vehicles, subject to a lower custom limit.

When forward or reverse movement stalls against breakable structures, the bumper applies damage over time and caps the push at 5 mph. Trees and rocks respond to sustained contact as well. Cars use projected body collision checks, including the scheduled and parked Maple Court ice cream truck. Overlapping restored vehicles can separate.

Automated checks cover sustained wall contact at 30, 60 and 120 Hz, parked cars, the scheduled truck, reverse input and direction changes. Human driving feel and physical controller behavior remain unverified.
