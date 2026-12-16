import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {count,give} from '../src/items.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {focusExpeditionLayer} from '../src/expedition-player-layers.mjs';
import {npcDialogueAction,npcDialogueView} from '../src/npc-quests.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {HOLIDAY_DOORS,HOLIDAY_EXIT,HOLIDAY_HUB,holidayDoorArrival,holidayWorldBlocked} from '../src/holiday-layout.mjs';
import {REDWOOD_TREES} from '../src/redwood-layout.mjs';
import {holidayResidents,visibleHuntEggs,tickHolidayRoom} from '../src/holiday-world.mjs';
import {holidayLayoutPoint,holidaySceneScale,holidayWorldPoint} from '../src/holiday-size.mjs';
import {CHRISTMAS_CAROL_PATH} from '../src/christmas-town-layout.mjs';
import {CHRISTMAS_VISITORS,HALLOWEEN_VISITORS} from '../src/holiday-visitors.mjs';
import {activeCarolStop} from '../src/holiday-routines.mjs';
import {DAY_LENGTH} from '../src/night-cycle.mjs';
import {EASTER_INTERACTIVE_PROPS,EASTER_NPC_ANCHORS} from '../src/easter-wilds-layout.mjs';
import {easterPropState} from '../src/easter-wilds-interactions.mjs';
import {EASTER_BUILDINGS,easterBuildingAt} from '../src/easter-wilds-interiors.mjs';
import {pocketController} from '../src/holiday-console-prop.mjs';
import {joinPocketConsole,placePocketConsole,pocketGamePrompt} from '../src/holiday-pocket-game.mjs';

function wilds(coop=false){
 const game=new Game(()=>.5,{deferWorld:true});
 const first=game.addPlayer('keyboard','Zinn');
 if(coop)game.addPlayer('pad:0','Other');
 game.persist=()=>{};
 assert.ok(enterWildLands(game,{persistent:true}).ok);
 game.trainTest.preparing=false;
 return {game,hero:first};
}
const at=(hero,point)=>Object.assign(hero,{x:point.x,y:point.y,ui:null,consumeInput:false,swimming:false,jumpHeight:0});
const easterPoint=point=>holidayWorldPoint('holiday-easter',point);
function enter(game,hero,id){
 const door=HOLIDAY_DOORS.find(entry=>entry.id===id);
 at(hero,holidayDoorArrival(door));
 assert.equal(trainInteraction(game,hero),true);
 assert.equal(hero.wildLandsRoom,door.room);
 focusExpeditionLayer(game);
 return door;
}

test('six-tree grove gives each explorer their own route and exact return point',()=>{
 const {game,hero}=wilds(true);
 const other=game.players[1];
 assert.equal(HOLIDAY_DOORS.length,6);
 assert.equal(HOLIDAY_DOORS.filter(entry=>!entry.room).length,2);
 const door=enter(game,hero,'pumpkin');
 assert.equal(other.wildLandsRoom,null);
 assert.equal(game.enemies.filter(enemy=>enemy.kind==='bat').length,4);
 assert.match(trainPrompt(game,at(hero,HOLIDAY_EXIT)),/Return to Redwood/);
 assert.equal(trainInteraction(game,hero),true);
 assert.deepEqual({x:hero.x,y:hero.y},holidayDoorArrival(door));
 assert.equal(hero.wildLandsRoom,null);
});

test('the six portal trunks face the spiral center and each threshold has a clear footpath',()=>{
 const {game,hero}=wilds();
 assert.equal(REDWOOD_TREES.filter(tree=>tree.portalDoor).length,6);
 assert.equal(HOLIDAY_DOORS.filter(door=>door.visible).length,3);
 for(const door of HOLIDAY_DOORS){
  const p=holidayDoorArrival(door);
  assert.ok((HOLIDAY_HUB.x-door.x)*door.faceX+(HOLIDAY_HUB.y-door.y)*door.faceY>0);
  assert.equal(door.visible,door.y<HOLIDAY_HUB.y);
  assert.ok(game.blocked(door.x,door.y,8),'an explorer cannot walk through the trunk');
  for(let step=0;step<=12;step++){
   const x=HOLIDAY_HUB.x+(p.x-HOLIDAY_HUB.x)*step/12,y=HOLIDAY_HUB.y+(p.y-HOLIDAY_HUB.y)*step/12;
   assert.ok(!game.blocked(x,y,8),`clear walk to ${door.id} at step ${step}`);
  }
  at(hero,p);
  assert.match(trainPrompt(game,hero),door.room?/Open door/:/Look at sealed hollow/);
 }
});

