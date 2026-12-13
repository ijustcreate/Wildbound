import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {tickBoardEncounters,availablePieces} from '../src/wild-board-encounters.mjs';
import {harvest} from '../src/environment.mjs';
import {igniteBushAt} from '../src/bush-fire.mjs';
import {give,stat,socketTrinket,socketCount,ITEMS,sellStack} from '../src/items.mjs';
import {tickWildBiomeLeash,WILD_BIOME_GROUPS} from '../src/wild-biome-spawns.mjs';
import {routineByKind,tickWildRoam} from '../src/wild-roaming.mjs';
import {shoreGoblinMotion,shoreSwimPose} from '../src/shore-goblin-motion.mjs';
import {estuarySalinity} from '../src/wild-water-art.mjs';
function fixture(){
 const g=new Game(()=>.5),p=g.addPlayer('keyboard');
 g.start();g.openingBoard=false;g.persist=()=>{};g.onSound=()=>{};
 g.terrain.fill('grass');g.enemies=[];g.scenery=[];
 return {g,p};
}
test('two players take the last and first pieces together, no double claims',()=>{
 const players=[200,0,0].map((x,id)=>({x,id,y:0,hp:1,device:'p'+id}));
 const g={players,enemies:[],trainTest:{design:{wildLands:true}}};
 const q={card:{id:'wild-4',mode:'trail',site:'home',mechanic:'carriers',name:'Pieces'},index:0,steps:[0,100,200].map(x=>({x,y:0})),time:0,group:1,travelers:[]};
 const s={quests:[q]},press={interact:true};
 assert.equal(availablePieces(q).length,3);
 tickBoardEncounters(g,s,.03,{p0:press,p1:press,p2:press});
 assert.deepEqual(availablePieces(q),[q.steps[1]]);
 tickBoardEncounters(g,s,.03,{});players[2].x=100;
 tickBoardEncounters(g,s,.03,{p2:press});assert.ok(q.done);
});
test('sapphire adds mana and regeneration only in gear and sells loose',()=>{
 const {p}=fixture();
 const type=Object.keys(ITEMS).find(k=>socketCount(k)>0);
 const slot=ITEMS[type].slot;p.equipment[slot]=type;
 const mana=stat(p,'maxMana'),regen=stat(p,'manaRegen');
 give(p.inventory,'sapphire');const index=p.inventory.findIndex(i=>i?.type==='sapphire');
 assert.ok(socketTrinket(p,{mode:'gear',slot},index));
 assert.equal(stat(p,'maxMana'),mana+25);assert.equal(stat(p,'manaRegen'),regen+2);
 const before=p.coins;give(p.inventory,'sapphire');sellStack(p,index);assert.equal(p.coins,before+60);
});
test('palm drops fruit once and a coconut heals',()=>{
 const {g,p}=fixture();Object.assign(p,{x:600,y:600,faceX:1,faceY:0});
 g.scenery=[{kind:'palm',x:634,y:600,rootY:614,size:100,coconuts:3}];
 harvest(g,p,14,60);harvest(g,p,14,60);
 const fruit=g.loot.filter(a=>a.type==='coconut');assert.equal(fruit.length,1);assert.equal(fruit[0].qty,3);
 p.hp=1;give(p.inventory,'coconut');assert.ok(g.useCoconut(p));assert.equal(p.hp,19);
});
test('fire lights trees but spares redwoods',()=>{
 for(const kind of ['tree','snow_tree','palm','redwood']){
  const g={scenery:[{kind,x:50,y:50,rootY:70,size:80}]};
  assert.equal(igniteBushAt(g,50,66),kind!=='redwood');
 }
});
test('each biome enemy has an idle routine, bounded travel and pauses',()=>{
 const kinds=new Set(Object.values(WILD_BIOME_GROUPS).flat(2));
 const g={trainTest:{time:0},moveActor(e,x,y){e.x+=x;e.y+=y;return Math.hypot(x,y);}};
 for(const kind of kinds){
  assert.ok(routineByKind[kind],kind);
  const e={kind,id:4,speed:70,x:0,y:0,homeX:0,homeY:0};
  let walks=0,rests=0;
  for(let i=0;i<600;i++){
   g.trainTest.time=i*.04;tickWildRoam(g,e,.04,{});
   if(e.moving)walks++;else if(walks)rests++;
   assert.ok(Math.hypot(e.x,e.y)<90,kind);
  }
  if(routineByKind[kind]==='lookout')assert.ok(e.faceX);
  else assert.ok(walks&&rests,kind);
 }
});
test('dormant guards walk uninterrupted legs and rest, then engage immediately',()=>{
 const e={kind:'shore_goblin',merlockCampCenter:{x:0,y:0},merlockPost:0,wildSpawnKey:'camp',hp:70,x:0,y:0,homeX:0,homeY:0,step:0,speed:65};
 const g={trainTest:{time:0},moveActor(e,x,y){e.x+=x;e.y+=y;return Math.hypot(x,y);}};
 let starts=0;
 for(let i=0;i<600;i++){
  g.trainTest.time=i/60;const moving=e.moving;
  tickWildBiomeLeash(g,e,1/60,[]);if(!moving&&e.moving)starts++;
 }
 assert.equal(starts,2);assert.equal(tickWildBiomeLeash(g,e,.03,[{}]),false);
});
test('a murlock enters deep water and lands a hit, then a tap strikes and a dive cancels',()=>{
 const {g,p}=fixture();g.environment='house';
 g.house={pools:[{x:300,y:300,w:200,h:200}],walls:[],doors:[],furniture:[]};
 const e={id:g.nextId++,kind:'shore_goblin',shoreRole:'melee',group:8,x:275,y:350,hp:72,maxHp:72,speed:65,damage:11,state:'hunt',timer:0,cooldown:0,faceX:1,faceY:0,step:0};
 g.configureCreature(e,false);g.enemies=[e];
 Object.assign(p,{x:380,y:350,hp:100,invuln:0,faceX:-1,faceY:0});
 for(let i=0;i<150&&p.hp===100;i++)g.update(.04,{});
 assert.ok(e.swimming&&p.hp<100,JSON.stringify([e.x,e.y,p.hp,e.state]));
 assert.notDeepEqual(shoreSwimPose(shoreGoblinMotion,e,0).handL,shoreSwimPose(shoreGoblinMotion,e,.4).handL);
 p.stun=0;p.equipment.hand1='sword';p.equipment.hand2=null;e.x=p.x-23;
 g.update(.04,{keyboard:{attack:true}});g.update(.04,{keyboard:{}});
 assert.ok(p.attack>0);
 for(let i=0;i<11;i++)g.update(.04,{});
 assert.ok(e.hp<72);
 for(let i=0;i<12;i++)g.update(.04,{keyboard:{attack:true}});
 g.update(.04,{});assert.ok(p.diveDepth>.12&&!p.attack);
});
test('estuary blends without a salinity jump across the coast',()=>{
 let last=0;
 for(let y=8890;y<=9220;y+=2){const t=estuarySalinity(6240,y);assert.ok(Math.abs(t-last)<.04);last=t;}
 assert.equal(last,1);
});

