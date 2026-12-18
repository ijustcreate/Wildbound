import test from 'node:test';
import assert from 'node:assert/strict';
import {stationaryChess,ChessBackdrop} from '../src/chess-suspension.mjs';
const scene=()=>{const hero={id:1,hp:100,device:'keyboard',x:10,y:20};return {hero,world:{players:[hero],phase:'play',trainTest:{design:{wildLands:true}}}}};
test('solo chess on ordinary ground or seated at a fixed table can suspend the Wild Lands',()=>{
 const {world,hero}=scene();assert.equal(stationaryChess(world,hero,'garden-table'),true);hero.courtSeat='chair';assert.equal(stationaryChess(world,hero),true);
 world.players.push({id:2,hp:100});assert.equal(stationaryChess(world,hero),false);
});
test('moving supports, airborne actors and travel keep simulation alive',()=>{
 for(const key of ['trainRide','pirateRide','vehicleId','brinebellBoat','playLogId','divingBoardSupport','groundHeight','trainGround','stableHorseId','broomMount','jumpHeight','rvClimb','mountainDescent','slideX']){
  const {world,hero}=scene();hero[key]=1;assert.equal(stationaryChess(world,hero),false,key);
 }
 const {world,hero}=scene();assert.equal(stationaryChess(world,hero,'train:A:2'),false);
 world.trainTest.homesteadBoard={portal:{}};assert.equal(stationaryChess(world,hero),false);
 delete world.trainTest.homesteadBoard;world.worldTravel={};assert.equal(stationaryChess(world,hero),false);
});
test('backdrop paints at entry, resize, player relocation and reentry, without continuous rendering',()=>{
 const {world,hero}=scene(),backdrop=new ChessBackdrop();const draw=(active=true,w=1280)=>backdrop.update(active,world,hero,w,800,1);
 assert.equal(draw(),true);assert.equal(draw(),false);assert.equal(draw(true,900),true);assert.equal(draw(true,900),false);
 hero.x++;assert.equal(draw(true,900),true);draw(false);assert.equal(draw(true,900),true);
});
test('late terrain replies replace fallback scenery at bounded intervals while simulation stays asleep',()=>{
 const {world,hero}=scene(),backdrop=new ChessBackdrop();world.trainTest.streamCoverage={propPending:1};world.trainTest.terrainStream={ready:new Map(),generation:0,readyBytes:0};
 const draw=now=>backdrop.update(true,world,hero,1280,800,1,now);
 assert.equal(draw(0),true);assert.equal(draw(400),true);assert.equal(draw(500),false);
 world.trainTest.terrainStream.readyBytes=100;
 assert.equal(draw(600),false);assert.equal(draw(1000),true);assert.equal(draw(1500),false);
 world.trainTest.streamCoverage.propPending=0;world.trainTest.terrainStream.readyBytes=200;assert.equal(draw(2000),false);
});