test('Easter eggs are personal and reward purchase is atomic',()=>{
 const {game,hero}=wilds();
 enter(game,hero,'easter');
 const eggs=visibleHuntEggs(hero);
 assert.ok(eggs.length>=36);
 assert.ok(eggs.every(egg=>!holidayWorldBlocked('holiday-easter',egg.x,egg.y,5)));
 at(hero,eggs[0]);
 assert.ok(trainInteraction(game,hero));
 assert.equal(count(hero,'easter_egg'),1);
 assert.ok(!visibleHuntEggs(hero).some(egg=>egg.id===eggs[0].id));
 assert.ok(visibleHuntEggs({}).some(egg=>egg.id===eggs[0].id));
 const bunny=holidayResidents(game)[0];
 at(hero,bunny);assert.ok(trainInteraction(game,hero));
 give(hero.inventory,'easter_chocolate',10);
 npcDialogueAction(game,hero,'chess');
 assert.match(npcDialogueView(game,hero).notice,/Bring 10/);
 assert.equal(count(hero,'easter_egg'),1);
 assert.equal(count(hero,'easter_chocolate'),10);
 give(hero.inventory,'easter_egg',30);
 npcDialogueAction(game,hero,'chess');
 npcDialogueAction(game,hero,'console');
 npcDialogueAction(game,hero,'chocolate');
 assert.equal(count(hero,'canopy_chess_set'),1);
 assert.equal(count(hero,'pocket_game_console'),1);
 assert.equal(count(hero,'easter_chocolate'),11);
 assert.equal(count(hero,'easter_egg'),0);
 const save=JSON.parse(JSON.stringify(saveSession(game))), restored=restoreSession(save);
 assert.equal(restored.players[0].wildLandsRoom,'holiday-easter');
 assert.ok(!visibleHuntEggs(restored.players[0]).some(egg=>egg.id===eggs[0].id));
});

test('Easter crafts trigger on interaction, animate for a bounded time, and grant personal gifts once',()=>{
 const {game,hero}=wilds();
 enter(game,hero,'easter');
 const examples=[['Sort the orchard basket','easter_egg'],['Turn the chocolate churn','easter_chocolate'],['Ring the butterfly bell',null]];
 for(const [index,[prompt,gift]] of examples.entries()){
  const prop=EASTER_INTERACTIVE_PROPS[index];
  at(hero,easterPoint(prop));
  assert.match(trainPrompt(game,hero),new RegExp(prompt));
  const start=gift?count(hero,gift):0;
  assert.equal(easterPropState(game,prop.id).active,false);
  assert.ok(trainInteraction(game,hero));
  assert.equal(easterPropState(game,prop.id).active,true);
  game.trainTest.time+=1;
  assert.ok(easterPropState(game,prop.id).progress>0);
  if(gift)assert.equal(count(hero,gift),start+1);
  game.trainTest.time+=8;
  assert.equal(easterPropState(game,prop.id).active,false);
  at(hero,easterPoint(prop));assert.ok(trainInteraction(game,hero));
  assert.equal(easterPropState(game,prop.id).uses,2);
  if(gift)assert.equal(count(hero,gift),start+1);
 }
 for(const [id,point] of Object.entries(EASTER_NPC_ANCHORS)){
  const npc=holidayResidents(game).find(actor=>actor.id===id);
  at(hero,easterPoint(point));assert.ok(trainInteraction(game,hero));
  const view=npcDialogueView(game,hero);
  assert.equal(view.npc.name,npc.name);
  assert.equal(view.choices.length,5);
  assert.match(view.choices[2].action,/^story-/);
  assert.equal(view.choices[3].action,'confidence');
  assert.equal(view.choices[4].action,'close');
  npcDialogueAction(game,hero,'choice:0');
  assert.match(npcDialogueView(game,hero).notice,/[A-Z][^.]+/);
 }
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
 assert.equal(restored.players[0].field.easterPropGifts['easter-chocolate-churn'],true);
});

