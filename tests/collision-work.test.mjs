import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {stationHouse} from '../src/railway-station.mjs';
import {footprintHit} from '../src/world.mjs';
import {structureBlocked,withStructureCollisionQueries} from '../src/expansion.mjs';

test('station geometry follows in-place edits without replacing live furniture every probe',()=>{
 const station={x:200,y:300,w:480,h:220,doorSides:['north','west']},d={station};
 let h=stationHouse(d);
 h.furniture[0].destroyed=true;
 assert.equal(stationHouse(d),h);
 for(const edit of [()=>station.x++,()=>station.h++,()=>station.doorSides.reverse(),()=>station.doorSides.pop(),
   ()=>station.doorSide='east',()=>station.layoutVariant=3,()=>station.platformOnly=true,()=>station.platformOnly=false]){
  edit();
  const next=stationHouse(d);
  assert.notEqual(next,h);assert.equal(stationHouse(d),next);
  h=next;
 }
});

test('a straight movement only probes its changed axis, and diagonal sliding still checks both',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard');
 g.start();g.enemies=[];g.terrain.fill('grass');g.scenery=[];
 Object.assign(p,{x:500,y:500});
 const probes=[];
 g.blocked=(x,y)=>{probes.push([x,y]);return x>500;};
 g.moveActor(p,0,6);
 assert.deepEqual(probes,[[500,503],[500,506]]);
 probes.length=0;g.moveActor(p,2,-2);
 assert.deepEqual(probes,[[502,506],[500,504]]);
 assert.equal(p.x,500);assert.equal(p.y,504);
});

test('structure queries reuse live state and rebuild when a section moves between ticks',()=>{
 const door={kind:'door',x:230,y:210,w:40,h:42},wall={kind:'wall',x:800,y:300,w:40,h:40};
 const g={house:{walls:[wall],doors:[door],furniture:[],floors:[]}};
 const probe=(x,y)=>structureBlocked(g,x,y,8,false,0);
 const tick=()=>withStructureCollisionQueries(g,()=>[probe(245,215),probe(305,305),probe(805,305)]);
 assert.deepEqual(tick(),[true,false,true]);
 door.open=true;wall.x=300;
 assert.deepEqual(tick(),[false,true,false]);
 g.house.walls[0]={...wall,destroyed:true};
 assert.deepEqual(tick(),[false,false,false]);
 g.house.walls[0].destroyed=false;
 assert.deepEqual(tick(),[false,true,false]);
 withStructureCollisionQueries(g,()=>{
  assert.equal(probe(305,305),true);
  g.house.walls[0].x=800;g.house.destructionRevision=1;
  assert.equal(probe(805,305),true);
 });
 g.house.walls[0].x=300;
 assert.deepEqual(tick(),[false,true,false]);
 withStructureCollisionQueries(g,()=>{for(let i=0;i<512;i++)probe(i*256,-700);});
 assert.deepEqual(tick(),[false,true,false]);
});

test('procedural obstacle dimensions, chipped rocks and strict tangency match the full distance formula',()=>{
 const cases={tree:[12,8,.35],snow_tree:[8,6,.35],leafless_tree:[12,8,.35],ice_rock:[25,10,.19],
   ice_spire:[25,10,.19],frozen_log:[28,7,.19],winter_cache:[20,12,.19],winter_lodge:[36,11,.19],
   winter_lantern:[4,4,.19],rock:[12.5,8,.19],forest_ruin:[25,28,0]};
 for(const [kind,[half,depth,s]] of Object.entries(cases))for(const chipped of [0,2,9]){
  const prop={kind,procedural:true,x:50,y:120,size:64,width:50,depth,chipped};
  const w=kind==='rock'?Math.max(10,25-chipped*3)/2:half,base=prop.y+64*s;
  for(const radius of [0,.5,5,8,16])for(const dx of [-w-3,-w,w,w+3,w+radius,w+radius-1e-9,0,122])
   for(const dy of [-depth-4,-depth,0,4,radius,radius-1e-9,300]){
    const x=prop.x+dx,y=base+dy;
    const d=Math.hypot(x-Math.max(prop.x-w,Math.min(x,prop.x+w)),y-Math.max(base-depth,Math.min(y,base)));
    assert.equal(footprintHit(prop,null,x,y,radius),d<radius,kind);
   }
 }
});
