# Hot chocolate in the student compartment

BUG-00216. The renderer and pickup logic used one cup per table. The first standard table now has three separate cups at the children's seat offsets. The middle cup and the next table keep their original save keys. Short custom tables retain one cup.

Muted isolated Electron on modified source based on e8e9ed35 verified all three pickups from the table edge and the return to conversation in two orientations. The nearest passenger can obscure the middle cup when viewed down the length of the train. No numbered package was created.
