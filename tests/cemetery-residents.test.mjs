import test from 'node:test';
import assert from 'node:assert/strict';
import {cemeteryDoors,stairs,VAULTS,cemeteryTarget,useCemetery} from '../src/cemetery-vaults.mjs';
import {cemeteryResidents,tendCemetery} from '../src/cemetery-residents.mjs';
import {residentLights} from '../src/cemetery-resident-art.mjs';

function fixture(){
 const t={design:{wildLands:true},nativeCollision:new Map(),time:0};
 return {trainTest:t};
}
function talk(g,id){
 const t=g.trainTest,a=cemeteryResidents(t,cemeteryDoors).find(o=>o.id===id);
 assert.equal(cemeteryTarget(t,a).person.id,id);
 assert.ok(useCemetery(g,{x:a.x,y:a.y}));
}
test('The keeper tends several spots, pauses to chat and brings Pip and a light on patrol',()=>{
 const g=fixture(),t=g.trainTest;
 const flowers=new Set();
 for(let j=0;j<400;j++){
  t.time+=.05;tendCemetery(t,.05,false);
  const {man}=t.keeperPair;
  if(man.tending)flowers.add(man.x);
 }
 assert.equal(flowers.size,3);
 const {man,dog}=t.keeperPair;
 talk(g,'keeper');
 const before=man.x;
 t.time+=1;tendCemetery(t,.05,true);
 assert.equal(man.x,before);
 let north=false;
 for(let j=0;j<1800;j++){
  const {x,y}=man;
  t.time+=.05;tendCemetery(t,.05,true);
  assert.ok(Math.hypot(x-man.x,y-man.y)<2);
  assert.ok(Math.hypot(man.x-dog.x,man.y-dog.y)<32);
  assert.ok(!man.tending);
  if(dog.y<6100)north=true;
 }
 assert.ok(north);
 assert.equal(residentLights([man,dog],0,t.time).length,0);
 const [light]=residentLights([man,dog],1,t.time);
 assert.ok(Math.abs(light.x-man.x)<15&&light.y===man.y);
});
test('The shell is available only after the confession and is handed back once',()=>{
 const g=fixture(),t=g.trainTest;
 talk(g,4);
 assert.ok(!t.cemeteryStory.shell);
 talk(g,3);talk(g,3);
 assert.equal(t.cemeteryStory.shell,1);
 t.design.activeRoom=VAULTS;
 const p={x:stairs[3].x,y:stairs[3].y-180};
 assert.ok(useCemetery(g,p));
 assert.equal(t.cemeteryStory.shell,2);
 assert.equal(cemeteryTarget(t,p).shrine,3);
 delete t.design.activeRoom;
 talk(g,4);talk(g,3);talk(g,4);
 assert.equal(t.cemeteryStory.shell,3);
});
test('Bram only visits Nell after both messages and returns home at dawn',()=>{
 const g=fixture(),t=g.trainTest;
 const bram=()=>cemeteryResidents(t,cemeteryDoors).find(o=>o.id===2);
 t.cemeteryNight=true;
 talk(g,2);talk(g,0);talk(g,0);
 assert.equal(t.cemeteryStory.love,1);
 talk(g,2);
 assert.ok(!bram().duet);
 talk(g,0);
 assert.ok(bram().duet&&Math.abs(bram().x-cemeteryDoors[0].x)<30);
 t.cemeteryNight=false;
 assert.ok(Math.abs(bram().x-cemeteryDoors[2].x)<80);
});

test('The garden and cottage never show two copies of the pair',async()=>{
 const {cottageCompany,dogBed,room,cottageBlocked,COTTAGE,threshold}=await import('../src/keeper-cottage.mjs');
 const t=fixture().trainTest;
 for(const [elapsed,home] of [[180,true],[230,false],[360,false],[415,true],[481,false]]){
  for(let i=0;i<1300;i++){
   t.time+=.05;tendCemetery(t,.05,elapsed>=300&&elapsed<450,elapsed);
   const indoors=cottageCompany(t);
   const outdoors=cemeteryResidents(t,cemeteryDoors).filter(a=>typeof a.id==='string');
   assert.equal(indoors.length+outdoors.length,2);
  }
  assert.equal(!!t.keeperHome,home);
  if(home){
   const pip=cottageCompany(t).find(a=>a.id==='dog');
   assert.equal(pip.x,dogBed.x);assert.equal(pip.y,dogBed.y);
  }
 }
 t.design.activeRoom=COTTAGE;
 assert.ok(cottageBlocked(room.x,room.y-70));
 assert.ok(cottageBlocked(dogBed.x,dogBed.y));
 assert.ok(!cottageBlocked(threshold.x,threshold.y-28));
 assert.equal(cemeteryTarget(t,{x:threshold.x,y:threshold.y-28}).label,'LEAVE COTTAGE');
 assert.ok(cemeteryTarget(t,{x:dogBed.x,y:dogBed.y+20}).basket);
});
