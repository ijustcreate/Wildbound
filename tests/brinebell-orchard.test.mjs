import test from 'node:test';
import assert from 'node:assert/strict';
import {brinebellBuildings} from '../src/brinebell-layout.mjs';
import {harborWoodland,harborCrownOccludes} from '../src/brinebell-ground-art.mjs';
import {forestTreeForm,treeStructure} from '../src/forest-tree-art.mjs';
import {isOccluded} from '../src/world.mjs';
import {orchardApples,paintOrchardApples} from '../src/orchard-apple-art.mjs';
test('Brinebell orchard, garden and woodland trees use the standard procedural tree fade footprint',()=>{
 const d={wildLands:true},trees=brinebellBuildings(d).flatMap(h=>h.trees).filter(t=>t.kind==='tree'&&!t.harborPlant);
 const apple=trees.find(t=>t.id==='apple-2');
 const woods=harborWoodland({left:apple.x-500,right:apple.x+500,top:apple.y-500,bottom:apple.y+500});
 assert.ok(woods.length&&trees.some(t=>t.id.startsWith('garden-')));
 for(const t of [...trees,...woods]){
  assert.equal(t.procedural,true,t.id);
  assert.equal(isOccluded(t,null,{x:t.x,y:t.rootY-30}),true);
  assert.equal(isOccluded(t,null,{x:t.x,y:t.rootY+15}),false);
  assert.equal(harborCrownOccludes(t,{x:t.x,y:t.rootY+15,hp:10}),false);
  assert.equal(harborCrownOccludes(t,{x:t.x,y:t.rootY-30,hp:10,room:'inside'}),false);
 }
});
test('fruit drops from fifteen per tree to thirteen or fourteen, preserving each crown attachment and seeded layout',()=>{
 const trees=brinebellBuildings({wildLands:true}).flatMap(h=>h.trees).filter(t=>t.id.startsWith('apple-'));
 let count=0;
 for(const t of trees){
  const crowns=forestTreeForm(t).crowns,positions=crowns.flatMap((_,i)=>orchardApples(crowns,i,t.seed));
  assert.ok([13,14].includes(positions.length));count+=positions.length;
  assert.deepEqual(positions,crowns.flatMap((_,i)=>orchardApples(crowns,i,t.seed)));
  for(let i=0;i<crowns.length;i++){
   const [cx,cy,rx,ry]=crowns[i];
   for(const {x,y} of orchardApples(crowns,i,t.seed)){assert.ok(Math.abs(x-cx)<=rx*.5+.5);assert.ok(Math.abs(y-cy)<=ry*.65+.5);}
  }
  let drawn=0;const c={fillRect(){drawn++}};
  for(let i=0;i<crowns.length;i++)paintOrchardApples(c,crowns,i,t.seed);
  assert.equal(drawn,positions.length*7);
 }
 assert.equal(count,67);
});
