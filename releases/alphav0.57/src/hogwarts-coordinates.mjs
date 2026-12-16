export const HOGWARTS_TUNNEL_ROOM='hogwarts-tunnel';
export const HOGWARTS_GROUND_FLOOR='hogwarts-floor-1';
export const HOGWARTS_SECOND_FLOOR='hogwarts-floor-2';

export const HOGWARTS_ORIGIN=Object.freeze({x:10500,y:11000});
export const HOGWARTS_PLAN_SCALE=2;
export const HOGWARTS_ENTRY_BLUEPRINT=Object.freeze({x:749,y:678});

export const hogwartsWorldPoint=({x,y})=>({x:x+HOGWARTS_ORIGIN.x,y:y+HOGWARTS_ORIGIN.y});
export const hogwartsLocalPoint=({x,y})=>({x:x-HOGWARTS_ORIGIN.x,y:y-HOGWARTS_ORIGIN.y});
