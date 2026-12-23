# 2026-12-22 – Maple Town starter ward fog

Replaced the rectangular dotted blue-green boundary painter with the same stepped original-house mist silhouettes, colors, world-anchored vapor tiles and particles. The existing Maple collision bounds and exploration remain unchanged. The rear/north curtain is retained by the neighborhood's sorted render queue at the top boundary depth, exposing the avatar above it; the remaining sides draw as foreground. The larger Court contours are cached at eight animation samples per second and empty north-only foreground pass is omitted. No render work inside the fully visible center or after the ward opens.

Candidate native Electron audit: 18 actual starter scene checks pass (north/south/west/east/interior, unchanged boundary and original house ward), 0 console errors. Screenshots of open boundary roads verified the north player above the mist and south mist in front. Direct fog-only CPU samples: median 0.6 ms, p95 2.6 ms over 120 changing-phase draws. This is canvas command submission time, not presentation FPS. Nearby unit suite: 35/36; the independent encounter PCM asset count assertion (172 vs 173) failed identically on Alpha192 before changes.

Source-only isolated stage; packaged release and normal player testing handled by the release integrator. No live player saves changed.
