# Local interactions and visitor scale

Modified source at 2d01cb2e960de2c6227fb8cba0bb9d9606e6d5ce on Wildbound_worlds. No package or shortcut changes. All Electron probes used isolated muted profiles.

- BUG-00049. Rejected board interactions now explain the turn. Wilds hides the main toast, so a temporary player prompt shows the rejection. Electron verified a keyboard rejection and subsequent simulated controller roll.
- BUG-00050. Replaced shared footer interaction banners with compact actor-relative prompts using the existing castle collision layout. Ivo showed E and Y labels 16 pixels below the respective players, with only Y for the controller-owned view. Other locations were not individually playtested. Travel destinations and driving instructions retain context.
- BUG-00051 and BUG-00052. Puppet scale increased from .75 to .82. Custom human figures now scale at the feet. Front-facing native and 2x Electron comparisons showed 19–31 pixel puppets, a 34 pixel explorer and a 34 pixel bareheaded human. Hats add height. Spirits unchanged.
- BUG-00053. Broad ear contours now narrow with rotation and use back shading in rear views. Compared isolated ear layers at native and 4x across eight directions in Electron. Full walk cycle and portrait not visually reviewed.

Board, Alley, pitch, well, prompt and crypt tests ran. The crypt canvas stub lacked measureText, now supplied. The crypt rerun passed alongside visitor, resident, vehicle and prompt tests (41 passed). Final focused ear, prompt, vehicle and height checks passed (9). No hardware playtest.
