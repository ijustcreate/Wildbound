import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {classicIceMeltDepthAt} from '../src/ice-thermal.mjs';
import {ITEMS} from '../src/items.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {stopRailwayStream} from '../src/railway-stream.mjs';
import {nativeWildTile,tickNativeWildIceHeat} from '../src/wild-native-biomes.mjs';
import {wildIceMeltAt,wildIceMeltDepthAt,WILD_ICE_REFREEZE_SECONDS,tickWildIceHeat} from '../src/wild-ice-heat.mjs';
import {applyTorchHit,tickNightEquipment} from '../src/night-equipment.mjs';

const bladeIds=Object.keys(ITEMS).filter(id=>ITEMS[id].energyBlade);
const shore={x:9200,y:5712},deep={x:9200,y:5904};
const place=(p,point)=>Object.assign(p,{...point,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,ui:null,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0});
const tick=(g,n=1,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}};
function setup(){const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Ice explorer');g.start();g.persist=()=>{};g.onSound=()=>{};enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];place(p,shore);p.equipment.hand1=p.equipment.hand2=null;return {g,p,t};}
function classic(p){return{phase:'play',players:[p],enemies:[],scenery:[],terrain:Array(2500).fill('ice'),projectileBlocked:()=>false};}
test('every energy blade in either hand heats existing terrain only when visibly extended',()=>{
 assert.ok(bladeIds.length>=17);
 for(const id of bladeIds)for(const hand of ['hand1','hand2']){
  const a={hp:20,x:16,y:16,equipment:{[hand]:id},energyBladeActive:false};
  const g=classic(a);tickNightEquipment(g,.05);assert.equal(g.terrain[0],'ice',id+' classic powered down');
  const t={time:0,design:{wildLands:true}},w={...g,trainTest:t};
  const step=()=>tickWildIceHeat(w,t,(x,y)=>x===24&&y===24?'water':null,()=>[]);
  step();assert.equal(wildIceMeltAt(t,16,16),false,id+' wild powered down');
  a.energyBladeActive=true;
  for(let i=0;i<48;i++)tickNightEquipment(g,.05);assert.equal(classicIceMeltDepthAt(g,16,16),'shallow',id+' classic active');
  for(let i=0;i<17;i++){t.time+=.15;step();}assert.equal(wildIceMeltDepthAt(t,16,16),'water',id+' wild active');
  a.energyBladeActive=false;t.time+=WILD_ICE_REFREEZE_SECONDS+.2;step();assert.equal(wildIceMeltAt(t,16,16),false,id+' refreeze');
 }
});
test('carried blade never heats; retracted saber cannot melt ice prop using torch path',()=>{
 const a={hp:20,x:16,y:16,equipment:{hand1:null},inventory:[{type:'energy_blade_red',qty:1}],energyBladeActive:true};
 const g=classic(a);tickNightEquipment(g,.05);assert.equal(g.terrain[0],'ice');
 const prop={kind:'ice_spire',x:16,y:16,size:32};g.scenery=[prop];
 a.equipment.hand1='energy_blade_red';a.energyBladeActive=false;
 assert.equal(applyTorchHit(g,a,prop),false);assert.equal(prop.depleted,undefined);
 a.energyBladeActive=true;assert.equal(applyTorchHit(g,a,prop),true);assert.equal(prop.depleted,undefined);for(let i=0;i<48;i++)tickNightEquipment(g,.05);assert.ok(prop.depleted);
});
test('surface swimmer heats native lake; retracted or submerged energy blade does not heat',()=>{
 const {g,p,t}=setup();p.equipment.hand1='old_acolyte_saber';p.energyBladeItem=p.equipment.hand1;p.energyBladeActive=false;p.energyBladeIdle=10;
 tick(g,5,{x:1});assert.equal(nativeWildTile(t,p.x,p.y),'ice');assert.equal(p.energyBladeActive,false);
 tick(g,5,{attack:true});tick(g,48);
 assert.equal(p.energyBladeActive,true,'real attack reignites held blade');
 assert.equal(nativeWildTile(t,p.x,p.y),'shallow');
 p.energyBladeActive=false;p.energyBladeIdle=10;for(let i=0;i<400;i++){t.time+=.15;tickNativeWildIceHeat(g);}
 assert.equal(nativeWildTile(t,p.x,p.y),'ice');
 place(p,deep);p.energyBladeActive=true;p.energyBladeIdle=0;tick(g,48);
 assert.ok(p.swimming&&!p.underWildIce);assert.equal(wildIceMeltDepthAt(t,deep.x+32,deep.y),'water');
 tick(g,10,{attack:true});assert.ok(p.diveDepth>.12);
 for(let i=0;i<40&&p.x<deep.x+64;i++)tick(g,1,{attack:true,x:1});
 assert.ok(p.swimming&&p.underWildIce);assert.equal(wildIceMeltAt(t,p.x,p.y),false);
});
test('dive boundary applies to all blades and other heat source still works when saber is off',()=>{
 const a={hp:20,x:16,y:16,equipment:{hand1:'sister_saber_white'},energyBladeActive:true,swimming:true,diveDepth:.8};
 const g=classic(a);tickNightEquipment(g,.05);assert.equal(g.terrain[0],'ice');
 a.diveDepth=0;for(let i=0;i<48;i++)tickNightEquipment(g,.05);assert.equal(classicIceMeltDepthAt(g,16,16),'shallow');
 a.energyBladeActive=false;a.equipment.hand2='torch';g.terrain=Array(2500).fill('ice');for(let i=0;i<48;i++)tickNightEquipment(g,.05);assert.equal(classicIceMeltDepthAt(g,16,16),'shallow');
});

