import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {OUTFIT_BENCH,nearOutfitKeeper} from '../src/outfit-keeper-station.mjs';
import {roomBlocked,ROOM_STATIONS} from '../src/shops.mjs';
import {tickStorageRoom} from '../src/storage-room.mjs';
import {hemmingVisitPose,hemmingView} from '../src/outfit-keeper-art.mjs';
test('tailor table occupies lower right, with a clear approach from central aisle and station clearance',()=>{
 assert.ok(roomBlocked(OUTFIT_BENCH.x,OUTFIT_BENCH.y));
 assert.ok(roomBlocked(ROOM_STATIONS.vending.x,ROOM_STATIONS.vending.y));
 assert.ok(OUTFIT_BENCH.x>192&&OUTFIT_BENCH.y===214);assert.equal(OUTFIT_BENCH.scale,.7);assert.equal(OUTFIT_BENCH.halfW,31);assert.ok(OUTFIT_BENCH.x+OUTFIT_BENCH.halfW<295);assert.ok(OUTFIT_BENCH.y+OUTFIT_BENCH.halfH<=218);
 assert.ok(ROOM_STATIONS.vending.x>=270&&ROOM_STATIONS.vending.y<150);
 for(const x of [160,180,195])assert.ok(!roomBlocked(x,160));
 const p={roomX:OUTFIT_BENCH.x,roomY:OUTFIT_BENCH.y-23};assert.ok(!roomBlocked(p.roomX,p.roomY));assert.ok(nearOutfitKeeper(p));
 assert.ok(!nearOutfitKeeper({roomX:ROOM_STATIONS.vending.x,roomY:ROOM_STATIONS.vending.y+22}));assert.ok(!roomBlocked(OUTFIT_BENCH.x,OUTFIT_BENCH.y-26));assert.ok(!nearOutfitKeeper({roomX:285,roomY:159}));
});
test('actual storage movement interaction opens tailor dialogue at clear approach',()=>{
 const game=new Game(),p=game.addPlayer('keyboard');let opened=false;
 game.openOutfitKeeper=hero=>{assert.equal(hero,p);opened=true;return true;};
 p.room='test-storage';game.portals.push({id:'test-storage',owner:p.id});p.roomX=OUTFIT_BENCH.x;p.roomY=OUTFIT_BENCH.y-23;
 tickStorageRoom(game,p,{},.05,true);assert.ok(opened);
});
test('guests cannot access the room owner outfit keeper',()=>{
 const g=new Game(),owner=g.addPlayer('keyboard'),guest=g.addPlayer('pad:0');
 g.openOutfitKeeper=()=>assert.fail('guest opened a personal wardrobe');
 let notice='';g.message=text=>notice=text;
 Object.assign(owner,{room:'test-storage',roomX:180,roomY:160});
 Object.assign(guest,{room:'test-storage',roomX:OUTFIT_BENCH.x,roomY:OUTFIT_BENCH.y-23});
 g.portals.push({id:'test-storage',owner:owner.id});
 tickStorageRoom(g,guest,{},.05,true);assert.match(notice,/own storage room/);
});
test('Hemming flies from actual previous position then sews the rear and front of the same form',()=>{
 const xs=[215,247,279],from={x:215,y:169,depth:1},target=2;
 const enter=hemmingVisitPose(xs,target,0,0,from),mid=hemmingVisitPose(xs,target,0,.5,from),rear=hemmingVisitPose(xs,target,0,1.5,from),front=hemmingVisitPose(xs,target,0,4,from);
 assert.equal(enter.x,from.x);assert.ok(mid.x>from.x&&mid.x<rear.x);assert.ok(mid.moving&&!mid.working);
 assert.ok(rear.depth<0&&rear.working&&rear.face===-1);
 assert.ok(front.depth>0&&front.working&&front.face===-1);
 assert.ok(front.y>rear.y);
 const cross=hemmingVisitPose(xs,target,0,2.75,from);assert.ok(cross.moving&&!cross.working);
});
test('only alternating visits rotate the currently tended mannequin through all eight native facings',()=>{
 const xs=[215,247,279],from={x:247,y:169,depth:-1},directions=new Set();
 for(let i=0;i<100;i++){const time=2.2+i*1.04/99;directions.add(hemmingVisitPose(xs,1,1,time,from).direction);assert.equal(hemmingVisitPose(xs,1,0,time,from).direction,0);}
 assert.equal(directions.size,8);assert.equal(hemmingVisitPose(xs,1,1,4,from).direction,0);
});
test("Hemming reveals the back and wing roots on the viewer side of the forms",()=>{
 const xs=[215,247,279],from={x:247,y:167,depth:-1};
 for(const visit of [0,1,2,3]){
  const far=hemmingVisitPose(xs,1,visit,1.5,from),near=hemmingVisitPose(xs,1,visit,4,from);
  assert.equal(far.view,"front");assert.equal(near.view,"rear");
  assert.equal(hemmingView(0),"side");assert.equal(hemmingView(-.22),"side");
 }
});
