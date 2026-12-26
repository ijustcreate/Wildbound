import assert from 'node:assert/strict';
import {test} from 'node:test';
import {sandpiperHomes,tickSandpiper} from '../src/sandpiper-coast.mjs';
const habitat=(x,y)=>Math.abs(y)<=40;
const home={id:'s',x:0,y:0,tx:1,ty:0,random:.76};
test('deterministic flock never exceeds three distinct shoreline homes',()=>{
 const a=sandpiperHomes(home,habitat);assert.deepEqual(a,sandpiperHomes(home,habitat));assert.ok(a.length>=1&&a.length<=3);assert.equal(new Set(a.map(p=>p.id)).size,a.length);assert.ok(a.every(p=>habitat(p.x,p.y)));
 assert.deepEqual(sandpiperHomes(home,()=>false),[]);
});
test('ground scuttle flees, then flight lands safely; shallow step splashes expire',()=>{
 const a=sandpiperHomes(home,habitat)[0],x=a.x;
 tickSandpiper(a,.1,10,[{x:x-40,y:a.y,hp:1}],habitat,()=>true);
 assert.ok(a.x>x+5);assert.ok(a.splash.until>10);
 tickSandpiper(a,.1,10.1,[{x:a.x-3,y:a.y,hp:1}],habitat,()=>true);
 assert.ok(a.flight);
 for(let i=0;i<20;i++)tickSandpiper(a,.1,10.2+i*.1,[],habitat,()=>false);
 assert.equal(a.flight,null);assert.equal(a.flightHeight,0);assert.ok(habitat(a.x,a.y));assert.ok(a.splash.until<12);
});
