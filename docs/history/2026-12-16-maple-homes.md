# Maple homes and garden access

Wildbound_worlds at 42689d83 with local changes. BUG-00510 through BUG-00514. Source only. No package, launcher, save or authored design changes. Normal source launch uses npm start.

The player roof was one broad plain surface. The warm timber and small divided panes in kD9Jtz.png informed the new cedar dormers. Kept the native hip planes, tile spacing, damage clipping and roof lift. Replaced stacked leaf discs with curved layered foliage on the original pot footprint. The two empty car bays use the villa concrete and wear with parking guides, hazard sills and wall tools. Corrected a wood strip painting over the south bay by sorting the slab with the lot objects. Added window boxes and dusk lighting on the second review.

Each of the eight houses has a garden-facing opening, including three south side exits. New sections append after existing geometry so unrelated damage keys stay stable. The original front-only interaction now selects the nearby threshold. Maple fences take two ordinary sword hits per section. Damage is still speed dependent for cars. Repainting damaged spans clears elevated rails as well as ground collision.

Run node scripts/verify-maple-homes.cjs for muted temporary Electron checks. Reviewed the court, eight rooms and door prompts, both garages, the plant and villa by day, and the villa at night. All eight round trips, a pair of sword hits and a car bumper impact passed with player and car clearance and no renderer errors. The harness invokes combat and impact handlers directly. No manual controller run, exhaustive custom layout check or package verification.
The 122-test run found one ordinary fence crack regression. Scoped span repainting to court fences and reran the affected suites. All 31 passed.
