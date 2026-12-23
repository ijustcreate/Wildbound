# North-up circular radar

User requested a fixed north-up circular minimap. Terrain and all markers stay aligned to cardinal directions; only the cyan player pointer rotates. Per-character enablement and cached terrain remain unchanged. Four unit tests cover eight facing directions, range and saved preference. Native verifier checks raster pixels outside the arrow stay identical after turning.
