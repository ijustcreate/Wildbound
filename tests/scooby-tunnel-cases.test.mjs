import {witnesses,discoveryMoment} from '../src/case-discoveries.mjs';
import {scoobyCase,scoobyCaseBlocked} from '../src/scooby-case-layout.mjs';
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
import {BACKPACK_SLOTS,count,give} from '../src/items.mjs';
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
 (player.npcQuests??={}).scoobyPet={active:true};assert.ok(give(player.inventory,'scooby_whistle'));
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
  if(index===0)rescue(game,player);
  else circuit(game,player,false);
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
 rescue(game,player);
 useAt(game,player,museum.friends.fred);choose(game,player,'prepare');
 useAt(game,player,museum.trap);tickScoobyTunnel(game);
 game.enemies.find(e=>e.scoobyCaseBoss===museum.id).hp=0;
 tickScoobyTunnel(game);useAt(game,player,museum.trap);
 assert.equal(scoobyCaseStage(game).stage,'solved');
 assert.equal(count(player,SCOOBY_SNACK),9);
 assert.equal(count(player,MYSTERY_MACHINE_KEY),1);
});

// Walk the optional witness route in reverse clue order, including a failed
// experiment, a reload, the shortcut and a replay of each case.
test('nine witness scenes earn case-specific assists without repeating prizes',()=>{
 let {game,player}=setup();
 const solved={};
 (player.npcQuests??={}).scoobyPet={active:true};assert.ok(give(player.inventory,'scooby_whistle'));
 ensureScoobyPet(game,player);
 player.npcQuests.scoobyTunnel={attuned:true,cases:solved};
 const answers={plate:0,grease:1,thread:0,manifest:1,hose:0,brass:1,wire:0,lens:1,mask:0};
 for(const [index,room] of Object.values(SCOOBY_CASES).entries()){
  useAt(game,player,SCOOBY_PAW_LAYOUT.doors[index].approach.world);
  useAt(game,player,room.friends.fred);choose(game,player,'briefing');
  for(const clue of [...room.clues].reverse()){
   Object.assign(activeScoobyPet(player),{x:clue.x,y:clue.y,swimming:false});
   useAt(game,player,clue);
   const stage=scoobyCaseStage(game);
   assert.equal(discoveryMoment(stage,game.trainTest.time)?.id,clue.id);
   game.trainTest.time+=1;
   const witness=witnesses(room,stage,game.trainTest.time).find(w=>w.clue===clue.id);
   assert.equal(scoobyCaseBlocked(room.id,witness.x,witness.y,8),false,clue.id);
   useAt(game,player,witness);
   const opening=npcDialogueView(game,player);
   choose(game,player,'try:'+(1-answers[clue.id]));
   assert.notEqual(npcDialogueView(game,player).text,opening.text);
   assert.ok(!stage.confirmed?.includes(clue.id));
   choose(game,player,'try:'+answers[clue.id]);
   assert.ok(stage.confirmed.includes(clue.id));
   assert.equal(npcDialogueView(game,player).choices.length,1);
   choose(game,player,'close');
  }
  game=restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
  game.persist=()=>{};game.onSound=()=>{};game.trainTest.preparing=false;player=game.players[0];
  assert.equal(scoobyCaseStage(game).confirmed.length,3);
  assert.equal(discoveryMoment(scoobyCaseStage(game),game.trainTest.time),null);
  useAt(game,player,room.friends.velma);choose(game,player,'question');choose(game,player,'deduce');
  if(index===0)rescue(game,player);
  else circuit(game,player);
  useAt(game,player,room.friends.fred);choose(game,player,'prepare');
  useAt(game,player,room.trap);tickScoobyTunnel(game);
  if(index===0){
   const boss=game.enemies.find(e=>e.scoobyCaseBoss===room.id);
   Object.assign(boss,{x:room.clues[0].x+65,y:room.clues[0].y});tickScoobyTunnel(game);
  }else if(index===1)useAt(game,player,room.clues[2]);
  else for(const i of [1,2])useAt(game,player,room.clues[i]);
  assert.equal(scoobyCaseStage(game).stage,'reveal');
  useAt(game,player,room.trap);
  useAt(game,player,room.trap);choose(game,player,'confession');
  assert.ok(npcDialogueView(game,player).text.length>60);
  choose(game,player,'close');
  useAt(game,player,room.friends.fred);choose(game,player,'replay');
  assert.equal(scoobyCaseStage(game).confirmed,undefined);
  choose(game,player,'close');
  useAt(game,player,room.exit);
 }
 assert.equal(count(player,SCOOBY_SNACK),9+6);
 assert.equal(count(player,MYSTERY_MACHINE_KEY),1);
});

