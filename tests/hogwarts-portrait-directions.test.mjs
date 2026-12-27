import assert from 'node:assert/strict';
import test from 'node:test';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {npcDialogueView} from '../src/npc-quests.mjs';
import {trainInteraction} from '../src/train-test.mjs';
import {hogwartsBlocked,hogwartsMap,hogwartsWorldPoint} from '../src/hogwarts-layout.mjs';
import {hogwartsPortraitFrames,hogwartsPortraitStand} from '../src/hogwarts-portraits.mjs';
import {hogwartsDirectionDestinations,hogwartsDirectionTrail,tickHogwartsDirections,drawHogwartsDirectionTrails,hogwartsTrailPulseStrength} from '../src/hogwarts-portrait-directions.mjs';

const MAIN='hogwarts-floor-1',BASEMENT='hogwarts-b1',LOWER='hogwarts-b2';

function setup(){
 const game=new Game(()=>.42,{deferWorld:true});
 const player=game.addPlayer('keyboard','Moss');
 game.phase='play';game.openingBoard=false;game.persist=()=>{};
 assert.ok(enterWildLands(game,{persistent:true}).ok);
 game.trainTest.preparing=false;game.trainTest.design.activeRoom=MAIN;game.time=19;
 return {game,player};
}

function select(game,player,action){
 const index=npcDialogueView(game,player).choices.findIndex(choice=>choice.action===action);
 assert.ok(index>=0,action);
 game.inventoryAction(player,`choice:${index}`);
}

function ask(game,player,frame,floor,name){
 Object.assign(player,hogwartsWorldPoint(hogwartsPortraitStand(game,frame)));
 player.consumeInput=false;
 assert.ok(trainInteraction(game,player));
 assert.equal(player.ui?.hogwartsPortrait,frame.id);
 select(game,player,'directions');
 const directory=hogwartsDirectionDestinations(floor),index=directory.findIndex(room=>room.name===name);
 assert.ok(index>=0,`${floor} contains ${name}`);
 select(game,player,`guide:${directory[index].id}`);
 assert.equal(player.ui,null);
 const route=hogwartsDirectionTrail(player);
 assert.equal(route.destination.name,name);
 return route;
}

test('real portrait dialogue makes a collision-aware trail to Potions that continues after both stairs',()=>{
 const {game,player}=setup();
 const portrait=hogwartsPortraitFrames(MAIN).find(p=>p.id==='hook-quarterdeck');
 const route=ask(game,player,portrait,LOWER,'Potions Classroom');
 assert.deepEqual(route.segments.map(s=>s.floor),[MAIN,BASEMENT,LOWER]);
 for(const segment of route.segments){
  assert.equal(game.trainTest.design.activeRoom,segment.floor);
  const open=(x,y,radius)=>{
   const p=hogwartsWorldPoint({x,y});
   return !hogwartsBlocked(segment.floor,p.x,p.y,radius,game.trainTest.time,game.trainTest.design);
  };
  if(segment.floor===BASEMENT){
   const roomy=segment.points.filter(at=>open(at.x,at.y,11)).length;
   assert.ok(roomy>segment.points.length*.7,`Basement: ${roomy}/${segment.points.length} guide dots leave margin around the feet`);
  }
  let curved=false;
  for(const [i,at] of segment.points.entries()){
   const position=hogwartsWorldPoint(at);
   assert.ok(open(at.x,at.y,6));
   if(i>0){
    const prior=segment.points[i-1],dx=at.x-prior.x,dy=at.y-prior.y;
    const span=Math.hypot(dx,dy),samples=Math.max(1,Math.ceil(span/2));
    assert.ok(span<13,'The guide maintains an even enough visual cadence through doors');
    for(let s=1;s<samples;s++)assert.ok(open(prior.x+dx*s/samples,prior.y+dy*s/samples,6),
     `${segment.floor}: line between dots ${i-1} and ${i} stays inside the walk mask`);
    if(Math.min(Math.abs(dx),Math.abs(dy),Math.abs(Math.abs(dx)-Math.abs(dy)))>.5)curved=true;
   }
   Object.assign(player,position);tickHogwartsDirections(game,player,segment.floor);
  }
  assert.ok(curved,'The route has naturally angled transitions on each floor');
  if(segment.floor!==LOWER){
   const ending=segment.points.at(-1);
   const port=hogwartsMap(segment.floor).ports.find(port=>Math.hypot(port.x-ending.x,port.y-ending.y)<23);
   assert.ok(port,'Guide ends centered at a real stair approach');
   assert.ok(Math.abs((ending.x-port.x)*(port.arrival.y-port.y)-(ending.y-port.y)*(port.arrival.x-port.x))<.001,'Stair approach is on its actual landing axis');
   assert.ok(trainInteraction(game,player));
   tickHogwartsDirections(game,player,game.trainTest.design.activeRoom);
  }
 }
 assert.equal(hogwartsDirectionTrail(player),null);
 assert.ok(game.log.some(line=>line.includes('You’ve reached Potions Classroom')));
});

