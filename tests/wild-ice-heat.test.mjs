import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {classicIceMeltDepthAt,classicIceRenderPatches} from '../src/ice-thermal.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {stopRailwayStream} from '../src/railway-stream.mjs';
import {nativeWildTile,nativeWildIceMotion,tickNativeWildIceHeat,nativeWildIceDepthAt,hitNativeWildIce,nativeWildWorld} from '../src/wild-native-biomes.mjs';
import {waterAt} from '../src/environment.mjs';
import {wildIceMeltAt,wildIcePropMelted,holdWildIceProp,tickWildIceHeat,drawWildIceMelt,WILD_ICE_REFREEZE_SECONDS,WILD_ICE_BREAK_HITS,wildIceRenderPatches,wildIceMeltDepthAt,hitWildIce} from '../src/wild-ice-heat.mjs';
import {updateTrainWater} from '../src/train-test.mjs';
import {startJump} from '../src/jumping.mjs';
import {enemyCanSeeTarget} from '../src/enemy-sight.mjs';
import {FROSTMERE_FROZEN_LAKE,frostmereFrozenLakeDepthAt} from '../src/frostmere-lake-layout.mjs';
import {applyTorchHit,tickNightEquipment,lightTorchFire,meltEquipmentIce} from '../src/night-equipment.mjs';

function setup(){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Ice explorer');g.start();g.persist=()=>{};g.onSound=()=>{};
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 Object.assign(p,{x:9200,y:5712,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,ui:null,jumpHeight:0,jumpVelocity:0,groundHeight:0});
 p.equipment.hand1='torch';return {g,p,t};
}
test('native lake edge melts to shallow and reforms after longer cooldown while stationary, without editing generated terrain',()=>{
 const {g,p,t}=setup();
 assert.equal(nativeWildTile(t,p.x,p.y),'ice');
 assert.equal(waterAt(g,p.x,p.y),'grass');
 p.slideX=23;
 for(let i=0;i<17;i++){tickNativeWildIceHeat(g);t.time+=.15;}
 assert.equal(nativeWildTile(t,p.x,p.y),'shallow');assert.equal(waterAt(g,p.x,p.y),'shallow');
 assert.deepEqual(nativeWildIceMotion(g,p,1,0,120,1/60),{dx:2,dy:0});assert.equal(p.slideX,0);
 assert.equal(g.blocked(p.x,p.y,5),false);
 p.equipment.hand1=null;
 t.time+=1;tickNativeWildIceHeat(g);assert.equal(wildIceMeltAt(t,p.x,p.y),true);
 for(let i=0;i<400;i++){t.time+=.15;tickNativeWildIceHeat(g);}assert.equal(nativeWildTile(t,p.x,p.y),'ice');assert.equal(waterAt(g,p.x,p.y),'grass');
 assert.equal(g.blocked(p.x,p.y,5),false);
 assert.ok(nativeWildIceMotion(g,p,1,0,120,1/60).dx<2);
});
function mock(){
 const t={time:0,design:{wildLands:true}},a={id:1,x:16,y:16,hp:10,equipment:{hand1:'torch'}},b={id:2,x:16,y:16,hp:10,equipment:{hand2:'lantern'}};
 const g={trainTest:t,players:[a,b],enemies:[],projectileBlocked:()=>false};
 const tile=(x,y)=>x===24&&y===24?'ice':'snow';
 return {a,b,g,t,tile};
}
test('overlapping held heat stays warm, carried inventory and ordinary snow cannot melt',()=>{
 const {a,b,g,t,tile}=mock(),step=()=>tickWildIceHeat(g,t,tile,()=>[]);
 for(let i=0;i<17;i++){step();t.time+=.15;}assert.ok(wildIceMeltAt(t,16,16));assert.equal(wildIceMeltAt(t,48,16),false);
 a.equipment.hand1=null;t.time+=WILD_ICE_REFREEZE_SECONDS+.2;step();assert.ok(wildIceMeltAt(t,16,16));
 b.equipment.hand2=null;b.inventory=[{type:'torch',qty:1}];t.time+=WILD_ICE_REFREEZE_SECONDS+.1;step();assert.equal(wildIceMeltAt(t,16,16),false);
});
test('melted solid props stay absent until their reforming footprint is unoccupied; no mutation/save',()=>{
 const {a,b,g,t,tile}=mock(),prop={id:'ice:1',kind:'ice_spire',_biome:'ice',x:16,y:16,rootY:16,size:36};const copy=structuredClone(prop);
 const step=()=>tickWildIceHeat(g,t,tile,()=>[prop]);
 assert.ok(holdWildIceProp(t,prop));assert.equal(wildIcePropMelted(t,prop),false);for(let i=0;i<17;i++){step();t.time+=.15;}assert.ok(wildIcePropMelted(t,prop));
 a.equipment.hand1=b.equipment.hand2=null;t.time+=WILD_ICE_REFREEZE_SECONDS+.1;step();assert.ok(wildIcePropMelted(t,prop));
 a.x=b.x=150;t.time+=.3;step();assert.equal(wildIcePropMelted(t,prop),false);assert.deepEqual(prop,copy);
});
test('water art uses the dynamic overlay only while melt is live and then restores static art',()=>{
 const {a,b,g,t,tile}=mock(),steps=()=>tickWildIceHeat(g,t,tile,()=>[]);
 const calls=[],c={save(){},restore(){},fillRect(...args){calls.push(args);}};
 for(let i=0;i<17;i++){steps();t.time+=.15;}drawWildIceMelt(c,t,{left:0,top:0,right:32,bottom:32});assert.ok(calls.length>=3);
 a.equipment.hand1=b.equipment.hand2=null;t.time+=WILD_ICE_REFREEZE_SECONDS+.01;steps();
 calls.length=0;drawWildIceMelt(c,t,{left:0,top:0,right:32,bottom:32});assert.equal(calls.length,0);
});
test('classic and wilds keep base terrain immutable while openings refreeze',()=>{
 const {g,p,t}=setup();const before=g.terrain.slice();tickNightEquipment(g,.05);assert.deepEqual(g.terrain,before);
 const a={hp:20,x:16,y:16,equipment:{hand1:'torch'}};
 const classic={players:[a],enemies:[],phase:'play',scenery:[],terrain:Array(2500).fill('ice'),projectileBlocked:()=>false};
 for(let i=0;i<48;i++)tickNightEquipment(classic,.05);assert.equal(classicIceMeltDepthAt(classic,16,16),'shallow');assert.equal(classic.terrain[0],'ice');
 a.equipment.hand1=null;for(let i=0;i<1200;i++)tickNightEquipment(classic,.05);assert.equal(classicIceMeltDepthAt(classic,16,16),null);assert.equal(classic.terrain[0],'ice');
});