function site(game,id){
 const room=scoobyCase(game.trainTest.design.activeRoom);
 return room.sites.find(at=>at.id==='museum-'+id);
}
function rescue(game,player){
 const visit=id=>useAt(game,player,site(game,id));
 const search=id=>{
  const point=site(game,id);
  Object.assign(activeScoobyPet(player),{x:point.x+point.pet.dx,y:point.y+point.pet.dy,swimming:false});
  visit(id);tickScoobyTunnel(game);
  assert.ok(scoobyCaseStage(game).rescue[id],id);
 };
 visit('outside');search('trail');visit('inside');visit('up');
 visit('false');search('closet');visit('roof');search('brake');
 visit('bell');assert.ok(scoobyCaseStage(game).rescue.bell);
 visit('hatch');visit('down');
}

test('museum staff, real companion search, closet rescue and roof checkpoints survive reload',()=>{
 let {game,player}=setup();
 player.npcQuests={...player.npcQuests,scoobyPet:{active:true},scoobyTunnel:{attuned:true,cases:{}}};assert.ok(give(player.inventory,'scooby_whistle'));
 ensureScoobyPet(game,player);
 const museum=Object.values(SCOOBY_CASES)[0];
 useAt(game,player,SCOOBY_PAW_LAYOUT.doors[0].approach.world);
 useAt(game,player,museum.friends.fred);choose(game,player,'briefing');
 const visit=id=>useAt(game,player,site(game,id));
 const reload=()=>{
  const previous=game.trainTest.design.activeRoom;
  game=restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
  game.persist=()=>{};game.onSound=()=>{};game.trainTest.preparing=false;player=game.players[0];
  assert.equal(game.trainTest.design.activeRoom,previous);
 };
 const checkGift=(id,feed=false)=>{
  visit(id);choose(game,player,'close');
  const before=count(player,SCOOBY_SNACK);
  visit(id);choose(game,player,feed?'courage-feed':'courage-pack');
  if(player.ui)choose(game,player,'close');
  assert.equal(count(player,SCOOBY_SNACK),before+1);
  if(feed){update(game,2);assert.equal(count(player,SCOOBY_SNACK),before);}
  visit(id);assert.ok(!npcDialogueView(game,player).choices.some(c=>c.action==='courage-pack'));
  choose(game,player,'close');
 };
 const search=id=>{
  const point=site(game,id);
  Object.assign(activeScoobyPet(player),{x:point.x-68,y:point.y,swimming:false});
  visit(id);update(game,2);
  assert.ok(scoobyCaseStage(game).rescue[id],id);
 };
 visit('up');visit('closet');assert.ok(!scoobyCaseStage(game).rescue.closet);
 visit('down');visit('outside');reload();
 const inventory=player.inventory;
 player.inventory=Array.from({length:BACKPACK_SLOTS},(_,slot)=>({type:slot===0?'scooby_whistle':'sword',qty:1}));
 visit('gardener');choose(game,player,'courage-pack');
 assert.match(player.ui.notice,/full/);choose(game,player,'close');
 player.inventory=inventory;
 Object.assign(activeScoobyPet(player),{x:site(game,'gardener').x+6,y:site(game,'gardener').y});
 checkGift('gardener',true);search('trail');
 visit('inside');visit('up');reload();
 visit('mirror');visit('false');search('closet');checkGift('historian');
 visit('roof');reload();checkGift('keeper');visit('bell');
 assert.ok(!scoobyCaseStage(game).rescue.bell);
 search('brake');visit('bell');reload();
 assert.ok(scoobyCaseStage(game).rescue.bell);
 assert.equal(scoobyCaseStage(game).treats.length,3);
 visit('hatch');visit('down');assert.equal(game.trainTest.design.activeRoom,museum.id);
});

