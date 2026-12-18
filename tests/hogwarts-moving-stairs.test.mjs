import assert from 'node:assert/strict';
import test from 'node:test';
import {Game} from '../src/core.mjs';
import {movingFlightRailEdges} from '../src/hogwarts-moving-gallery-art.mjs';
import {hogwartsLocalPoint,hogwartsMap,hogwartsWorldPoint} from '../src/hogwarts-layout.mjs';
import {
  BELLKEEPERS_LOFT,MOVING_GALLERY,MOVING_GALLERY_MAP,MOVING_STAIR_PERIOD,
  movingStairsLandingAt,movingStairsLocalPoint,movingStairsPoses,movingStairsWalkable,
  movingStairsWorldPoint,tickMovingStairs,
} from '../src/hogwarts-moving-stairs.mjs';
import {restoreSession,saveSession} from '../src/session.mjs';
import {trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';

const FLOOR='hogwarts-floor-2';
const port=(room,id)=>hogwartsMap(room).ports.find(point=>point.id===id);
const go=(p,x,y)=>Object.assign(p,hogwartsWorldPoint({x,y}));
const at=g=>g.trainTest.design.activeRoom;
const ground=(p,r=8)=>{
  const {x,y}=hogwartsLocalPoint(p);
  return movingStairsLandingAt(x,y,r);
};

function game(){
  const g=new Game(()=>.5,{deferWorld:true});
  g.addPlayer('keyboard','Hearth');g.addPlayer('pad:0','Ash');
  g.phase='play';g.openingBoard=false;g.onSound=()=>{};g.persist=()=>{};
  assert.ok(enterWildLands(g,{persistent:true}).ok);
  g.trainTest.preparing=false;g.trainTest.design.activeRoom=FLOOR;g.enemies=[];
  const {x,y}=port(FLOOR,'moving-gallery');
  go(g.players[0],x,y);go(g.players[1],x+16,y+8);
  return g;
}

function walk(g,p,x,y){
  const from=hogwartsLocalPoint(p);
  const steps=Math.max(1,Math.ceil(Math.hypot(x-from.x,y-from.y)/2));
  for(let i=0;i<steps;i++)g.moveActor(p,(x-from.x)/steps,(y-from.y)/steps);
  const end=hogwartsLocalPoint(p);
  assert.ok(Math.hypot(end.x-x,end.y-y)<.01,`${p.name} can walk to ${x},${y} at ${g.trainTest.time}`);
}

function advance(g,time){
  while(g.trainTest.time<time){
    g.update(.05,{});
    for(const p of g.players)assert.equal(g.blocked(p.x,p.y,8),false,`Solid ground for ${p.name}`);
  }
}

test('moving rails end outside landing floors throughout a full cycle',()=>{
  for(let tick=0;tick<MOVING_STAIR_PERIOD*60;tick++){
    for(const stair of movingStairsPoses(tick/60)){
      for(const [a,b] of movingFlightRailEdges(MOVING_GALLERY_MAP,stair)){
        assert.ok(a.x<b.x);
        for(const p of [a,b])for(const dock of MOVING_GALLERY_MAP.landings){
          assert.ok(p.x<=dock.x || p.x>=dock.x+dock.w || p.y<=dock.y || p.y>=dock.y+dock.h,
            `${stair.id} at tick ${tick} enters ${dock.id}`);
        }
      }
    }
  }
});

test('stair phase creates aligned docks and keeps the inter-landing gaps separated',()=>{
  assert.deepEqual(movingStairsPoses(.5).map(flight=>flight.at),['west','east']);
  assert.deepEqual(movingStairsPoses(7.5).map(flight=>flight.at),['middle','middle']);
  assert.deepEqual(movingStairsPoses(7.5+MOVING_STAIR_PERIOD),movingStairsPoses(7.5));
  const [a,b]=movingStairsPoses(5.3);
  assert.ok(a.moving&&b.moving);
  assert.notEqual(a.angle,b.angle);
  for(const time of [0,4,7,10,12,14]){
    assert.equal(movingStairsWalkable(MOVING_GALLERY,342,612,8,time),false);
    assert.equal(movingStairsWalkable(MOVING_GALLERY,642,465,8,time),false);
  }
  for(const {x,y,w,h} of MOVING_GALLERY_MAP.landings)
    assert.ok(movingStairsWalkable(MOVING_GALLERY,x+w/2,y+h/2,9,7.3));
});

test('a rotating staircase transports multiple foot anchors and companions during the same tick',()=>{
  const start=4.1,dt=.05;
  const [flight]=movingStairsPoses(start);
  const actors=[[-13,9],[10,11],[3,-13]].map(([x,y])=>({hp:1,...hogwartsWorldPoint(movingStairsWorldPoint(flight,x,y))}));
  const g={players:actors.slice(0,2),trainTest:{time:start+dt,design:{activeRoom:MOVING_GALLERY}}};
  tickMovingStairs(g,dt,actors.slice(2));
  const [after]=movingStairsPoses(start+dt);
  for(const [index,actor] of actors.entries()){
    const {x,y}=hogwartsLocalPoint(actor);
    const local=movingStairsLocalPoint(after,x,y);
    const expected=[[-13,9],[10,11],[3,-13]][index];
    assert.ok(Math.hypot(local.x-expected[0],local.y-expected[1])<1e-7);
  }
});

test('normal castle interactions and two rides carry a full party to the Loft and back',()=>{
  const g=game(),[a,b]=g.players,t=g.trainTest;
  assert.match(trainPrompt(g,a),/ENTER THE MOVING STAIRCASE GALLERY/);
  assert.ok(trainInteraction(g,a));assert.equal(at(g),MOVING_GALLERY);
  assert.ok(g.players.every(p=>ground(p).id==='west'));
  walk(g,a,224,476);assert.match(trainPrompt(g,a),/WALK ONTO THE STAIR/);
  walk(g,a,321,468);walk(g,b,225,491);walk(g,b,315,489);
  advance(g,7.34);
  walk(g,a,473,356);walk(g,a,569,328);walk(g,a,653,320);
  walk(g,b,473,370);walk(g,b,570,343);walk(g,b,645,343);
  advance(g,14.31);
  walk(g,a,812,166);walk(g,a,918,144);
  // A nearby rider stays with the rest of the party until everyone is on the landing.
  assert.ok(trainInteraction(g,a));assert.equal(at(g),MOVING_GALLERY);
  assert.match(t.notice,/Gather everyone/);
  walk(g,b,805,184);
  assert.ok(trainInteraction(g,a));assert.equal(at(g),BELLKEEPERS_LOFT);
  assert.ok(g.players.every(p=>!g.blocked(p.x,p.y,9)));
  walk(g,a,175,360);assert.ok(trainInteraction(g,a));assert.equal(at(g),MOVING_GALLERY);
  walk(g,a,790,175);walk(g,a,740,179);walk(g,b,793,196);walk(g,b,749,203);
  advance(g,21.29);
  walk(g,a,579,332);walk(g,a,475,348);walk(g,a,398,367);
  walk(g,b,584,346);walk(g,b,475,368);walk(g,b,406,389);
  advance(g,28.28);
  walk(g,a,232,485);walk(g,a,128,556);walk(g,b,237,507);
  assert.ok(trainInteraction(g,a));assert.equal(at(g),FLOOR);
  assert.ok(g.players.every(p=>!g.blocked(p.x,p.y,9)));
});

test('a checkpoint resumes a staircase mid-flight and recovers a stale traveler to solid stone',()=>{
  const original=game();
  trainInteraction(original,original.players[0]);
  const [p,q]=original.players;
  walk(original,p,224,476);walk(original,p,320,473);
  advance(original,5.27);
  const checkpoint=JSON.parse(JSON.stringify(saveSession(original)));
  const restored=restoreSession(checkpoint),[r,s]=restored.players;
  restored.trainTest.preparing=false;
  assert.equal(at(restored),MOVING_GALLERY);
  assert.equal(restored.trainTest.time,original.trainTest.time);
  assert.deepEqual(hogwartsLocalPoint(r),hogwartsLocalPoint(p));
  assert.deepEqual(hogwartsLocalPoint(s),hogwartsLocalPoint(q));
  assert.equal(restored.blocked(r.x,r.y,8),false);
  go(s,360,638);
  advance(restored,7.36);
  assert.equal(ground(r).id,'middle');
  assert.equal(ground(s).id,'west');
});
