# Wizard Chess team colors and phone New Game

Modified Wildbound_worlds checkout based on f9394947. Source only. No package, deployment, profile change or commit.

BUG-00993. Regular set hid the Black dye in the supplied mixed-army photo. Both teams now have a color button at the beginning of Options. Original preserves the existing 17-pixel carvings. Choosing a dye uses the army ramp with the original shading planes and inlay. The cached sprite and its fragments use the same palette. Normal chess keeps its original appearance. The first review found a cropped regular pawn portrait. Centered the carving and refresh the card and capture tray after dye changes.

BUG-00994. Phone New Game used the remaining space below inactive controls. It now uses the full dock until Cancel or selection. The initial landscape check split Morrow and hid difficulties. Switched to horizontal rows in landscape and widened the portrait cards. Inspected the supplied layouts and reran touch tests with an Undead White army and Regular Black army.

73 chess tests passed. WebKit iPhone emulation at 390×844, 375×667 and both landscape sizes covered tap targets, all three starts, Cancel preserving history, both color controls and constant board scale. Muted Electron covered both team selectors, color cycling and save/reopen, original and tinted sprites, compact rival layouts, and captures. Physical iPhone and controller unverified.
