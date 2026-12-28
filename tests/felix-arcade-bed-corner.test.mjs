import test from 'node:test';import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';import {give} from '../src/items.mjs';import {enterWildLandsByFloo} from '../src/lobby-floo.mjs';
import {FELIX_ARCADE_ROOM,FELIX_ARCADE_FELIX_BED,felixArcadeBlocked,FELIX_ARCADE_CABINETS,arcadeCabinetAccess} from '../src/felix-arcade-layout.mjs';
import {arcadeFelixResident,tickFelixArcadeResident,arcadeFelixRenderActor,FELIX_ARCADE_REMAINS,nearArcadeFelixRemains} from '../src/felix-arcade-resident.mjs';
import {nearArcadeSeat,nearArcadePrizeBooth} from '../src/felix-arcade-seating.mjs';
const setup=()=>{const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Guest');g.persist=()=>{};give(p.inventory,'floo_powder',2);give(p.inventory,'real_world_pixel',1);assert(enterWildLandsByFloo(g,p,FELIX_ARCADE_ROOM).ok);g.trainTest.preparing=false;return {g,p,a:arcadeFelixResident(g)};};
test('resident uses a real reachable private couch bed, sleeps horizontally by native pose, wakes and resumes games; player stool unaffected',()=>{
 const {g,p,a}=setup(),played=new Set();let asleep=false,woke=false;Object.assign(p,{x:260,y:164});
 for(let i=0;i<3200;i++){tickFelixArcadeResident(g,.05);assert(!felixArcadeBlocked(a.x,a.y,7));if(a.phase==='playing'){played.add(a.cabinet);if(asleep){woke=true;break;}}if(a.phase==='sleeping'){asleep=true;assert.equal(a.x,FELIX_ARCADE_FELIX_BED.x);assert.equal(a.y,282);const pose=arcadeFelixRenderActor(g,43);assert.equal(pose.animationAction,'sleep');assert(pose.arcadeFelixDozing);assert.equal(pose.y,FELIX_ARCADE_FELIX_BED.y-6);}}
 assert(asleep&&woke&&played.size>=2);Object.assign(p,{x:38,y:282});assert(!nearArcadeSeat(g,p));assert.equal(FELIX_ARCADE_FELIX_BED.id,'bench');assert(felixArcadeBlocked(38,301,7));Object.assign(p,{x:422,y:186});assert(nearArcadeSeat(g,p));
});
test('two preserved skeleton IDs have clear individual inspect locations with prize booth and canonical cabinet access untouched',()=>{
 const {g,p}=setup();assert.deepEqual(FELIX_ARCADE_REMAINS.map(a=>a.id),['folded','slumped']);const [below,corner]=FELIX_ARCADE_REMAINS;assert(below.y>282&&below.x<456);assert(corner.y>282&&corner.x>500);for(const o of FELIX_ARCADE_REMAINS){Object.assign(p,{x:o.x,y:o.y,ui:null});assert(!felixArcadeBlocked(p.x,p.y,7));assert.equal(nearArcadeFelixRemains(p)?.id,o.id);}
 Object.assign(p,{x:484,y:289});assert(nearArcadePrizeBooth(g,p));assert.equal(nearArcadeFelixRemains(p),undefined);
 for(const c of FELIX_ARCADE_CABINETS){Object.assign(p,arcadeCabinetAccess(c));assert(!nearArcadeFelixRemains(p));}
});
