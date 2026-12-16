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
  assert.ok(Math.hypot(man.x-dog.x,man.y-dog.y)<(t.keeperPair.excursion||t.keeperPair.running?118:32));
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

test('Silas sits on the rocker, sleeps on the pillow and leaves at dawn',async()=>{
 const {cottageCompany,keeperSeat,keeperBed,cottageBlocked,COTTAGE}=await import('../src/keeper-cottage.mjs');
 const {silasActor}=await import('../src/keeper-humanoid.mjs');
 const t=fixture().trainTest;
 t.design.activeRoom=COTTAGE;
 tendCemetery(t,.05,false,185);
 const [seated]=cottageCompany(t);
 assert.equal(seated.x,keeperSeat.x);
 assert.equal(silasActor(seated).animationAction,'train_sit');
 assert.ok(cottageBlocked(keeperSeat.x,keeperSeat.y));
 tendCemetery(t,.05,true,405);
 const [sleeping]=cottageCompany(t);
 assert.equal(sleeping.x,keeperBed.x+keeperBed.w/2);
 assert.ok(sleeping.asleep);
 assert.match(cemeteryTarget(t,{x:keeperBed.x+keeperBed.w+10,y:sleeping.y}).label,/SLEEPING/);
 tendCemetery(t,.05,false,482);
 assert.deepEqual(cottageCompany(t),[]);
});

test('Cottage furnishings use house models and sleeping residents render above their beds',async()=>{
 const {cottageHouse,cottageCompany,cottageBlocked}=await import('../src/keeper-cottage.mjs');
 const {houseFurnitureKinds,houseFurnitureModel}=await import('../src/house-furniture-model.mjs');
 const [man,dog]=cottageCompany({keeperHome:true,keeperAsleep:true});
 for(const f of cottageHouse.furniture){
  if(['wall_clock','shovel_mount','floo-hearth'].includes(f.kind))continue;
  assert.ok(houseFurnitureKinds.has(f.kind),f.kind);
  assert.ok(houseFurnitureModel(f.kind,f.w,f.h).flat().length>0,f.kind);
  if(f.kind!=='rug')assert.ok(cottageBlocked(f.x+f.w/2,f.y+f.h/2),f.kind);
  if(f.kind==='bed')assert.ok(man.depth>f.y+f.h);
  if(f.kind==='dog_basket')assert.ok(dog.depth>f.y+f.h);
 }
});

test('Five spectral outfits have distinct hand choreography on the native humanoid',async()=>{
 const {spiritPose,spirits,spiritOffset}=await import('../src/cemetery-spirit-motion.mjs');
 assert.equal(new Set(spirits.map(s=>s.outfit)).size,5);
 const gestures=new Set();
 for(const [id,s] of spirits.entries()){
  const path=[];
  for(let i=0;i<16;i++){
   const time=i*s.period/16,offset=spiritOffset(id,time,false);
   const {actor,pose}=spiritPose({id,...offset},time);
   assert.equal(actor.sprite,'player');
   assert.ok(pose.head.every(Number.isFinite)&&pose.pelvis.every(Number.isFinite));
   path.push([...pose.handR,...pose.handL].map(n=>Math.round(n*100)).join(','));
   const earlier=spiritOffset(id,time-.01,false);
   assert.ok(Math.hypot(earlier.x-offset.x,earlier.y-offset.y)<.2);
  }
  assert.ok(new Set(path).size>=8);
  gestures.add(path.join('|'));
 }
 assert.equal(gestures.size,5);
});

test('Pip samples each direction, gait and rest gesture on the dog rig',async()=>{
 const {pipPose,pipAction}=await import('../src/pip-motion.mjs');
 const dog={moving:true,speed:23,distance:1};
 for(let i=0;i<8;i++){
  const angle=i*Math.PI/4;
  Object.assign(dog,{faceX:-Math.sin(angle),faceY:Math.cos(angle)});
  const a=pipPose(dog,0),b=pipPose({...dog,distance:4},0);
  assert.equal(a.direction,i);assert.equal(a.action,'walk');
  assert.notDeepEqual(a.points.frontPawL,b.points.frontPawL);
 }
 assert.equal(pipAction({...dog,speed:30},0),'trot');
 assert.equal(pipAction({idle:2},0),'sit');
 assert.equal(pipAction({wag:2},0),'wag');
 assert.equal(pipAction({home:true},0),'curl');
});

test('Silas scans with a raised world light and Pip follows the path around corners',async()=>{
 const {silasActor,lanternOffset}=await import('../src/keeper-humanoid.mjs');
 const t=fixture().trainTest,heights=new Set(),gazes=new Set(),views=new Set();
 for(let i=0;i<1280;i++){
  t.time+=.05;tendCemetery(t,.05,true,330);
  const {man,dog}=t.keeperPair;
  const [source]=residentLights([man,dog],1,t.time);
  assert.equal(source.height,-lanternOffset(man,t.time).y);
  assert.ok(source.height>=20);
  if(i<100){
   assert.ok(t.keeperPair.walk<=23*t.time+.01);
   gazes.add(Math.round(silasActor(man,t.time).locomotionHeadDirection));
   heights.add(source.height);
  }
  if(dog.moving)views.add(Math.round(Math.atan2(dog.faceY,dog.faceX)*4/Math.PI));
 }
 assert.ok(gazes.size>=3&&heights.size>=5&&views.size>=4);
});

test('Pip follows a scent, faces Iris and runs back along the trail at different tick rates',async()=>{
 const {pipPose,pipAction}=await import('../src/pip-motion.mjs');
 for(const dt of [1/60,.05]){
  const t=fixture().trainTest,seen=new Set();
  let reunited=0,running=false;
  for(let i=0;i<95/dt;i++){
   t.time+=dt;tendCemetery(t,dt,true,345);
   const {dog,man,excursion,trail}=t.keeperPair;
   const action=pipAction(dog,t.time);
   assert.ok(trail.length<85);
   if(action==='alert'){
    const iris=cemeteryResidents(t,cemeteryDoors).find(a=>a.id===1);
    assert.ok((iris.x-dog.x)*dog.faceX+(iris.y-dog.y)*dog.faceY>0);
    seen.add('ghost');
   }
   if(action==='sniff'&&dog.gestureTime>.3&&dog.remaining>.3){
    const target=excursion.target;
    assert.ok(Math.hypot(dog.x-target.x,dog.y-target.y)<28);
    assert.ok(pipPose(dog,t.time).points.head.y>pipPose({...dog,gesture:null},t.time).points.head.y+10);
    seen.add(target.kind);
   }
   if(action==='run')running=true;
   if(running&&Math.hypot(man.x-dog.x,man.y-dog.y)<27&&!excursion){
    reunited++;running=false;
   }
  }
  assert.deepEqual(seen,new Set(['ghost','grave_briar','gravestone']));
  assert.ok(reunited>=3);
 }
});
