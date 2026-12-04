import {HOGWARTS_FLOORS,hogwartsCastleBlocked} from './hogwarts-castle.mjs';
import {HOGWARTS_TUNNEL,hogwartsTunnelWalkable} from './hogwarts-tunnel.mjs';
import {movingStairsMap,movingStairsWalkable} from './hogwarts-moving-stairs.mjs';
import {DIVINATION_TOWER_MAP,HOGWARTS_DIVINATION_ROOM,divinationTowerWalkable} from './hogwarts-divination-room.mjs';
import {hogwartsLocalPoint,hogwartsWorldPoint} from './hogwarts-coordinates.mjs';
import {museumBlocked} from './museum-exhibits.mjs';
import {greenhouseWalkable,hogwartsGreenhouseMap} from './hogwarts-greenhouses.mjs';
export {HOGWARTS_ORIGIN,hogwartsLocalPoint,hogwartsWorldPoint} from './hogwarts-coordinates.mjs';

import {HOGWARTS_TUNNEL_ROOM} from './hogwarts-coordinates.mjs';
export {HOGWARTS_GROUND_FLOOR,HOGWARTS_SECOND_FLOOR,HOGWARTS_TUNNEL_ROOM} from './hogwarts-coordinates.mjs';

export function hogwartsMap(room){
 if(room===HOGWARTS_DIVINATION_ROOM)return DIVINATION_TOWER_MAP;
 const greenhouse=hogwartsGreenhouseMap(room);
 if(greenhouse)return greenhouse;
 return room===HOGWARTS_TUNNEL_ROOM?HOGWARTS_TUNNEL:
  Object.hasOwn(HOGWARTS_FLOORS,room)?HOGWARTS_FLOORS[room]:movingStairsMap(room);
}

export const inHogwarts=g=>!!hogwartsMap(g.trainTest?.design.activeRoom);

export function hogwartsBlocked(room,x,y,radius,time=0,design){
 const point=hogwartsLocalPoint({x,y});
 const greenhouse=hogwartsGreenhouseMap(room);
 if(greenhouse)return !greenhouseWalkable(greenhouse,point.x,point.y,radius);
 if(museumBlocked(room,x,y,radius))return true;
 if(room===HOGWARTS_DIVINATION_ROOM)return !divinationTowerWalkable(point.x,point.y,radius);
 if(movingStairsMap(room))return !movingStairsWalkable(room,point.x,point.y,radius,time);
 return room===HOGWARTS_TUNNEL_ROOM?!hogwartsTunnelWalkable(point.x,point.y,radius):
  hogwartsCastleBlocked(room,point.x,point.y,radius,design);
}

export function hogwartsHearths(){
 return Object.values(HOGWARTS_FLOORS).flatMap(floor=>floor.hearths.map(hearth=>({
  ...hearth,...hogwartsWorldPoint(hearth),room:floor.id,
  approach:hogwartsWorldPoint(hearth.approach||hearth),
  landing:hogwartsWorldPoint(hearth.landing||{x:hearth.x,y:hearth.y+19}),
 })));
}