test('Easter rooms allow real movement through the open south threshold and block walls and fixtures',()=>{
 const {game,hero}=wilds();
 enter(game,hero,'easter');
 assert.equal(EASTER_BUILDINGS.length,3);
 for(const building of EASTER_BUILDINGS){
  const {x,y,front,back,halfWidth,doorHalf,furniture}=building;
  const blocked=(wx,wy)=>{
   const point=easterPoint({x:wx,y:wy});
   return holidayWorldBlocked('holiday-easter',point.x,point.y,7);
  };
  const buildingAt=()=>{
   const point=holidayLayoutPoint('holiday-easter',hero);
   return easterBuildingAt(point.x,point.y);
  };
  assert.equal(blocked(x,y+front),false,building.id);
  assert.equal(blocked(x,y+back),true,building.id);
  assert.equal(blocked(x+halfWidth,y),true,building.id);
  assert.equal(blocked(x+doorHalf+10,y+front+1),true,building.id);
  for(const fixture of furniture)assert.equal(blocked(x+fixture.x,y+fixture.y-fixture.d/2),true,fixture.kind);
  at(hero,easterPoint({x,y:y+front+13}));
  assert.equal(buildingAt(),null);
  for(let i=0;i<17;i++)game.update(.04,{keyboard:{y:-1}});
  assert.equal(buildingAt(),building,`walked into ${building.id}`);
  for(let i=0;i<20;i++)game.update(.04,{keyboard:{y:1}});
  assert.equal(buildingAt(),null,`walked out of ${building.id}`);
 }
});

test('Buddy and Jovie reach every Christmas doorstep, sing together, then complete a second loop',()=>{
 const {game,hero}=wilds();
 const {room}=enter(game,hero,'evergreen');
 const route=CHRISTMAS_CAROL_PATH.filter(point=>point.id).map(point=>point.id);
 const cues=[];
 game.onSound=(event,actor)=>{if(event==='holidayCarol')cues.push(actor);};
 const stops=[];
 for(let t=0;t<DAY_LENGTH*2&&stops.length<route.length+1;t+=.25){
  game.time=game.trainTest.time=game.sky.elapsed=t;
  tickHolidayRoom(game,.25);
  const stop=activeCarolStop(game);
  if(!stop||stops.at(-1)===stop)continue;
  stops.push(stop);
  const pair=holidayResidents(game).filter(npc=>npc.id==='buddy'||npc.id==='jovie');
  assert.equal(pair.length,2);
  for(const npc of pair){
   assert.equal(npc.caroling,true);
   assert.equal(holidayWorldBlocked(room,npc.x,npc.y,5),false);
  }
 }
 assert.deepEqual(stops,[...route,route[0]]);
 assert.equal(cues.length,stops.length);
 assert.ok(!holidayResidents(game).some(npc=>npc.id==='klaus'));
 assert.equal(hero.holidaySceneScale,holidaySceneScale(room));
});

test('holiday guests have clear scenery collision along all legs of their routines',()=>{
 for(const [room,cast] of [['holiday-christmas',CHRISTMAS_VISITORS],['holiday-halloween',HALLOWEEN_VISITORS]]){
  for(const npc of cast){
   if(!npc.stops)continue;
   const points=[[npc.x,npc.y],...npc.stops];
   for(const [index,[x,y]] of points.entries()){
    const [endX,endY]=points[(index+1)%points.length];
    const samples=Math.max(1,Math.ceil(Math.hypot(endX-x,endY-y)));
    for(let sample=0;sample<=samples;sample++){
     const f=sample/samples,point=holidayWorldPoint(room,{x:x+(endX-x)*f,y:y+(endY-y)*f});
     assert.equal(holidayWorldBlocked(room,point.x,point.y,8),false,`${npc.name}: route leg ${index}`);
    }
   }
  }
 }
});

