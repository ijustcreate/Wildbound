# Maple Court parking

BUG-00958 through BUG-00960. The special vehicles started together on the north road. Use the existing west-facing garage for the DeLorean and a new south-facing bay and driveway by the northeast house for the RV. Spread the pickups and three sedans around residential streets and the east driveway. Preserve saved fleet locations.

The first inspection exposed flowers on concrete and a sedan at the vendor stop. Relocated both, widened RV clearance and offset the coupe to allow driver exit. Existing Maple Court garage, driveway and curb renderers supplied the references. No new sprites.

57 Maple tests passed. Isolated muted source Electron on modified f9394947 showed all nine vehicles and exercised driver entry and exit at staged door points without renderer errors. No full driving tour, player save changes or desktop package.

BUG-00960 follow-up. Aligned all three street sedans and the black pickup with the asphalt edge. The gold car overlapped the sidewalk and the first green car rotation overcorrected the bend. Matched the projected wheel positions to the road tangent. Off-street vehicles and saved positions unchanged. All 17 fleet, street and walking tests passed, including wheel spacing. Muted isolated Electron showed all four vehicles and confirmed driver entry and exit at staged door points. Modified source f9394947, no new package.
