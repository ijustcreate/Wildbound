import test from 'node:test';
import assert from 'node:assert/strict';
import {LobbyPractice} from '../src/lobby-practice.mjs';
import {LOBBY_FLOOR,LOBBY_TV} from '../src/lobby-geometry.mjs';
import {newFrodo,FRODO,frodoInteraction} from '../src/lobby-board-cat.mjs';
import {tickFrodoFurniture,interruptFrodoFurniture} from '../src/lobby-frodo-furniture.mjs';

const practice=new LobbyPractice(),furniture=practice.house.furniture;
const options={furniture,blocked:(x,y,r)=>practice.blocked(x,y,r)};
const player=()=>({id:1,x:300,y:350,spawned:true,moving:false});
function cat(round=0,quiet=24){const s=newFrodo();Object.assign(s,{x:FRODO.x,y:FRODO.y,stage:'active',furniturePlay:{round,quiet,cooldown:0,phase:'',interrupted:false}});return s;}
function until(s,party,accept,cap=2000){
 for(let i=0;i<cap;i++){
  const prev={x:s.x,y:s.y};tickFrodoFurniture(s,.05,party,options);
  assert.ok(Math.hypot(s.x-prev.x,s.y-prev.y)<12,'cat has not teleported');
  assert.ok(s.x>=LOBBY_FLOOR.left&&s.x<=LOBBY_FLOOR.right&&s.y>=LOBBY_FLOOR.top&&s.y<=LOBBY_FLOOR.bottom);
  if(s.stage==='furniture-play'){
   assert.equal(frodoInteraction(s),null,'never takes a furniture interaction');
   if(practice.blocked(s.x,s.y,6)){
    const j=s.furniturePlay.flight,perches=[s.furniturePlay.support,j?.source,j?.dest].filter(Boolean);
    assert.ok(perches.some(f=>s.x>=f.x-6&&s.x<=f.x+f.w+6&&s.y>=f.y-6&&s.y<=f.y+f.h+6&&s.elevation>=f.surfaceHeight-.02),'blocked footprint only while above a legitimate support');
   }
  }
  if(accept(s))return i;
 }
 assert.fail('finite scene timed out: '+s.furniturePlay.phase);
}

test('quiet activity only starts on active, unoccupied cat with idle party and a 24s dwell',()=>{
 const p=player(),s=cat(0,0);
 for(let i=0;i<400;i++){assert.equal(tickFrodoFurniture(s,.05,[p],options),false);}
 p.moving=true;assert.equal(tickFrodoFurniture(s,.05,[p],options),false);assert.equal(s.furniturePlay.quiet,0);
 p.moving=false;s.followOwner=1;s.furniturePlay.quiet=25;assert.equal(tickFrodoFurniture(s,.05,[p],options),false);
 delete s.followOwner;p.panel='board';assert.equal(tickFrodoFurniture(s,.05,[p],options),false);
 p.panel=null;s.furniturePlay.quiet=25;assert.equal(tickFrodoFurniture(s,.05,[p],options),true);
 assert.equal(s.stage,'furniture-play');
});

test('actual Gameboard hop uses its support surface, front depth, and a physical hop-down',()=>{
 const s=cat(),p=player();let peak=0,landed=false;
 until(s,[p],s=>{
  peak=Math.max(peak,s.elevation||0);
  if(s.furniturePlay.phase==='rest'){
   const f=s.furniturePlay.support;
   assert.equal(f.id,'board');assert.equal(s.elevation,f.surfaceHeight);
   assert.ok(s.depthFloor>f.y+f.h);assert.equal(s.perchPose,'sit');landed=true;
  }
  return s.stage==='back-to-stand';
 });
 assert.ok(landed&&peak>18);assert.equal(s.elevation,0);
 assert.equal(s.depthFloor,undefined);assert.equal(s.perchPose,undefined);assert.ok(s.path.length);
});

test('quiet chair sequence hops across all three physical lobby seats above their depths',()=>{
 const s=cat(1),p=player(),seats=[];
 until(s,[p],s=>{
  const f=s.furniturePlay.support;
  if(s.furniturePlay.phase==='on-support'&&f&&!seats.includes(f.id)){
   seats.push(f.id);assert.equal(s.elevation,f.surfaceHeight);assert.ok(s.depthFloor>f.y+f.h);
  }
  return s.stage==='back-to-stand';
 });
 assert.deepEqual(seats,['hop-stool','hop-ottoman','hop-bench']);assert.equal(s.elevation,0);
});

test('TV has real top support, horizontal pacing, draped perch and animated tail before descending',()=>{
 const s=cat(2),p=player(),positions=[],flicks=new Set();let peak=0;
 until(s,[p],s=>{
  peak=Math.max(peak,s.elevation||0);
  if(s.furniturePlay.phase==='tv-pace'){
   assert.equal(s.elevation,LOBBY_TV.height);
   assert.ok(s.x>=LOBBY_TV.x&&s.x<=LOBBY_TV.x+LOBBY_TV.w);positions.push(s.x);
   assert.ok(s.depthFloor>LOBBY_TV.y+LOBBY_TV.h);
  }
  if(s.perchPose==='drape'){
   assert.equal(s.furniturePlay.support.id,'television');assert.equal(s.elevation,LOBBY_TV.height);
   assert.ok(s.tailFlick>=0&&s.tailFlick<1);flicks.add(s.tailFlick.toFixed(2));assert.equal(s.moving,false);
  }
  return s.stage==='back-to-stand';
 });
 assert.ok(peak>LOBBY_TV.height);assert.ok(Math.max(...positions)-Math.min(...positions)>55);
 assert.ok(flicks.size>10);assert.equal(s.perchPose,undefined);assert.equal(s.tailFlick,undefined);
});

test('human opens furniture action while perched: idempotent interrupt, nonblocking arc down and physical route to stand',()=>{
 const s=cat(2),p=player();
 until(s,[p],s=>s.perchPose==='drape');
 p.panel='television';p.x=s.x;p.y=s.y;
 assert.equal(interruptFrodoFurniture(s),true);assert.equal(interruptFrodoFurniture(s),true);
 assert.equal(frodoInteraction(s),null);let descending=false;
 until(s,[p],s=>{if(s.furniturePlay.phase==='flight')descending=true;return s.stage==='back-to-stand';});
 assert.ok(descending);assert.equal(s.elevation,0);assert.equal(s.depthFloor,undefined);
 assert.equal(s.path.at(-1).x,FRODO.x);assert.equal(s.path.at(-1).y,FRODO.y);
 assert.equal(p.panel,'television');assert.equal(interruptFrodoFurniture(s),false);
});

test('human interruption during takeoff still lands then descends, with cooldown against immediate repetition',()=>{
 const s=cat(),p=player();
 until(s,[p],s=>s.furniturePlay.phase==='flight'&&s.elevation>4);
 p.panel='board';interruptFrodoFurniture(s);
 until(s,[p],s=>s.stage==='back-to-stand');
 assert.equal(s.elevation,0);assert.equal(s.furniturePlay.phase,'');
 s.stage='active';s.x=FRODO.x;s.y=FRODO.y;p.panel=null;s.furniturePlay.quiet=30;
 assert.equal(tickFrodoFurniture(s,.05,[p],options),false);
});