test('turkey villagers offer vegetarian food and buy marked wolf pelts',()=>{
 const {game,hero}=wilds();
 enter(game,hero,'harvest');
 const wolves=game.enemies.filter(enemy=>enemy.holidayWolf);
 assert.equal(wolves.length,4);
 game.enemyLoot(wolves[0]);
 assert.ok(game.loot.some(drop=>drop.type==='thanksgiving_wolf_pelt'));
 const residents=holidayResidents(game);
 assert.ok(residents.every(resident=>resident.figure==='turkey'));
 at(hero,residents[0]);assert.ok(trainInteraction(game,hero));
 npcDialogueAction(game,hero,'feast');
 assert.ok(['tofurkey','herb_stuffing','mushroom_gravy'].every(type=>count(hero,type)===1));
 npcDialogueAction(game,hero,'close');
 const turkey=game.enemies.find(enemy=>enemy.holidayTurkey);
 at(hero,turkey);assert.ok(trainInteraction(game,hero));
 assert.equal(hero.heldChickenId,turkey.id);
 assert.ok(turkey.holidayProtestUntil>game.time);
 hero.consumeInput=false;assert.ok(trainInteraction(game,hero));
 assert.equal(hero.heldChickenId,undefined);
 at(hero,residents[1]);assert.ok(trainInteraction(game,hero));
 give(hero.inventory,'thanksgiving_wolf_pelt',1);
 const gold=hero.coins||0;
 npcDialogueAction(game,hero,'sell');
 assert.equal(count(hero,'thanksgiving_wolf_pelt'),0);
 assert.equal(hero.coins,gold+12);
});

test('a named turkey can be held and put down without losing its village identity or dialogue',()=>{
 const {game,hero}=wilds();
 enter(game,hero,'harvest');
 const cook=holidayResidents(game).find(resident=>resident.id==='rosemary');
 at(hero,cook);assert.equal(trainInteraction(game,hero),true);
 assert.ok(npcDialogueView(game,hero).choices.some(choice=>choice.action==='pick-turkey'));
 npcDialogueAction(game,hero,'pick-turkey');
 const carried=game.enemies.find(actor=>actor.id===hero.heldChickenId);
 assert.equal(carried.name,'Rosemary');
 assert.equal(carried.holidayTurkeyResident,'rosemary');
 assert.ok(carried.holidayProtestUntil>game.time);
 assert.ok(!holidayResidents(game).some(resident=>resident.id==='rosemary'));
 hero.consumeInput=false;assert.equal(trainInteraction(game,hero),true);
 assert.equal(hero.heldChickenId,undefined);
 at(hero,carried);assert.equal(trainInteraction(game,hero),true);
 assert.equal(npcDialogueView(game,hero).npc.name,'Rosemary');
 assert.ok(npcDialogueView(game,hero).choices.some(choice=>choice.action==='feast'));
});

test('a portable console uses a clear ground anchor and nearby existing controllers',()=>{
 const {game,hero}=wilds();
 enter(game,hero,'easter');
 at(hero,{x:7890,y:5115});
 hero.faceX=0;hero.faceY=-1;
 assert.ok(placePocketConsole(game,hero));
 let start=0;
 const grip=pocketController(game.pocketConsole,0);
 at(hero,grip);
 assert.equal(pocketGamePrompt(game,hero),'Play with controller 1');
 assert.ok(joinPocketConsole(game,hero,()=>start++));
 assert.equal(start,1);
 assert.deepEqual(game.pocketConsole.players.get(hero.id),{slot:0,x:hero.x,y:hero.y,room:'holiday-easter',id:hero.id});
});
