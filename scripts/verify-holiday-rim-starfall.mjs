import assert from 'node:assert/strict';
import {HOLIDAY_CIRCLE,holidayWorldPoint,holidaySceneScale} from '../src/holiday-size.mjs';
import {HOLIDAY_ROOMS,HOLIDAY_ARRIVAL,holidayWorldBlocked,holidayWorldBounds} from '../src/holiday-layout.mjs';
import {launchStarfall,tickStarfall,starfallCircle} from '../src/redwood-starfall.mjs';

for(const id of Object.keys(HOLIDAY_ROOMS)){
 const {x,y,radius}=HOLIDAY_CIRCLE;
 const blocked=(point,r=0)=>{
  const p=holidayWorldPoint(id,point);
  return holidayWorldBlocked(id,p.x,p.y,r*holidaySceneScale(id));
 };
 const box=holidayWorldBounds(id);
 assert(Math.abs((box.right-box.left)-(box.bottom-box.top))<1e-8);
 assert(!blocked(HOLIDAY_ARRIVAL,7));
 let open=0;
 for(let degree=0;degree<360;degree++){
  const a=degree*Math.PI/180;
  const point=d=>({x:x+d*Math.cos(a),y:y+d*Math.sin(a)});
  assert(blocked(point(radius+1)));
  assert(blocked(point(radius-5),7));
  if(!blocked(point(radius-8),7))open++;
 }
 assert(open>260,id+' needs open space by the fog');
 console.log(id,open,'open approaches, 360 perimeter checks passed');
}

const caster={id:1,x:0,y:0,hp:100,faceX:1,faceY:0};
const game={players:[caster],time:0};
const {x,y,radius}=starfallCircle(caster);
const target=(dx,dy)=>({x:x+dx,y:y+dy,hp:100});
const rim=target(radius,0),outside=target(radius+1,0),ally={...target(0,0),faction:'ally'};
const actors=[rim,outside,ally,target(0,0),target(0,32)];
const shots=launchStarfall(game,caster,1,{x:1,y:0},32,actors,()=>true);
assert.equal(shots.length,22);
assert(shots.every(s=>s.damage===26&&Math.hypot(x-s.x,y-s.y)<=radius));
for(let dx=-radius;dx<=radius;dx++)for(let dy=-radius;dy<=radius;dy++){
 if(Math.hypot(dx,dy)>radius)continue;
 assert(shots.slice(0,19).some(s=>Math.hypot(s.x-x-dx,s.y-y-dy)<=s.radius),'uncovered point '+dx+','+dy);
}
const hits=new Set();
for(let i=0;i<50;i++){
 game.time+=.04;
 tickStarfall(game,()=>actors,actor=>hits.add(actor));
}
assert(hits.has(rim)&&hits.has(actors[3])&&hits.has(actors[4]));
assert(!hits.has(ally)&&!hits.has(outside));
console.log('Starfall covers the circle and respects its rim, allies and damage.');

