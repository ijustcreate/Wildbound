import test from 'node:test';
import assert from 'node:assert/strict';
import {HOGWARTS_BALCONY_DROPS,hogwartsBalconyDrop} from '../src/hogwarts-balcony-drop.mjs';
import {hogwartsCastleBlocked,hogwartsCastleRoomAt} from '../src/hogwarts-castle.mjs';
import {hogwartsLocalPoint,hogwartsWorldPoint} from '../src/hogwarts-coordinates.mjs';

const upper='hogwarts-floor-2',lower='hogwarts-floor-1';
const drop=(x,y,dx,dy,canLand)=>hogwartsBalconyDrop(upper,hogwartsWorldPoint({x,y}),dx,dy,8,canLand);

test('both overlooks have a safe lower floor from all sides',()=>{
 const mainHall=[[1350,1280,1,0],[1656,1276,-1,0],[1410,1328,0,-1],[1504,1160,0,1]];
 const library=[[1260,454,1,0],[1752,454,-1,0],[1504,328,0,1],[1504,820,0,-1]];
 for(const [name,approaches,rooms] of [
  ['Main Hall, open below',mainHall,['Main Entry']],
  ['Library, open below',library,['Library','Library Corridor']],
 ])for(const [x,y,dx,dy] of approaches){
  assert.equal(hogwartsCastleBlocked(upper,x,y,8),false);
  const jump=drop(x,y,dx,dy);
  assert.ok(jump,`reachable from ${x},${y}`);
  assert.equal(jump.name,name);
  assert.equal(jump.to,lower);
  assert.deepEqual(jump.over,jump.landing);
  const point=hogwartsLocalPoint(jump.landing);
  assert.equal(hogwartsCastleRoomAt(upper,point.x,point.y),name);
  assert.ok(rooms.includes(hogwartsCastleRoomAt(lower,point.x,point.y)));
  assert.equal(hogwartsCastleBlocked(lower,point.x,point.y,8),false);
 }
});

test('a launch must head across a nearby overlook from walkable floor',()=>{
 assert.equal(drop(1350,1280,-1,0),null);
 assert.equal(drop(1350,1280,0,1),null);
 assert.equal(drop(1350,1310,.6,.8),null,'a diagonal that would pass outside the corner stays on its current floor');
 assert.equal(drop(1310,1280,1,0),null);
 assert.equal(drop(1390,1280,1,0),null,'a point with no upper floor is not a takeoff');
 assert.equal(drop(1420,1368,0,1),null,'an exterior wall is not an overlook');
 assert.equal(HOGWARTS_BALCONY_DROPS.length,2);
 for(const floor of [lower,'hogwarts-floor-3','hogwarts-b1','hogwarts-b2']){
  assert.equal(hogwartsBalconyDrop(floor,hogwartsWorldPoint({x:1350,y:1280}),1,0),null);
 }
 assert.ok(hogwartsBalconyDrop(upper,{...hogwartsWorldPoint({x:1350,y:1280}),faceX:1,faceY:0}));
});

test('a lower floor reservation can steer the landing or reject an occupied opening',()=>{
 const normal=drop(1350,1280,1,0);
 const permitted=point=>Math.hypot(point.x-normal.landing.x,point.y-normal.landing.y)>=20;
 const alternate=drop(1350,1280,1,0,permitted);
 assert.ok(alternate&&permitted(alternate.landing));
 assert.equal(drop(1350,1280,1,0,()=>false),null);
});
