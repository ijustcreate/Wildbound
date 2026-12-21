# Cemetery dust and wandering wisps

Glowing dust now collects in irregular patches with open spaces between them. Nearby wisps gently part the motes and carry them sideways as they pass. Dust placement stays stable in world space.

Four focused dust and mist tests passed. Four nighttime frames were reviewed in muted Electron, with no renderer errors. The same checks ran against the packaged source. The actual desktop executable passed a muted boot check.

Desktop build alphav0.169 was packaged from modified source at commit `2fff45927306ac7dc75eed9a2dd25be384430abd`. The shortcut `Wildbound (alphav0.169).lnk` targets `Play Wildbound.cmd` with the numbered build directory and uses the normal profile. The packaged cemetery source hash matched. The full test suite and hardware performance were not measured for this change.
