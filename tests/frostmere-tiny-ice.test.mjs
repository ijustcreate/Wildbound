import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/core.mjs';
import {thinTinyFrostmerePatches} from '../src/frostmere-tiny-ice.mjs';
import {paintWildTerrainTransition} from '../src/wild-terrain-transitions.mjs';
test('exactly half eligible one/two-cell components are removed; large, edge and basin components survive',()=>{
 const old=Array(2500).fill('snow');const put=(x,y)=>old[y*50+x]='ice';
 const tiny=[[3,4],[8,4],[16,4],[22,4],[30,4],[40,4]];
 for(const [x,y] of tiny)put(x,y);put(22,5);put(40,5);
 for(const [x,y] of [[0,9],[35,20],[35,21],[36,21],[13,14]])put(x,y);
 const copy=thinTinyFrostmerePatches(old,4,0);assert.deepEqual(copy,thinTinyFrostmerePatches(old,4,0));assert.equal(tiny.filter(([x,y])=>copy[y*50+x]==='snow').length,3);
 for(const [x,y] of [[0,9],[35,20],[35,21],[36,21],[13,14]])assert.equal(copy[y*50+x],'ice');
 assert.equal(old.filter(k=>k==='ice').length,13);
});
test('frozen pond next to grass no longer disables neighboring snow to grass transition',()=>{
 const c={globalAlpha:1,fillRect(){this.calls++;},calls:0};
 paintWildTerrainTransition(c,6688,1008,6688,1008,1,(x,y)=>x<6704?'forest':y<1024?'frozen-water':'ice');assert.ok(c.calls>0);assert.equal(c.globalAlpha,1);
 const center={globalAlpha:1,calls:0,fillRect(){this.calls++;}};
 paintWildTerrainTransition(center,6688,1008,6688,1008,1,(x,y)=>x<6704?'ice':'frozen-water');assert.equal(center.calls,0,'preserve interior snow/ice native shoreline art');
});