function circuit(game,player,pack=true){
 const visit=id=>useAt(game,player,site(game,id));
 const home=game.trainTest.design.activeRoom;
 visit('prev');visit('cue0');assert.ok(!scoobyCaseStage(game).rescue[scoobyCase(home).route.beats[2][0]+'Done']);visit('next');
 for(let n=1;n<=3;n++){
  visit('next');
  const room=scoobyCase(game.trainTest.design.activeRoom);
  assert.equal(room.stop,n);
  const [key,,,,,correct]=room.beat;
  visit('plan');assert.match(trainPrompt(game,player),/CLOSE BLUEPRINT/);visit('plan');
  visit('staff'+n);
  if(pack){
   const before=count(player,SCOOBY_SNACK);
   choose(game,player,'courage-pack');
   assert.equal(count(player,SCOOBY_SNACK),before+1);
   assert.ok(!npcDialogueView(game,player).choices.some(c=>c.action==='courage-pack'));
  }
  choose(game,player,'close');
  visit('cue'+correct);
  assert.ok(!scoobyCaseStage(game).rescue[key+'Done']);
  const at=site(game,key);
  Object.assign(activeScoobyPet(player),{x:at.x+(at.x<room.origin.x+440?68:-68),y:at.y,swimming:false});
  visit(key);update(game,2);
  assert.ok(scoobyCaseStage(game).rescue[key],key);
  visit('cue'+(1-correct));assert.ok(!scoobyCaseStage(game).rescue[key+'Done']);
  visit('cue'+correct);assert.ok(scoobyCaseStage(game).rescue[key+'Done']);
  assert.equal(game.trainTest.notice,room.beat[9]);
  const copy=restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
  assert.equal(copy.trainTest.design.activeRoom,room.layer);
  assert.ok(scoobyCaseStage(copy).rescue[key+'Done']);
 }
 assert.equal(scoobyCaseStage(game).treats?.length??0,pack?3:0);
 visit('next');assert.equal(game.trainTest.design.activeRoom,home);
}

test('paw selector explains seals, whistles for a resting pet and routes to unfinished work',()=>{
 const {game,player:p}=setup(),{platform,doors}=SCOOBY_PAW_LAYOUT;
 useAt(game,p,platform.world);
 assert.match(game.trainTest.notice,/Snack/);
 const cases={'scooby-case-1':{claimed:false,stage:'solved',clues:[]},'scooby-case-2':{claimed:false,stage:'search',clues:['hose']}};
 p.npcQuests={...p.npcQuests,scoobyPet:{active:false},scoobyTunnel:{attuned:true,cases}};
 p.inventory[0]={type:'scooby_whistle',qty:1};
 useAt(game,p,platform.world);
 assert.ok(activeScoobyPet(p));
 assert.equal(p.ui.index,0);
 assert.match(npcDialogueView(game,p).choices[0].label,/Reward/);
 choose(game,p,'gate:2');
 assert.match(p.ui.notice,/Fog Harbor/);
 assert.equal(game.trainTest.design.activeRoom,'hogwarts-tunnel');
 choose(game,p,'close');
 cases['scooby-case-1'].claimed=true;
 useAt(game,p,platform.world);
 assert.equal(p.ui.index,1);
 assert.match(npcDialogueView(game,p).text,/1\/3/);
 choose(game,p,'gate:1');
 assert.equal(game.trainTest.design.activeRoom,'scooby-case-2');
 assert.deepEqual(scoobyCaseStage(game).clues,['hose']);
 useAt(game,p,SCOOBY_CASES['scooby-case-2'].exit);
 useAt(game,p,doors[2].approach.world);
 assert.equal(game.trainTest.design.activeRoom,'hogwarts-tunnel');
 assert.match(game.trainTest.notice,/Fog Harbor/);
});
