# Headwear seams in scaled previews

The 4.1× inventory preview exposed antialiased edges between independently
painted cells. The shared headwear path now draws solid pixel layers into
tightly cropped native canvases before nearest-neighbor scaling. A 256-entry
cache separates views, palettes, icons and pumpkin ember states. Crown
particles remain live. Recording pens retain rectangle output.

Muted, isolated Electron from modified source at 39f32ce2 passed
scripts/verify-headwear-seams.cjs. Across five items, eight views and one icon
each at six scales, partially transparent samples fell from 54,625 to zero.
All 45 native images matched rectangle output. Fractional translation and
ember changes passed. The full character still includes other partial-alpha
pixels. No global renderer or camera changes were made.

scripts/verify-headwear-glasses.cjs now inspects the selected gameplay rig
and passed 392 editable head captures. The headwear, gear-art, live-edit
headwear and Christmas Node suites passed 42 tests. No packaged build,
performance benchmark or console verification was performed.
