import test from 'node:test';
import assert from 'node:assert/strict';
import {woodlandSparrowFlight} from '../src/maple-wildlife.mjs';
import {projectPoint} from '../src/actor-projection.mjs';
import {advanceScenes,sceneFor} from '../src/field-scenes.mjs';
import {nearbyFruit} from '../src/sparrow-foraging.mjs';
import {cottages} from '../src/maple-court.mjs';
import {drawChestCritter,tickChestCritters} from '../src/supply-chest-critters.mjs';

test('the beak leads the woodland flight in both directions',()=>{
 for(const start of [0,7.5]){
  const a=woodlandSparrowFlight(start+.6),b=woodlandSparrowFlight(start+1.5);
  assert.ok(projectPoint([0,1,0],a.direction).x*(b.dx-a.dx)>0);
 }
});

test('walkable home floors exclude new and existing ground flocks',()=>{
 const g={phase:'play',time:1,generatedEnvironment:'forest',players:[{hp:10,x:300,y:300}],enemies:[],blocked:()=>false};
 advanceScenes(g,.01);
 const f=sceneFor(g).flocks[0],[[dx,dy]]=f.offsets;
 g.house={floors:[{x:f.x+dx-5,y:f.y+dy-5,w:10,h:10}]};
 advanceScenes(g,.7);
 assert.equal(sceneFor(g).flocks.length,0);
 advanceScenes(g,.7);
 assert.equal(sceneFor(g).flocks.length,0);
 g.house.floors=[];
 advanceScenes(g,.7);
 assert.equal(sceneFor(g).flocks.length,1);
});

test('an open cottage cannot attract birds with fruit or spawn chest sparrows',()=>{
 const b=cottages[0],x=(b.left+b.right)/2,y=(b.top+b.front)/2;
 const g={trainTest:{design:{wildLands:true},finalGame:{neighborhood:true}},players:[],
  generatedEnvironment:'forest',supplyChests:[{x,y}],baits:[{type:'fruit',x,y,life:10}]};
 assert.equal(nearbyFruit(g,{x,y}),null);
 tickChestCritters(g,.01);
 assert.equal(g.supplyChests[0].critter,undefined);
});

test('a previously perched chest bird disappears when a home covers it',()=>{
 const chest={x:80,y:80},g={generatedEnvironment:'forest',players:[],supplyChests:[chest]};
 tickChestCritters(g,.01);
 assert.equal(chest.critter.phase,'perched');
 g.house={floors:[{x:30,y:30,w:100,h:100}]};
 tickChestCritters(g,.01);
 assert.equal(chest.critter,undefined);
});

test('chest birds face away from a player approaching from either side',()=>{
 for(const side of [-1,1]){
  const chest={x:0,y:0};
  tickChestCritters({generatedEnvironment:'forest',players:[{hp:10,x:side*15,y:0}],supplyChests:[chest]},.05);
  let facing=1;
  drawChestCritter({save(){},restore(){},translate(){},scale(x){facing=x},fillRect(){}},chest,1);
  assert.equal(facing,-side);
 }
});