const deep={x:9200,y:5904},shore={x:9200,y:5712};
const place=(p,point)=>Object.assign(p,{...point,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,ui:null,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0});
const tick=(g,input={},n=1)=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}};
const strike=(t,p,n)=>{for(let i=0;i<n;i++)hitNativeWildIce(t,p.x,p.y);};
const patch=(t,p)=>wildIceRenderPatches(t).find(v=>p.x>=v.x&&p.x<v.x+v.size&&p.y>=v.y&&p.y<v.y+v.size);
test('native cover classification separates inner lake from shallow ice; both open with shared fatigue',()=>{
 const {g,p,t}=setup();p.equipment.hand1=null;
 assert.equal(nativeWildIceDepthAt(t,deep.x,deep.y),'water');assert.equal(nativeWildIceDepthAt(t,shore.x,shore.y),'shallow');
 let tiny=null;for(let y=5472;y<=6144&&!tiny;y+=32)for(let x=8640;x<=9536&&!tiny;x+=32){const cx=x+16,cy=y+16;if(nativeWildIceDepthAt(t,cx,cy)==='shallow'&&[[32,0],[-32,0],[0,32],[0,-32]].every(([dx,dy])=>nativeWildTile(t,cx+dx,cy+dy)!=='ice'))tiny={x:cx,y:cy};}assert.ok(tiny,'a retained isolated shallow ice patch');strike(t,{...tiny},WILD_ICE_BREAK_HITS);assert.equal(wildIceMeltDepthAt(t,tiny.x,tiny.y),'shallow');
 for(const point of [deep,shore]){
  place(p,point);strike(t,p,WILD_ICE_BREAK_HITS-1);
  assert.equal(wildIceMeltAt(t,p.x,p.y),false);assert.equal(patch(t,p).progress,.9);
  assert.equal(hitNativeWildIce(t,p.x,p.y),true);
  assert.equal(wildIceMeltDepthAt(t,p.x,p.y),nativeWildIceDepthAt(t,p.x,p.y));
  updateTrainWater(t,p);
  assert.equal(p.swimming,point===deep);
  assert.equal(g.blocked(p.x,p.y,5),point===deep,'dry ground creature cannot walk on deep water');
 }
});
test('ten actual jump contacts break one shared deep tile; no duplicate fatigue',()=>{
 const {g,p,t}=setup();p.equipment.hand1=null;place(p,deep);
 for(let i=1;i<=WILD_ICE_BREAK_HITS;i++){
  tick(g,{jump:true});
  assert.ok(p.jumpHeight>0,'started jump '+i);
  for(let frame=0;frame<90&&p.jumpHeight>0;frame++)tick(g);
  assert.equal(p.jumpHeight||0,0);
  if(i<WILD_ICE_BREAK_HITS){assert.equal(patch(t,p)?.progress,i/WILD_ICE_BREAK_HITS,'exact contact '+i);assert.equal(p.swimming,false);}
 }
 assert.ok(wildIceMeltAt(t,p.x,p.y)&&p.swimming);
});
test('surface swimmer heats nearby cover, underwater release cannot breathe or melt; ten distinct ceiling presses release',()=>{
 const {g,p,t}=setup();place(p,deep);p.equipment.hand1='torch';
 tick(g,{},48);
 assert.ok(p.swimming&&!p.underWildIce);assert.equal(waterAt(g,p.x,p.y),'water');
 assert.ok(wildIceMeltAt(t,deep.x+32,deep.y));
 // Dive and move under solid cover without burning another hole.
 tick(g,{attack:true},10);assert.ok(p.diveDepth>.12);
 for(let i=0;i<40&&p.x<deep.x+64;i++)tick(g,{attack:true,x:1});
 assert.ok(p.underWildIce&&p.swimming,'swam beneath adjacent intact tile');
 assert.equal(startJump(p),false,'direct jump path respects ceiling');assert.equal(enemyCanSeeTarget({kind:'crocodile'},p),false,'surface enemies cannot see through intact cover');
 assert.equal(wildIceMeltAt(t,p.x,p.y),false);
 const breath=p.breath;tick(g,{},20);assert.ok(p.breath<breath-.8&&p.diveDepth>=.65&&p.underWildIce);
 assert.equal(wildIceMeltAt(t,p.x,p.y),false);
 for(let i=1;i<=WILD_ICE_BREAK_HITS;i++){
  tick(g,{jump:true},2);tick(g);
  assert.equal(p.jumpHeight||0,0,'no rise through cover');
  if(i<WILD_ICE_BREAK_HITS)assert.equal(patch(t,p)?.progress,i/WILD_ICE_BREAK_HITS);
 }
 assert.ok(wildIceMeltAt(t,p.x,p.y)&&p.swimming&&!p.underWildIce);
 tick(g,{},30);assert.ok(p.diveDepth<.12&&p.breath>breath,'air is accessible only in hole');
});
test('another player opens a shared escape hole, and underwater occupants do not hold a closing hole',()=>{
 const {g,p,t}=setup();p.equipment.hand1=null;place(p,deep);
 p.swimming=true;updateTrainWater(t,p);assert.ok(p.underWildIce&&p.swimming);
 const q=g.addPlayer('pad:0');place(q,{x:deep.x+64,y:deep.y});
 strike(t,q,WILD_ICE_BREAK_HITS);assert.equal(wildIceMeltDepthAt(t,q.x,q.y),'water');
 // Let the creator move away; the shared hole remains available.
 place(q,{x:deep.x+96,y:deep.y});q.swimming=false;
 p.breath=7;
 for(let i=0;i<40&&p.x<deep.x+65;i++)tick(g,{x:1});
 assert.ok(p.swimming&&!p.underWildIce&&wildIceMeltAt(t,p.x,p.y),'swam into shared hole');
 tick(g,{},30);assert.ok(p.breath>7&&p.diveDepth<.12);
 const openPoint={x:p.x,y:p.y};
 t.time+=WILD_ICE_REFREEZE_SECONDS+1;tickNativeWildIceHeat(g);
 assert.ok(wildIceMeltAt(t,openPoint.x,openPoint.y),'surface swimmer holds own hole');
 p.diveDepth=.8;t.time+=1;tickNativeWildIceHeat(g);
 assert.equal(wildIceMeltAt(t,openPoint.x,openPoint.y),false);
 updateTrainWater(t,p);assert.ok(p.underWildIce&&p.swimming,'refrozen cover keeps swimmer below');
 // No transient hole state in a reloaded runtime can strand a valid swimmer:
 // entering a new world with restored swimming remains under and can break out.
 const restored=setup();restored.p.equipment.hand1=null;place(restored.p,deep);restored.p.swimming=true;updateTrainWater(restored.t,restored.p);
 assert.ok(restored.p.underWildIce);strike(restored.t,restored.p,WILD_ICE_BREAK_HITS);updateTrainWater(restored.t,restored.p);
 assert.ok(restored.p.swimming&&!restored.p.underWildIce);
});
test('underwater heat never refreshes openings after dry removal',()=>{
 const {a,b,g,t,tile}=mock();b.equipment.hand2=null;
 const step=()=>tickWildIceHeat(g,t,tile,()=>[]);
 a.swimming=true;a.diveDepth=.8;step();assert.equal(wildIceMeltAt(t,16,16),false);
 a.diveDepth=0;for(let i=0;i<17;i++){t.time+=.15;step();}assert.ok(wildIceMeltAt(t,16,16));
 a.underWildIce=true;a.diveDepth=.8;t.time+=10;step();assert.ok(wildIceMeltAt(t,16,16));
 t.time+=WILD_ICE_REFREEZE_SECONDS;step();assert.equal(wildIceMeltAt(t,16,16),false);
});

