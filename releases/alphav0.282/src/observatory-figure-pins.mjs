// Pixel landmarks in the original 128-pixel atlas engravings, paired
// with Hipparcos IDs. Register strong anatomical landmarks only: forcing
// every chart vertex onto a stylized illustration can fold fish, crab
// limbs, and cloth. All chart lines still join every real star exactly.
export const figurePins={
 Aqr:[[31,47,109074],[48,41,106278],[37,95,112961],[24,106,114341]],
 Ari:[[92,41,9884],[76,27,8903],[25,86,13209]],
 Cnc:[[23,30,44066],[99,32,40526],[63,72,42911]],
 Cap:[[23,40,100027],[26,76,100345],[101,70,107556],[70,96,105881]],
 Gem:[[40,20,36850],[70,20,37826],[32,114,29655],[69,115,31681]],
 Leo:[[98,31,47908],[82,27,50335],[89,58,49583],[93,75,49669],[53,55,54872],[48,76,54879],[23,31,57632]],
 Lib:[[66,28,74785],[33,89,72622],[100,89,76333]],
 Oph:[[53,16,86032],[23,95,79593],[93,98,89962]],
 Ori:[[56,29,26207],[21,109,24436],[81,99,27366]],
 // The upper fish, lower fish and the cord's knot are sufficient to
 // preserve both silhouettes. Do not collapse all the Circlet stars
 // onto the fish's head (its small chart circle is not the full fish).
 Psc:[[85,29,5742],[34,94,116771],[103,68,9487]],
 Sgr:[[108,42,88635],[99,48,89931],[100,67,90185],[99,23,90496],[58,42,92855],[42,109,95241],[26,103,95347]],
 // Trace the actual curved body into the tail and stinger, rather than
 // drawing the chart's long tail through the empty space inside the curl.
 Sco:[[34,84,78401],[60,67,80763],[89,50,82396],[99,26,82729],[70,12,86228],[66,35,85927]],
 // Two horns and the eye/Hyades V, with one strong western body anchor.
 Tau:[[95,43,21421],[118,16,26451],[82,13,25428],[70,56,20205],[27,67,16083],[22,107,16852]],
 Vir:[[60,20,57757],[96,48,65474],[28,117,72220],[62,45,63090]],
};