test('a blocked patrol rests and hands off to combat without waiting for another movement tick',()=>{
 const e={kind:'skeleton',id:4,homeX:7048,homeY:8652,x:7048,y:8652,wildSpawnKey:'solo',speed:60,hp:40};
 let attempts=0;
 const g={trainTest:{time:0,design:{wildLands:true}},moveActor(){attempts++;return 0;}};
 for(let i=0;i<240;i++)tickWildBiomeLeash(g,e,1/60,[]);
 assert.ok(attempts>0&&attempts<8);
 assert.equal(tickWildBiomeLeash(g,e,1/60,[{}]),false);
 assert.equal(e.state,'hunt');
});
test('a pack moves on the same bearing from separate den offsets',()=>{
 const g={trainTest:{time:0},moveActor(e,x,y){e.x+=x;e.y+=y;return Math.hypot(x,y);}};
 const wolves=[0,1,2].map(i=>({id:i,kind:'wolf',speed:65,group:'den',wildWolfPackSize:3,x:i*40,y:0,homeX:i*40,homeY:0}));
 for(let i=0;i<80;i++)for(const wolf of wolves)tickWildRoam(g,wolf,.04,{});
 for(const e of wolves){
  const dot=e.faceX*wolves[0].faceX+e.faceY*wolves[0].faceY;
  assert.ok(dot>.94);
 }
});
