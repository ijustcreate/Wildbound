import assert from 'node:assert/strict';
import test from 'node:test';
import {hogwartsCastActors,hogwartsCastRoute,hogwartsCastSpeech,hogwartsResidentDialogue,hogwartsResidentDialogueAction,
  hogwartsShiftPoint,hogwartsSight,nearbyHogwartsResident,openHogwartsResident,tickHogwartsCast} from '../src/hogwarts-cast.mjs';
import {hogwartsLocalPoint,hogwartsWorldPoint} from '../src/hogwarts-layout.mjs';
import {DIVINATION_LESSON_STOPS,DIVINATION_WALK_UP_OMENS,HOGWARTS_DIVINATION_CAST,TRELAWNEY_ID} from '../src/hogwarts-divination-lesson.mjs';
import {HOGWARTS_DIVINATION_ROOM,divinationTowerWalkable} from '../src/hogwarts-divination-room.mjs';

function classroom(x,y) {
  const player={id:'p1',device:'pad0',hp:100,...hogwartsWorldPoint({x,y})};
  const game={sky:{elapsed:120},time:0,players:[player],trainTest:{time:0,design:{activeRoom:HOGWARTS_DIVINATION_ROOM}}};
  return {game,player};
}

const teacher = g=>hogwartsCastActors(g).find(actor=>actor.residentId===TRELAWNEY_ID);
const step = (g,dt=.1)=>{g.trainTest.time+=dt;tickHogwartsCast(g,dt);};

test('all lesson stops and student shifts are reachable around the classroom furniture',()=>{
  const stops=DIVINATION_LESSON_STOPS.map(hogwartsShiftPoint);
  assert.ok(stops.every(Boolean));
  assert.equal(new Set(stops.map(({x,y})=>`${x},${y}`)).size,6);
  for (const [i,point] of stops.entries()) {
    const next=stops[(i+1)%stops.length];
    assert.deepEqual(hogwartsCastRoute(point,next).waypoints.at(-1),next);
    assert.equal(divinationTowerWalkable(point.x,point.y,8),true);
    const student=HOGWARTS_DIVINATION_CAST.find(actor=>actor.id===DIVINATION_LESSON_STOPS[i].student);
    if (student) for (const shift of student.shifts) assert.ok(hogwartsSight(HOGWARTS_DIVINATION_ROOM,point,hogwartsShiftPoint(shift)));
  }
  for (const profile of HOGWARTS_DIVINATION_CAST) {
    const [first,second]=profile.shifts.map(hogwartsShiftPoint);
    assert.deepEqual(hogwartsCastRoute(first,second).waypoints.at(-1),second);
    assert.deepEqual(hogwartsCastRoute(second,first).waypoints.at(-1),first);
  }
});

test('Trelawney walks, forecasts different fates, hears student replies and warns a nearby player',()=>{
  const {game,player}=classroom(280,303);
  assert.equal(hogwartsCastActors(game).length,4);
  assert.equal(teacher(game).divinationCostume,true);
  let previous=teacher(game),walked=0;
  const speeches=new Set(),speakers=new Set();
  for (let i=0;i<860;i++) {
    step(game);
    const actor=teacher(game),local=hogwartsLocalPoint(actor);
    const delta=Math.hypot(actor.x-previous.x,actor.y-previous.y);
    assert.ok(delta<=4.901);
    assert.equal(divinationTowerWalkable(local.x,local.y,actor.radius),true);
    if (delta>0.01) assert.equal(actor.moving,true);
    walked+=delta;
    previous=actor;
    const speech=hogwartsCastSpeech(game);
    if (speech) {speeches.add(speech.text);speakers.add(speech.name);}
  }
  assert.ok(walked>800);
  assert.equal(speakers.size,4);
  assert.ok([...speeches].some(line=>line.startsWith('Oooh… um. Oh no. Lavender')));
  assert.ok([...speeches].some(line=>line.startsWith('Lavender. The fourth stair')));
  assert.ok(DIVINATION_WALK_UP_OMENS.some(line=>speeches.has(line)));
  assert.equal(player.hp,100);
  game.sky.elapsed=300;
  for (let i=0;i<180;i++) step(game);
  assert.equal(teacher(game).shift,1);
  game.trainTest.design.activeRoom='hogwarts-floor-3';
  step(game);
  assert.equal(teacher(game),undefined);
  assert.equal(hogwartsCastSpeech(game),null);
});

test('the controller menu gives rotating, method-specific readings and walking resumes after closing it',()=>{
  const {game,player}=classroom(280,207);
  const professor=nearbyHogwartsResident(game,player);
  assert.equal(professor.residentId,TRELAWNEY_ID);
  assert.equal(openHogwartsResident(game,player,professor),true);
  const actions=()=>hogwartsResidentDialogue(game,player).choices.map(({label})=>label);
  assert.deepEqual(actions().slice(0,3),['Read my tea leaves','Look into the crystal ball','Draw me a card']);

  hogwartsResidentDialogueAction(game,player,'use');
  const first=hogwartsResidentDialogue(game,player);
  assert.equal(first.title,'Tea-leaf reading');
  assert.match(first.text,/Oooh… um\. Oh no/);
  hogwartsResidentDialogueAction(game,player,'use');
  assert.notEqual(hogwartsResidentDialogue(game,player).text,first.text);
  assert.equal(player.ui.revision,2);
  hogwartsResidentDialogueAction(game,player,'down');
  hogwartsResidentDialogueAction(game,player,'use');
  assert.equal(hogwartsResidentDialogue(game,player).title,'Crystal gazing');
  hogwartsResidentDialogueAction(game,player,'down');
  hogwartsResidentDialogueAction(game,player,'down');
  hogwartsResidentDialogueAction(game,player,'use');
  assert.equal(hogwartsResidentDialogue(game,player).title,'Card reading');

  for (let i=0;i<42;i++) step(game);
  assert.deepEqual(hogwartsLocalPoint(teacher(game)),{x:280,y:175});
  assert.equal(hogwartsCastSpeech(game),null);
  hogwartsResidentDialogueAction(game,player,'close');
  for (let i=0;i<15;i++) step(game);
  assert.equal(hogwartsCastSpeech(game).name,'Professor Sybill Trelawney');
  assert.equal(player.ui,null);
  assert.equal(player.hp,100);
});
