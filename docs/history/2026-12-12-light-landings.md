# Light landings

On 39f32ce2 with local changes, the 220 ms contact timer held the Explorer in recovery even while running. Walking off furniture could reuse the previous jump's peak and drift.

Reset fall state on step-off and stop integrating impact speed at contact. Light impacts now return directly to ground steering and stride, with 75 ms of shallow recovery at rest. Higher impacts retain a stronger recovery. Dust and water still use the contact event.

32 tests passed across jump-feel, game-feel-moments, native-jump-polish, water-reflection-impacts, chicken-carry, storage-jump and window-jump. Muted isolated Electron sampled the Explorer and dust before and after at 60 Hz for 16, 32 and 80 unit drops and a running tap. No hardware playtest or package rebuild. Existing launchers and saves unchanged.
