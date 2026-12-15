import assert from 'node:assert/strict';
import test from 'node:test';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enterShackTunnel} from '../src/hogwarts-travel.mjs';
import {SCOOBY_PAW_LAYOUT} from '../src/scooby-paw-layout.mjs';
import {SCOOBY_CASES} from '../src/scooby-case-layout.mjs';
import {scoobyCaseStage,scoobyPawVisualState,tickScoobyTunnel} from '../src/scooby-tunnel-cases.mjs';
import {activeScoobyPet,ensureScoobyPet,SCOOBY_SNACK} from '../src/scooby-pet.mjs';
import {MYSTERY_MACHINE_KEY} from '../src/mystery-machine-items.mjs';
import {trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {npcDialogueView} from '../src/npc-quests.mjs';
import {BACKPACK_SLOTS,count} from '../src/items.mjs';
import {restoreSession,saveSession} from '../src/session.mjs';

function setup(){
 const game=new Game(()=>.42,{deferWorld:true}),player=game.addPlayer('keyboard','Scooby case player');
 game.persist=()=>{};game.onSound=()=>{};game.openingBoard=false;
 assert.ok(enterWildLands(game,{persistent:true}).ok);
 game.trainTest.preparing=false;
 assert.ok(enterShackTunnel(game,player));
 assert.equal(game.trainTest.design.activeRoom,'hogwarts-tunnel');
 return {game,player};
}

function useAt(game,player,point){
 Object.assign(player,{x:point.x,y:point.y,previousInput:{},consumeInput:false,jumpHeight:0});
 assert.ok(trainInteraction(game,player),`${point.x},${point.y}`);
}

function choose(game,player,action){
 const index=npcDialogueView(game,player).choices.findIndex(option=>option.action===action);
 assert.ok(index>=0,action);
 game.inventoryAction(player,`choice:${index}`);
}

function update(game,seconds){
 for(let elapsed=0;elapsed<seconds;elapsed+=.02)game.update(.02,{});
}

test('Scooby opens the paw chamber and the three case rewards unlock in order across exits and reloads',()=>{
 let {game,player}=setup();
 const {platform,doors}=SCOOBY_PAW_LAYOUT;
 useAt(game,player,doors[0].approach.world);
 assert.deepEqual(scoobyPawVisualState(game).open,[false,false,false]);
 (player.npcQuests??={}).scoobyPet={active:true};
 const dog=ensureScoobyPet(game,player);
 assert.ok(dog);
 useAt(game,player,platform.world);
 update(game,2);
 assert.deepEqual(scoobyPawVisualState(game),{pawActive:true,open:[true,false,false]});
 useAt(game,player,doors[1].approach.world);
 assert.equal(game.trainTest.design.activeRoom,'hogwarts-tunnel');

 const rooms=Object.values(SCOOBY_CASES);
 for(const [index,room] of rooms.entries()){
  useAt(game,player,doors[index].approach.world);
  assert.equal(game.trainTest.design.activeRoom,room.id);
  if(index===0){
   useAt(game,player,room.exit);
   assert.equal(game.trainTest.design.activeRoom,'hogwarts-tunnel');
   useAt(game,player,doors[0].approach.world);
  }
  useAt(game,player,room.friends.fred);choose(game,player,'briefing');
  for(const clue of room.clues){
   const currentDog=activeScoobyPet(player);
   Object.assign(currentDog,{x:clue.x+30,y:clue.y,swimming:false});
   useAt(game,player,clue);
   if(clue===room.clues.at(-1))update(game,1.5);
  }
  assert.equal(scoobyCaseStage(game).clues.length,3);
  if(index===1){
   game=restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
   game.persist=()=>{};game.onSound=()=>{};game.trainTest.preparing=false;player=game.players[0];
   assert.equal(game.trainTest.design.activeRoom,room.id);
   assert.equal(scoobyCaseStage(game).clues.length,3);
  }
  useAt(game,player,room.friends.velma);
  for(const clue of room.clues){
   choose(game,player,'note:'+clue.id);
   assert.equal(npcDialogueView(game,player).title,clue.name);
   choose(game,player,'back');
  }
  choose(game,player,'question');
  const question=npcDialogueView(game,player);
  for(const wrong of question.choices.filter(option=>option.action.startsWith('retry:'))){
   choose(game,player,wrong.action);
   assert.notEqual(npcDialogueView(game,player).text,question.text);
   assert.equal(scoobyCaseStage(game).stage,'search');
  }
  choose(game,player,'deduce');
  useAt(game,player,room.friends.fred);choose(game,player,'prepare');
  useAt(game,player,room.trap);tickScoobyTunnel(game);
  let villain=game.enemies.find(enemy=>enemy.scoobyCaseBoss===room.id);
  assert.ok(villain?.hp>0);
  if(index===1){
   player.invuln=0;
   game.hurt(player,10000,villain);
   assert.ok(player.hp>0);
   assert.equal(scoobyCaseStage(game).stage,'ready');
   assert.ok(Math.hypot(player.x-room.arrival.x,player.y-room.arrival.y)<30);
   useAt(game,player,room.trap);tickScoobyTunnel(game);
   villain=game.enemies.find(enemy=>enemy.scoobyCaseBoss===room.id);
   assert.ok(villain?.hp>0);
  }
  if(index===0){
   const {x,y}=room.clues[0];
   Object.assign(player,{x,y});
   Object.assign(activeScoobyPet(player),{x,y});
   update(game,2.5);
  }else if(index===1){
   useAt(game,player,room.clues[2]);
   assert.equal(scoobyCaseStage(game).cue,1);
   game=restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
   game.persist=()=>{};game.onSound=()=>{};game.trainTest.preparing=false;player=game.players[0];
   tickScoobyTunnel(game);
   useAt(game,player,room.clues[1]);
  }else{
   useAt(game,player,room.clues[0]);
   assert.equal(scoobyCaseStage(game).cue,0);
   for(const i of [1,2,0])useAt(game,player,room.clues[i]);
  }
  assert.ok(!game.enemies.some(e=>e.scoobyCaseBoss===room.id));
  assert.equal(scoobyCaseStage(game).stage,'reveal');
  if(index===2)player.inventory=Array.from({length:BACKPACK_SLOTS},(_,slot)=>player.inventory[slot]??{type:'sword',qty:1});
  useAt(game,player,room.trap);
  assert.equal(scoobyCaseStage(game).stage,'solved');
  if(index===2){
   assert.equal(count(player,SCOOBY_SNACK),5);
   assert.equal(count(player,MYSTERY_MACHINE_KEY),0);
   const spare=player.inventory.findIndex(item=>item?.type==='sword');
   player.inventory[spare]=null;
   useAt(game,player,room.friends.fred);choose(game,player,'reward');choose(game,player,'close');
  }
  assert.equal(count(player,SCOOBY_SNACK),[2,5,9][index]);
  assert.equal(count(player,MYSTERY_MACHINE_KEY),Number(index===2));
  useAt(game,player,room.friends.fred);
  assert.ok(!npcDialogueView(game,player).choices.some(option=>option.action==='reward'));
  choose(game,player,'close');
  Object.assign(player,room.exit);assert.match(trainPrompt(game,player),/RETURN TO THE PAW CHAMBER/);
  useAt(game,player,room.exit);
  assert.equal(game.trainTest.design.activeRoom,'hogwarts-tunnel');
  assert.deepEqual(scoobyPawVisualState(game).open,rooms.map((_,door)=>door<=index+1));
 }

 const museum=rooms[0];
 useAt(game,player,doors[0].approach.world);
 useAt(game,player,museum.friends.fred);
 choose(game,player,'replay');
 choose(game,player,'briefing');
 assert.deepEqual(scoobyCaseStage(game).clues,[]);
 useAt(game,player,museum.exit);
 game=restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
 game.persist=()=>{};game.onSound=()=>{};game.trainTest.preparing=false;player=game.players[0];
 assert.deepEqual(scoobyPawVisualState(game).open,[true,true,true]);
 useAt(game,player,doors[0].approach.world);
 for(const clue of museum.clues){
  Object.assign(activeScoobyPet(player),{x:clue.x,y:clue.y,swimming:false});
  useAt(game,player,clue);
 }
 useAt(game,player,museum.friends.velma);
 choose(game,player,'question');choose(game,player,'deduce');
 useAt(game,player,museum.friends.fred);choose(game,player,'prepare');
 useAt(game,player,museum.trap);tickScoobyTunnel(game);
 game.enemies.find(e=>e.scoobyCaseBoss===museum.id).hp=0;
 tickScoobyTunnel(game);useAt(game,player,museum.trap);
 assert.equal(scoobyCaseStage(game).stage,'solved');
 assert.equal(count(player,SCOOBY_SNACK),9);
 assert.equal(count(player,MYSTERY_MACHINE_KEY),1);
});