test('submerged equipment cannot generate direct fire or ambient classic ice heat',()=>{
 const a={id:1,hp:20,x:16,y:16,faceX:1,faceY:0,swimming:true,diveDepth:.8,equipment:{hand1:'torch'}};
 const enemy={id:2,hp:15,x:18,y:16},g={phase:'play',players:[a],enemies:[enemy],scenery:[],terrain:Array(2500).fill('ice'),projectileBlocked:()=>false};
 assert.equal(applyTorchHit(g,a,enemy),false);assert.equal(lightTorchFire(g,a),false);assert.equal(meltEquipmentIce(g,a),false);
 tickNightEquipment(g,.05);assert.equal(g.terrain[0],'ice');
 a.swimming=false;a.diveDepth=0;for(let i=0;i<48;i++)tickNightEquipment(g,.05);assert.equal(classicIceMeltDepthAt(g,16,16),'shallow');
});

test('authored large Frostmere lake uses native shared deep and shallow ice and clears generated props',()=>{
 const {g,p,t}=setup();p.equipment.hand1=null;
 const center={x:Math.floor(FROSTMERE_FROZEN_LAKE.x/32)*32+16,y:Math.floor(FROSTMERE_FROZEN_LAKE.y/32)*32+16};
 assert.equal(nativeWildIceDepthAt(t,center.x,center.y),'water');assert.equal(nativeWildTile(t,center.x,center.y),'ice');
 const shore=Array.from({length:30},(_,i)=>({x:center.x+i*32,y:center.y})).find(q=>frostmereFrozenLakeDepthAt(q.x,q.y)>3&&frostmereFrozenLakeDepthAt(q.x,q.y)<61);
 assert.ok(shore);assert.equal(nativeWildIceDepthAt(t,shore.x,shore.y),'shallow');
 const r=nativeWildWorld(t,center.x,center.y);
 assert.ok(r.props.every(o=>frostmereFrozenLakeDepthAt(o.x,o.rootY)<0),'no procedural blockers inside lake');
 for(const q of [center,shore]){place(p,q);strike(t,p,WILD_ICE_BREAK_HITS);updateTrainWater(t,p);assert.equal(wildIceMeltDepthAt(t,p.x,p.y),q===center?'water':'shallow');assert.equal(p.swimming,q===center);}
});
