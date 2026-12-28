import {HOGWARTS_PLAN_SCALE,hogwartsWorldPoint} from './hogwarts-coordinates.mjs';

const at=(x,y)=>Object.freeze(hogwartsWorldPoint({x:x*HOGWARTS_PLAN_SCALE,y:y*HOGWARTS_PLAN_SCALE}));
const ringOrigin=at(49,811);

// Positions are absolute game-world units, including the Hogwarts floor origin.
export const HOGWARTS_DUELLING_CLUB=Object.freeze({
 room:'hogwarts-b1',
 roomName:'Duelling Club',
 ring:Object.freeze({...ringOrigin,w:153*HOGWARTS_PLAN_SCALE,h:50*HOGWARTS_PLAN_SCALE}),
 west:at(70,835),
 east:at(180,835),
 entrance:at(224,820),
 deskId:'duelling-club-desk',
 desk:at(198,784),
 deskApproach:at(198,798),
 keeper:at(180,796),
 rewardId:'duelling-club-reward',
 reward:at(217,778),
 rewardApproach:at(218,793),
 eventBoardId:'duelling-club-event-board',
 eventBoard:at(161,770),
 eventBoardApproach:at(161,788),
 spectator:at(206,879),
 rivals:Object.freeze([at(50,795),at(82,796),at(114,793),at(63,873),at(112,873),at(170,873)]),
});
