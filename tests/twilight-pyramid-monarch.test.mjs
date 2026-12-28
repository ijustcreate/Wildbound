import test from 'node:test';
import assert from 'node:assert/strict';
import {treasureSites} from '../src/treasure-sites.mjs';
import {tickDiagonCritters,visitDiagonCritters,diagonCritterPrompt,catchDiagonCritter} from '../src/diagon-critters.mjs';
const id='buried-jeweled-scarab';
const world=()=>({phase:'play',players:[],trainTest:{time:0,design:{wildLands:true}},blocked:()=>false});
function visible(g){const map=new Map();visitDiagonCritters(g,a=>{if(a.siteId)map.set(a.siteId,a)});return map;}
test('ordinary pyramid monarch vanishes immediately in Twilight, freezes its patrol, and returns unchanged',()=>{
 const g=world();tickDiagonCritters(g,.01);
 const normal=visible(g),a=normal.get(id);assert.ok(a);
 const p={id:1,hp:100,x:a.x-10,y:a.y,faceX:1,faceY:0,equipment:{hand1:'critter_net'},inventory:[{type:'empty_jar',qty:1}]};g.players=[p];
 assert.match(diagonCritterPrompt(g,p),/MONARCH/);
 g.trainTest.activeTwilightReality=true;const frozen=structuredClone(a);
 assert.equal(visible(g).has(id),false);assert.equal(visible(g).size,normal.size-1);
 assert.equal(diagonCritterPrompt(g,p),'');assert.equal(catchDiagonCritter(g,p),false);
 g.trainTest.time=2;tickDiagonCritters(g,2);
 assert.deepEqual(a,frozen);assert.ok(treasureSites(g).some(s=>s.id===id));
 g.trainTest.activeTwilightReality=false;assert.equal(visible(g).get(id),a);
 assert.match(diagonCritterPrompt(g,p),/MONARCH/);
});
test('fresh Twilight visit never wakes the pyramid monarch but all other treasure patrols remain; ordinary arrival wakes it',()=>{
 const g=world();g.trainTest.activeTwilightReality=true;tickDiagonCritters(g,.01);
 const found=visible(g);assert.ok(!found.has(id));assert.equal(found.size,treasureSites(g).length-1);
 g.trainTest.activeTwilightReality=false;g.trainTest.time=1.1;tickDiagonCritters(g,.01);assert.ok(visible(g).has(id));
 for(const [key,a] of found)assert.equal(visible(g).get(key),a);
});
