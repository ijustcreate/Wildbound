import test from 'node:test';
import assert from 'node:assert/strict';
import {shoreRockFoam} from '../src/shore-rock-foam.mjs';
test('shore rock centered on dry bank still gets foam on wet-facing edge only',()=>{
 const rock={kind:'rock',coastal:true,x:100,y:110,rootY:110,size:100,beachFootprint:[28,12]};
 const wet=(x,y)=>y<100;
 const a=shoreRockFoam(rock,0,wet),b=shoreRockFoam(rock,2,wet);
 assert.ok(a.length>5&&a.length<=40);
 assert.ok(a.every(p=>p.y<=100));
 assert.notDeepEqual(a,b);
 assert.deepEqual(shoreRockFoam({...rock,depleted:true},0,wet),[]);
 assert.deepEqual(shoreRockFoam(rock,0,()=>false),[]);
});