test('another portrait replaces the trail, and staying close keeps it alive past ten seconds',()=>{
 const {game,player}=setup();
 const [first,second]=['hook-quarterdeck','greenwood-robin'].map(id=>hogwartsPortraitFrames(MAIN).find(p=>p.id===id));
 const route=ask(game,player,first,LOWER,'Potions Classroom');
 game.time+=13;tickHogwartsDirections(game,player,MAIN);
 assert.equal(hogwartsDirectionTrail(player),route);
 game.time=5;
 const replacement=ask(game,player,second,BASEMENT,'Duelling Club');
 assert.notEqual(replacement,route);
 Object.assign(player,hogwartsWorldPoint({x:12,y:12}));
 game.time+=10.3;tickHogwartsDirections(game,player,MAIN);
 assert.equal(hogwartsDirectionTrail(player),replacement);
 game.time+=.8;tickHogwartsDirections(game,player,MAIN);
 assert.equal(hogwartsDirectionTrail(player),null);
});

test('a portrait shows every destination alphabetically without floor or paging menus',()=>{
 const {game,player}=setup();
 const frame=hogwartsPortraitFrames(MAIN).find(p=>p.id==='hook-quarterdeck');
 Object.assign(player,hogwartsWorldPoint(hogwartsPortraitStand(game,frame)));
 assert.ok(trainInteraction(game,player));
 select(game,player,'directions');
 const view=npcDialogueView(game,player), directory=hogwartsDirectionDestinations();
 assert.ok(view.roomDirectory);
 assert.ok(directory.length>20);
 assert.deepEqual(view.choices.slice(0,-2).map(c=>[c.label,c.action]),directory.map(r=>[r.name,'guide:'+r.id]));
 assert.deepEqual(view.choices.slice(-2).map(c=>c.action),['greeting','close']);
 game.inventoryAction(player,'up');
 assert.equal(player.ui.index,view.choices.length-1);
 game.inventoryAction(player,'down');
 assert.equal(player.ui.index,0);
 select(game,player,'greeting');
 assert.equal(player.ui.node,'greeting');
});

test('directional pulse travels in increasing arc length at constant speed, with a shorter bright front and fading tail',()=>{
 const d=[0,12,24,36,48,60,72,84,96];
 for(let i=0;i<5;i++){const elapsed=(i*12+3)/72;assert.equal(hogwartsTrailPulseStrength(d[i],elapsed),3);assert.equal(hogwartsTrailPulseStrength(d[i+1],elapsed),0);if(i>0)assert.equal(hogwartsTrailPulseStrength(d[i-1],elapsed),2);if(i>1)assert.equal(hogwartsTrailPulseStrength(d[i-2],elapsed),1);}
 assert.equal(hogwartsTrailPulseStrength(96,3/72),3);
});
test('real portrait path pulse uses bounded pixel paints, preserves points, viewport and owner filtering',()=>{
 const {game,player}=setup(),frame=hogwartsPortraitFrames(MAIN).find(p=>p.id==='hook-quarterdeck'),route=ask(game,player,frame,LOWER,'Potions Classroom'),segment=route.segments[0],original=JSON.stringify(segment.points);
 const ctx={globalAlpha:1,fillStyle:'',calls:[],save(){},restore(){},fillRect(x,y,w,h){this.calls.push({x,y,w,h,color:this.fillStyle})}},view={left:-Infinity,right:Infinity,top:-Infinity,bottom:Infinity};
 drawHogwartsDirectionTrails(ctx,game,[player],MAIN,view,[player.id]);const first=ctx.calls.filter(v=>v.color==='#fff7d0'&&v.w===3);assert(first.length);assert(ctx.calls.length<=segment.points.length*6);
 game.time+=12/72;ctx.calls=[];drawHogwartsDirectionTrails(ctx,game,[player],MAIN,view,[player.id]);assert.notDeepEqual(ctx.calls.filter(v=>v.color==='#fff7d0'&&v.w===3),first);assert(ctx.calls.length<=segment.points.length*6);assert.equal(JSON.stringify(segment.points),original);
 ctx.calls=[];drawHogwartsDirectionTrails(ctx,game,[player],MAIN,view,[player.id+99]);assert.equal(ctx.calls.length,0);drawHogwartsDirectionTrails(ctx,game,[player],LOWER,view,[player.id]);assert.equal(ctx.calls.length,0);
});
