import test from 'node:test';
import assert from 'node:assert/strict';
import {carProject} from '../src/car-projection.mjs';
import {carActorDepth,carBlocks,carSupport} from '../src/car-surface.mjs';
import {drawEnemyHealth} from '../src/enemy-health.mjs';
import {wildBoardCards} from '../src/wild-board-cards.mjs';
import {courtStructures} from '../src/maple-court.mjs';
import {damageStructureVehicle,damageStructureMelee} from '../src/structure-destruction.mjs';
import {wildHomestead,snapshotWildHomestead,restoreWildHomestead} from '../src/wild-homestead-layout.mjs';
import {hearthBlocks} from '../src/floo-footprint.mjs';

test('hood follows the projected car and the cabin stays solid in eight directions',()=>{
 for(let i=0;i<8;i++){
  const v={id:'car',x:100,y:200,w:72,h:144,heading:i*Math.PI/4};
  const p=carProject(v,0,-53),g={house:{vehicles:[v]}};
  assert.equal(carBlocks(v,p.x,p.y,8,0),true);
  assert.equal(carBlocks(v,p.x,p.y,8,24),false);
  assert.equal(carBlocks(v,v.x,v.y,8,24),true);
  assert.equal(carSupport(g,p),24);
  assert.ok(carActorDepth([v],{...p,groundHeight:24},p.y)>v.y);
  v.sink=1;assert.equal(carSupport(g,p),0);
 }
});
test('a diagonal front corner does not cover the near player or expose the far player',()=>{
 const v={id:'car',x:0,y:0,w:72,h:144,heading:-.43};
 for(const side of [-1,1]){
  const p=carProject(v,44*side,39*side);
  assert.equal(carActorDepth([v],p,p.y)>0,side<0);
 }
});
test('an open cottage door can break without its wall and stays broken after restore',()=>{
 const state={neighborhood:true},g={house:{},trainTest:{design:{},finalGame:state}};
 const cottage=courtStructures(state).cottages[1],door=cottage.doors[0];
 damageStructureVehicle(g,{x:door.x+10,y:door.y+38,faceX:0,faceY:-1},180,16);
 assert.ok(door.destroyed);
 assert.ok(cottage.walls.every(w=>!w.destroyed));
 assert.ok(courtStructures(structuredClone(state)).cottages[1].doors[0].destroyed);
 assert.ok(!courtStructures({}).cottages[1].doors[0].destroyed);
});
test('a destroyed homestead hearth stays passable after restoring a checkpoint',()=>{
 const design={wildLands:true},h=wildHomestead(design),g={house:h};
 const {x,y}=h.hearth;
 assert.ok(hearthBlocks(h.hearth,x,y-24,6));
 for(let i=0;i<5;i++)damageStructureMelee(g,{x,y:y+8,faceX:0,faceY:-1},20,42);
 assert.ok(h.hearth.destroyed);
 const copy={wildLands:true};restoreWildHomestead(copy,snapshotWildHomestead(design));
 assert.equal(hearthBlocks(wildHomestead(copy).hearth,x,y-24,6),false);
});
test('only injured living enemies get a proportional bar',()=>{
 const rects=[],pen={fillRect(...r){rects.push(r);}};
 const e={x:30,y:65,hp:100,maxHp:100,faction:'enemy'};
 for(const args of [{},{hp:0},{hp:50,faction:'ally'},{hp:50,hunterPet:true}])drawEnemyHealth(pen,{...e,...args},43);
 assert.equal(rects.length,0);
 drawEnemyHealth(pen,{...e,hp:50},43);
 assert.equal(rects[2][2],Math.round(rects[1][2]/2));
});
test('every built-in clue is two lines and both decks favor automatic defense',()=>{
 for(const c of wildBoardCards)assert.equal(c.verse.split('\n').filter(Boolean).length,2,c.id);
 for(const travel of [true,false]){
  const cards=wildBoardCards.filter(c=>(c.site!=='home')===travel);
  assert.ok(cards.filter(c=>['defeat','survive'].includes(c.mode)).length>cards.length/2);
 }
});
