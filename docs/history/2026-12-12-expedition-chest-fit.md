# Expedition and starter chest fit

Source checkout Wildbound_worlds at 39f32ce2 with local changes. Expedition rows ran over the parchment curl and the frame joined at mismatched notches. Shorter rows, a raised corner close control and a join between straight rails keep the frame clear. The starter chest used a fixed header and estimated slot size that forced scrolling. Its desktop height now caps at 520px with a 28px header. Slot sizing uses remaining container space, including when paging or showing a notice.

Muted isolated Electron checks passed in verify-expedition-fit.cjs for all modes, directional selection, 1280x900 and 800x600 including paired menus. verify-starter-chest.cjs checked the existing chest-first navigation, simulated controller transfers and 56 visible slots without scrolling at 1280x850, 780x600 and 600x430, plus notice and pagination. No physical controller or touch device test. No packaged build or launcher changes.
