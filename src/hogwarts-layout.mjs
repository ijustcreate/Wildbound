import {HOGWARTS_FLOORS,hogwartsCastleBlocked} from './hogwarts-castle.mjs';
import {HOGWARTS_TUNNEL,hogwartsTunnelWalkable} from './hogwarts-tunnel.mjs';
import {movingStairsMap,movingStairsWalkable} from './hogwarts-moving-stairs.mjs';
import {DIVINATION_TOWER_MAP,HOGWARTS_DIVINATION_ROOM,divinationTowerWalkable} from './hogwarts-divination-room.mjs';
import {hogwartsLocalPoint,hogwartsWorldPoint} from './hogwarts-coordinates.mjs';
import {hearthBlocks} from './floo-footprint.mjs';
import {libraryFurnitureBlocked} from './hogwarts-library-life.mjs';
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
 if(museumBlocked(room,x,y,radius)||libraryFurnitureBlocked(room,point.x,point.y,radius))return true;
 if(room===HOGWARTS_DIVINATION_ROOM)return !divinationTowerWalkable(point.x,point.y,radius);
 if(movingStairsMap(room))return !movingStairsWalkable(room,point.x,point.y,radius,time);
 return room===HOGWARTS_TUNNEL_ROOM?(!hogwartsTunnelWalkable(point.x,point.y,radius)||HOGWARTS_TUNNEL.hearths.some(hearth=>hearthBlocks(hearth,point.x,point.y,radius))):
  hogwartsCastleBlocked(room,point.x,point.y,radius,design);
}

// A hearth landing must fit the explorer and lead to an open step on the same floor.
export function hogwartsExitClear(room,x,y,time,design){
 return [[0,1],[-1,0],[1,0],[0,-1]].some(([dx,dy])=>
  [0,8,16,24].every(step=>!hogwartsBlocked(room,x+dx*step,y+dy*step,9,time,design)));
}
export function recoverEmbeddedHogwartsWalker(g,p){
 const d=g.trainTest.design,room=d.activeRoom,time=g.trainTest.time;
 if(!hogwartsMap(room)||p.room||p.controlledFollowerId||p.jumpHeight||p.broomMount||
    !hogwartsBlocked(room,p.x,p.y,8,time,d))return false;
 for(let radius=4;radius<=40;radius+=4)for(let i=0;i<12;i++){
  const a=i*Math.PI/6,x=p.x+Math.cos(a)*radius,y=p.y+Math.sin(a)*radius;
  if(hogwartsExitClear(room,x,y,time,d)&&!g.players.some(q=>q!==p&&q.hp>0&&Math.hypot(q.x-x,q.y-y)<16)){
   p.x=x;p.y=y;return true;
  }
 }
 return false;
}

export function hogwartsHearths(){
 return [...Object.values(HOGWARTS_FLOORS),{id:HOGWARTS_TUNNEL_ROOM,hearths:HOGWARTS_TUNNEL.hearths}].flatMap(floor=>floor.hearths.map(hearth=>({
  ...hearth,...hogwartsWorldPoint(hearth),room:floor.id,
  approach:hogwartsWorldPoint(hearth.approach||hearth),
  landing:hogwartsWorldPoint(hearth.landing||{x:hearth.x,y:hearth.y+19}),
 })));
}
