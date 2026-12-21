import test from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld} from '../src/world.mjs';
import {WILD_TRAILS} from '../src/wild-lands-geography.mjs';
import villa from '../src/published-garden-villa.mjs';
import {makeUnderworldSprite} from '../src/shadow-underworld-art.mjs';

test('Forest decks have no offset row on either river',()=>{
 for(const seed of [1,27,42,100,228]){
  const {terrain}=generateWorld(seed,'forest',{authored:false});
  for(const y of [8,24,40]){
   const row=j=>terrain.slice(50*j,50*j+50).map(k=>k==='bridge');
   assert.deepEqual(row(y-1),row(y));
   assert.deepEqual(row(y+1),row(y));
  }
 }
});
test('The west bog boardwalk connects its two landings',()=>{
 const {terrain}=generateWorld(42,'swamp',{authored:false});
 for(let y=31;y<=36;y++)assert.equal(terrain[y*50+9],'bridge');
 assert.equal(terrain[31*50+10],'bridge');
});
test('Garden Villa paving meets the open width of the back gate',()=>{
 const gate=villa.doors.find(d=>d.kind==='gate'&&d.y===144);
 const path=villa.paths.find(p=>p.y===gate.y+gate.h);
 assert.ok(path.x>=gate.x&&path.x+path.w<=gate.x+gate.w);
});
test('The shadow spires have an uneven underside on the native grid',()=>{
 const s=makeUnderworldSprite('underworld_buttress');
 const row=s.pixels.slice(123*s.width,124*s.width);
 assert.ok(row.some(Boolean)&&row.some(v=>!v));
});
test('The snow lane skirts the full Zonko footprint',()=>{
 const trail=WILD_TRAILS[0];
 for(let i=1;i<trail.length;i++)for(let j=0;j<50;j++){
  const q=j/50,x=trail[i-1][0]*(1-q)+trail[i][0]*q,y=trail[i-1][1]*(1-q)+trail[i][1]*q;
  assert.ok(Math.abs(x-8494)>111||Math.abs(y-3962)>84);
 }
});
