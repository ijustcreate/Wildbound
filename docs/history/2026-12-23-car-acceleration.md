# Vehicle acceleration and reverse

Reduce low-speed forward acceleration (0–30) to 42.5% of the original ordinary-vehicle launch force, 47.5% for the DeLorean. Smooth cubic transition returns to the original force by 60; high-speed forward caps, steering and handling remain intact. Reverse cap rises 30% from 65 to 84.5 world units/s. The tiny velocity snap to zero now applies only when braking, without propulsion or with the engine off; a low-speed RV no longer stalls at 120Hz. Updated adjacent contact test time windows reflect the intentionally slower launch without relaxing collision assertions. No tiretrack changes in this release.

Matched 13 actual native vehicle samples: old 0→60 vs new 0→30 within 3.5%, including sedan 4.76→4.77s, pickup 5.49→5.51s, DeLorean 2.99→2.98s, RV 7.52→7.54s, truck 6.21→6.23s, van 6.97→6.73s and hover 1.95→1.90s. Existing time barrier and actual vehicle ice tests remain covered. No live saves touched.
