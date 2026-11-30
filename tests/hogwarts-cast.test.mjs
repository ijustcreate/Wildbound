import test from 'node:test';
import assert from 'node:assert/strict';
import {HOGWARTS_CAST} from '../src/hogwarts-cast-schedule.mjs';
import {DUMBLEDORE_OFFICE} from '../src/hogwarts-castle-plans.mjs';
import {hogwartsCastActors,hogwartsCastRoute,hogwartsShiftIndex,hogwartsShiftPoint,tickHogwartsCast} from '../src/hogwarts-cast.mjs';
import {HOGWARTS_FLOORS,hogwartsCastleBlocked,hogwartsCastleRoomAt} from '../src/hogwarts-castle.mjs';
import {hogwartsLocalPoint} from '../src/hogwarts-layout.mjs';
import {hogwartsLifePrompt,interactHogwartsLife} from '../src/hogwarts-interior-life.mjs';
import {npcDialogueAction,npcDialogueView} from '../src/npc-quests.mjs';

test('scheduled Hogwarts residents have two activity positions and distinct conversation branches',()=>{
 const allLines=new Set();
 for(const resident of HOGWARTS_CAST.filter(resident=>!resident.visitorCreature)){
  const [early,late]=resident.shifts;
  assert.equal(resident.shifts.length,2);
  assert.notDeepEqual([early.floor,early.x,early.y],[late.floor,late.x,late.y]);
  const game={sky:{elapsed:resident.startAt??24}};
  assert.equal(hogwartsShiftIndex(game,resident),0);
  game.sky.elapsed=resident.changeAt;
  assert.equal(hogwartsShiftIndex(game,resident),1);
  for(const shift of resident.shifts){
   const point=hogwartsShiftPoint(shift);
   assert.ok(point,resident.id+' can stand in '+shift.room);
   assert.equal(hogwartsCastleRoomAt(shift.floor,point.x,point.y),shift.room);
   assert.equal(hogwartsCastleBlocked(shift.floor,point.x,point.y,8),false);
   for(const line of [shift.greeting,shift.question,shift.answer]){
    assert.ok(line && !allLines.has(line),'Unique line for '+resident.id);
    allLines.add(line);
   }
  }
 }
});

test('all cast shifts have walkable routes in both directions, including relays through lower floors',()=>{
 for(const resident of HOGWARTS_CAST.filter(resident=>!resident.visitorCreature)){
  const points=resident.shifts.map(hogwartsShiftPoint);
  for(const [start,destination] of [points,points.toReversed()]){
   let from=start;
   for(let leg=0;;leg++){
    assert.ok(leg<6,resident.id+' finishes without a stair loop');
    const route=hogwartsCastRoute(from,destination);
    assert.ok(route,resident.id+' can leave '+from.story);
    for(const point of route.waypoints)assert.equal(hogwartsCastleBlocked(from.story,point.x,point.y,7),false);
    if(!route.transfer){
     assert.equal(from.story,destination.story);
     assert.deepEqual(route.waypoints.at(-1),destination);
     break;
    }
    assert.ok(HOGWARTS_FLOORS[from.story].ports.some(port=>port.to===route.transfer.story));
    from=route.transfer;
   }
  }
 }
});

test('Fawkes remains in Dumbledore’s office and can be observed there',()=>{
 const floor='hogwarts-floor-3',p={id:1,device:'keyboard',hp:10};
 const game={sky:{elapsed:0},time:0,players:[p],trainTest:{time:0,design:{activeRoom:floor}}};
 const phoenix=()=>hogwartsCastActors(game).find(actor=>actor.residentId==='fawkes');
 const actor=phoenix(),point=hogwartsLocalPoint(actor);
 assert.ok(actor.visitorCreature);
 assert.equal(hogwartsCastleRoomAt(floor,point.x,point.y),DUMBLEDORE_OFFICE);
 assert.equal(hogwartsCastleBlocked(floor,point.x,point.y,8),false);
 for(const elapsed of [0,32,120,225,360,480]){
  game.sky.elapsed=elapsed;game.trainTest.time=elapsed;
  tickHogwartsCast(game,.08);
  assert.deepEqual(hogwartsLocalPoint(phoenix()),point);
 }
 game.trainTest.design.activeRoom='hogwarts-floor-2';
 assert.equal(phoenix(),undefined);
 game.trainTest.design.activeRoom=floor;
 Object.assign(p,{x:actor.x,y:actor.y});
 assert.equal(hogwartsLifePrompt(game,p),'OBSERVE FAWKES');
 assert.ok(interactHogwartsLife(game,p));
 const {topic}=actor.profile;
 const view=()=>npcDialogueView(game,p);
 assert.equal(view().text,actor.profile.greeting);
 npcDialogueAction(game,p,'topic');
 assert.equal(view().text,topic.text);
 for(const [index,reply] of topic.replies.entries()){
  npcDialogueAction(game,p,`topic:${index}`);
  assert.equal(view().text,reply.text);
  npcDialogueAction(game,p,'use');
 }
});

test('resident follows the floor route continuously when a new shift begins',()=>{
 const game={sky:{elapsed:120},time:0,players:[],trainTest:{time:0,design:{activeRoom:'hogwarts-floor-1'}}};
 const ron=()=>hogwartsCastActors(game).find(actor=>actor.residentId==='ron_weasley');
 const first=ron();assert.ok(first);
 game.sky.elapsed=197;
 let moved=0,previous=first;
 for(let i=0;i<600;i++){
  game.trainTest.time+=.08;
  tickHogwartsCast(game,.08);
  const actor=ron();
  if(!actor)break;
  const delta=Math.hypot(actor.x-previous.x,actor.y-previous.y);
  assert.ok(delta<=5.13);
  moved+=delta;previous=actor;
 }
 assert.ok(moved>32);
 assert.equal(ron(),undefined);
 game.trainTest.design.activeRoom='hogwarts-floor-2';
 for(let i=0;i<250;i++)tickHogwartsCast(game,.08);
 const actor=ron(),point=hogwartsLocalPoint(actor);
 assert.equal(actor.shift,1);
 assert.equal(hogwartsCastleRoomAt(actor.story,point.x,point.y),'Reading Room');
});
