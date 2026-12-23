
import assert from 'node:assert/strict';
import test from 'node:test';
import {wildLandsDesign} from '../src/wild-lands.mjs';
import {X,Y,courtWater} from '../src/maple-court.mjs';
import {wildCoastalAnimals,tickWildCoastalCritters,mapleFishHabitat,wildCoastalReleaseSpot,releaseWildCoastalCritter,catchableWildCoastalCritter} from '../src/wild-coastal-critters.mjs';
const pos=(u,v)=>({x:X(u),y:Y(v)});
const make=()=>({nextId:1,players:[{id:1,hp:100,...pos(75,80),faceX:1,faceY:0}],trainTest:{design:wildLandsDesign(),time:1}});
const tick=(g,n=1)=>{for(let i=0;i<n;i++){g.trainTest.time+=.1;tickWildCoastalCritters(g,.1);}};
const fish=g=>wildCoastalAnimals(g).filter(a=>a.kind==='fish');
test('Underlying ocean fish disappear immediately when modern Maple overlays their coastal homes, including a cached population and the 1871 view',()=>{
 const g=make(),p=g.players[0],t=g.trainTest;
 tick(g,10);
 const ocean=fish(g);
 assert.ok(ocean.length>0,'reproduces base coastal fish below park');
 assert.ok(ocean.some(a=>courtWater(a.x,a.y)==='grass'),'actual original bug coordinates');
 const nonFish=wildCoastalAnimals(g).filter(a=>a.kind!=='fish').map(a=>a.id);
 t.finalGame={neighborhood:true,opened:false,western:false};
 assert.equal(fish(g).length,0,'no one-frame stale fish before tick');
 for(const west of [false,true,false]){
  p.mapleWest=t.finalGame.western=west;tick(g,30);
  assert.equal(fish(g).length,0);
  assert.ok(nonFish.every(id=>wildCoastalAnimals(g).some(a=>a.id===id)),'non-fish preserved');
 }
 const saved={design:t.design,time:t.time,finalGame:JSON.parse(JSON.stringify(t.finalGame))};
 const fresh={...g,trainTest:saved};tick(fresh,10);assert.equal(fish(fresh).length,0);
 t.finalGame.opened=true;tick(g,10);
 assert.ok(fish(g).length>0,'ordinary Wilds coastal fish still populate');
});
test('In either timeline inventory fish can release only in real creek water and cannot be lured onto dry land',()=>{
 for(const west of [false,true]){
  const g=make(),p=g.players[0],t=g.trainTest;
  t.finalGame={neighborhood:true,opened:false,western:west};p.mapleWest=west;
  Object.assign(p,pos(75,80));assert.equal(wildCoastalReleaseSpot(g,p,'fish'),null);
  Object.assign(p,pos(176,235));
  const wet=wildCoastalReleaseSpot(g,p,'fish');assert.ok(wet);assert.ok(mapleFishHabitat(wet.x,wet.y));
  releaseWildCoastalCritter(g,p,'fish',wet);tick(g,2);assert.equal(fish(g).length,1);
  Object.assign(p,pos(167,235));tick(g,600);
  for(const a of fish(g))assert.ok(mapleFishHabitat(a.x,a.y));
  assert.equal(fish(g).length,1);
  const local=fish(g)[0];Object.assign(local,pos(75,80));assert.equal(fish(g).length,0,'stale invalid fish hidden before update');
  assert.equal(catchableWildCoastalCritter(g,p)?.kind==='fish',false);
  tick(g);assert.equal(fish(g).length,1);assert.ok(mapleFishHabitat(fish(g)[0].x,fish(g)[0].y));
 }
});

