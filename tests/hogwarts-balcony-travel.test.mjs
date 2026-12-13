import assert from 'node:assert/strict';
import test from 'node:test';
import {Game} from '../src/core.mjs';
import {expeditionRoom,withExpeditionLayer} from '../src/expedition-player-layers.mjs';
import {isHogwartsBalconyDropping} from '../src/hogwarts-balcony-travel.mjs';
import {hogwartsBalconyPetPose} from '../src/hogwarts-balcony-companions.mjs';
import {hogwartsCastleRoomAt} from '../src/hogwarts-castle.mjs';
import {HOGWARTS_GROUND_FLOOR as lower,HOGWARTS_SECOND_FLOOR as upper,hogwartsLocalPoint,hogwartsWorldPoint} from '../src/hogwarts-layout.mjs';
import {restoreSession,saveSession} from '../src/session.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {switchWildLandsLayer} from '../src/wild-lands-world.mjs';
import {restoreHunterPet} from '../src/hunter-pets.mjs';
import {ensureScoobyPet} from '../src/scooby-pet.mjs';
import {stationOwlFor} from '../src/station-owls.mjs';

function gallery(){
 const game=new Game(()=>.35,{deferWorld:true});
 game.addPlayer('keyboard','Observer');
 game.addPlayer('pad:1','Jumper');
 game.phase='play';game.openingBoard=false;game.persist=()=>{};
 assert.ok(enterWildLands(game,{persistent:true}).ok);
 game.trainTest.preparing=false;
 switchWildLandsLayer(game,upper);
 const [observer,jumper]=game.players;
 Object.assign(observer,hogwartsWorldPoint({x:1342,y:1238}));
 Object.assign(jumper,hogwartsWorldPoint({x:1355.5,y:1280}),{faceX:1,faceY:0});
 return {game,observer,jumper};
}

test('the second explorer can launch from the rail itself and keeps a separate floor after reload',()=>{
 const {game,observer,jumper}=gallery();
 const place={x:observer.x,y:observer.y},hp=jumper.hp;
 game.update(.05,{'pad:1':{jump:true,x:1}});
 assert.ok(isHogwartsBalconyDropping(game,jumper));
 for(let i=0;i<18;i++)game.update(.05,{});
 assert.equal(expeditionRoom(game,observer),upper);
 assert.equal(expeditionRoom(game,jumper),lower);
 assert.equal(game.trainTest.design.activeRoom,upper);
 assert.deepEqual({x:observer.x,y:observer.y},place);
 assert.equal(jumper.jumpHeight,0);
 assert.equal(jumper.hp,hp);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
 const [,restoredJumper]=restored.players;
 assert.equal(expeditionRoom(restored,restoredJumper),lower);
 withExpeditionLayer(restored,lower,()=>{
  const {x,y}=hogwartsLocalPoint(restoredJumper);
  assert.equal(hogwartsCastleRoomAt(lower,x,y),'Main Entry');
  assert.equal(restored.blocked(restoredJumper.x,restoredJumper.y,9),false);
 });
});

for(const companion of ['wolf','scooby'])test(companion+' and the owl vault, save clear ground and land after their owner',()=>{
 const {game,jumper}=gallery();
 if(companion==='wolf')jumper.hunterPet=Object.assign(restoreHunterPet({kind:'wolf'}),hogwartsWorldPoint({x:1328,y:1290}));
 jumper.npcQuests??={};
 if(companion==='scooby')jumper.npcQuests.scoobyPet={active:true};
 jumper.npcQuests.snowy_owl={active:true};
 const scooby=ensureScoobyPet(game,jumper);
 game.update(.025,{});
 const snowyOwl=stationOwlFor(game,jumper);
 const pets=[jumper.hunterPet??scooby,snowyOwl],events=new Map(pets.map(pet=>[pet,{}]));
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 game.update(.025,{'pad:1':{jump:true,x:1}});
 let ownerLanded,checkedCheckpoint=false;
 for(let frame=0;frame<80;frame++){
  game.update(.025,{});
  const time=game.trainTest.time;
  if(expeditionRoom(game,jumper)===lower&&!isHogwartsBalconyDropping(game,jumper))ownerLanded??=time;
  for(const pet of pets){
   const pose=hogwartsBalconyPetPose(game,pet),record=events.get(pet);
   if(pose?.phase==='vault'){
    record.vault??=time;
    assert.equal(pose.room,upper);
    assert.ok((pose.actor.jumpHeight||pose.actor.owlHeight)>0);
   }
   if(pose?.phase==='fall'){
    record.fall??=time;
    assert.equal(pose.room,lower);
    assert.ok((pose.actor.jumpHeight||pose.actor.owlHeight)>0);
   }
   if(!pose&&record.fall)record.landed??=time;
  }
  if(!checkedCheckpoint&&expeditionRoom(game,jumper)===lower&&pets.some(pet=>hogwartsBalconyPetPose(game,pet))){
   const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
   withExpeditionLayer(restored,lower,()=>{
    const restoredOwner=restored.players.find(player=>player.id===jumper.id);
    const savedPet=companion==='wolf'?restoredOwner.hunterPet:restoredOwner.scoobyPet;
    assert.equal(restored.blocked(savedPet.x,savedPet.y,8),false);
   });
   checkedCheckpoint=true;
  }
 }
 assert.ok(checkedCheckpoint);
 for(const pet of pets){
  const record=events.get(pet);
  assert.ok(record.vault<record.fall&&record.fall<record.landed&&record.landed>ownerLanded);
  assert.equal(pet.jumpHeight,0);
  assert.ok(distance(jumper,pet)<80);
 }
 assert.notEqual(events.get(pets[0]).vault,events.get(pets[1]).vault);
});
