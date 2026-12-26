import {test} from 'node:test';
import assert from 'node:assert/strict';
import {shoreStarfishAt,drawShoreStarfish} from '../src/shore-starfish-art.mjs';
test('starfish are rare, stable, seed-dependent and wholly in shallow water',()=>{
 const candidates=[],different=[];
 for(let y=-320;y<3200;y+=32)for(let x=-320;x<3200;x+=32){
  const a=shoreStarfishAt(x,y,42,()=>true);
  assert.deepEqual(a,shoreStarfishAt(x,y,42,()=>true));
  if(a){
   candidates.push(a);
   assert.ok(a.x>=x+8&&a.x<x+24&&a.y>=y+8&&a.y<y+24);
   assert.equal(shoreStarfishAt(x,y,42,(px,py)=>px===a.x&&py===a.y),null);
  }
  assert.equal(shoreStarfishAt(x,y,42,()=>false),null);
  const b=shoreStarfishAt(x,y,43,()=>true);if(b)different.push(b);
 }
 assert.ok(candidates.length>400&&candidates.length<850);
 assert.notDeepEqual(candidates,different);
 assert.equal(new Set(candidates.map(a=>a.variant)).size,3);
 assert.equal(new Set(candidates.map(a=>a.turn)).size,4);
});
test('small native arms preserve context and bounded fill cost',()=>{
 let fills=0,saves=0;
 const c={globalAlpha:1,save(){saves++;},restore(){saves--;},translate(){},rotate(){},fillRect(){fills++;}};
 drawShoreStarfish(c,{x:0,y:0,variant:1,turn:2});
 assert.equal(saves,0);assert.ok(fills>20&&fills<60);
});
