# Wild plant sword and forage interactions
- Native cactus and forest bushes use repeatable sword hits and a cut scar/particle response. Broken props stop colliding and persist in the expedition. Existing resource drops are not duplicated.
- Matching visible mushrooms (red agaric, porcini/foraged, or cave fungus) can be picked into inventory, using a nearest 34px contextual interact; mushroom monsters remain combat encounters. Full bags preserve plants.
- Native cactus shadow follows its upright branched dimensions.
- Verification: 4/4 focused Node tests and 4/4 muted actual Electron tests, including real melee action, real mushroom interaction, and full session reload. Evidence under test-output/wild-plant-harvest-native.
