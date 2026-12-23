import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {ITEMS} from '../src/items.mjs';
import {propBase} from '../src/environment.mjs';
import {energyBladeCanCut} from '../src/energy-blade.mjs';
import {equipmentIceHeatRadius} from '../src/equipment-ice-heat.mjs';
import {growthScale,STRANGE_MUSHROOM} from '../src/strange-mushroom.mjs';
import {damageDebug,snapshotDamageDebug,setDamageDebug} from '../src/damage-range-debug.mjs';
import {overlookMazeFor,damageOverlookMelee} from '../src/overlook-maze.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';

const bladeIds=Object.keys(ITEMS).filter(id=>ITEMS[id].energyBlade);
const damageOf=o=>Object.values(o.sectionDamage||{}).reduce((sum,c)=>sum+c.damage,0);
function setup(id='energy_blade_blue',slot='hand1'){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Saber tester');g.start();g.persist=()=>{};g.onSound=()=>{};
 Object.assign(g,{phase:'play',openingBoard:false,scenery:[],enemies:[],house:{walls:[],doors:[],furniture:[],floors:[],pools:[],featuresVersion:1},weather:null,loot:[]});
 g.terrain.fill('grass');Object.assign(p,{x:400,y:400,faceX:1,faceY:0,hp:100,maxHp:100,equipment:{[slot]:id},inventory:[],invincible:true,attackReach:1,attackArc:90});
 const tick=(n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.025,{keyboard:input});}};
 const tap=()=>{tick(1,{attack:true});tick(18);};
 const charge=()=>{tick(48,{attack:true,block:true,aimX:1});tick(1,{block:true});tick(32);};
 const w=(x=445,extra={})=>({kind:'wall',x,y:370,w:20,h:80,...extra});
 const tree=(x=448,extra={})=>({kind:'tree',x,y:400,rootY:414,size:64,procedural:true,maxHarvest:1000,...extra});
 return {g,p,tick,tap,charge,w,tree};
}

test('every energy blade and each legitimate held hand makes a physical contact at actual attack input, once',()=>{
 assert.equal(bladeIds.length,17);
 for(const id of bladeIds)for(const slot of ['hand1','hand2']){
  const {g,p,tick,tap,w,tree}=setup(id,slot);
  const wall=w(),prop=tree(445);g.house.walls=[wall];g.scenery=[prop];
  // One tree and one structure are separate existing contact classes.
  // Separate them into unobstructed lanes for the same real swing input.
  g.scenery=[];tick(3);assert.equal(damageOf(wall),0);tap();
  assert.ok(damageOf(wall)>=20,id+' '+slot+' wall');
  const value=damageOf(wall);tick(22);assert.equal(damageOf(wall),value);
  g.house.walls=[];g.scenery=[prop];p.attack=0;p.attackReach=1;p.attackArc=90;tap();
  assert.ok(prop.harvest>0,id+' '+slot+' tree');
  assert.ok(!p.gatherTime,'saber must retain its actual attack animation, not switch to mining');
  const d=prop.harvest;tick(24);assert.equal(prop.harvest,d);
 }
});

test('charged saber terminal swipe makes one physical contact at a blocking wall and one normal tool swing still works',()=>{
 const {g,p,charge,w,tick}=setup('sister_saber_orange'),wall=w(455);g.house.walls=[wall];
 charge();assert.ok(damageOf(wall)>0);const d=damageOf(wall),x=p.x;
 assert.ok(x<wall.x,'cannot dash through intact wall');tick(32);assert.equal(damageOf(wall),d,'not a multi-frame burn/damage');
 const other=setup('sword'),ordinary=other.w(455);other.g.house.walls=[ordinary];other.tap();assert.equal(damageOf(ordinary),20);
});

test('dual blades do not apply two structural contacts; protected, retracted, behind and occluded scenery are safe',()=>{
 const {g,p,tap,tick,w,tree}=setup('energy_blade_red');
 p.equipment.hand2='sister_saber_blue';const wall=w(),behind=w(375),window=w(435,{kind:'window',destructible:false,y:520});
 g.house.walls=[wall,behind,window];tap();
 assert.equal(Object.keys(wall.sectionDamage||{}).length,1);assert.equal(damageOf(behind),0);assert.equal(damageOf(window),0);assert.ok(!window.broken);
 g.house.walls=[window];window.y=370;tap();assert.ok(!window.broken);assert.equal(damageOf(window),0);g.house.walls=[];const t=tree(445,{destructible:false});g.scenery=[t];tap();assert.equal(t.harvest||0,0);
 g.scenery=[];const blocker=w(430,{destructible:false}),hidden=tree(480);g.house.walls=[blocker];g.scenery=[hidden];tap();
 assert.equal(hidden.harvest||0,0,'no harvesting through wall');
 g.house.walls=[];const fresh=tree();g.scenery=[fresh];p.energyBladeItem=p.equipment.hand1;p.energyBladeActive=false;p.energyBladeIdle=10;
 tick(10);assert.equal(fresh.harvest||0,0);assert.equal(equipmentIceHeatRadius(p),0);
 g.resolveMelee(p,0,{damage:1});assert.equal(fresh.harvest||0,0,'explicitly retracted contact does no physical scenery damage');
 tap();assert.ok(energyBladeCanCut(p));assert.ok(fresh.harvest>0,'deliberate attack first extends blade');
});

test('saber physical impact scales with giant reach/strength and heat eligibility is independent',()=>{
 const s=setup('energy_blade_blue'),wall=s.w();s.g.house.walls=[wall];s.tap();const d=damageOf(wall);assert.ok(d>0);
 const b=setup('energy_blade_blue'),bwall=b.w(510);b.g.house.walls=[bwall];b.p.inventory=[{type:STRANGE_MUSHROOM,qty:1}];b.p.ui={panel:'pack',index:0};b.g.inventoryAction(b.p,'use');b.p.ui=null;b.g.tickHeroVitals(b.p,1);
 assert.equal(growthScale(b.p),2);b.tap();assert.ok(damageOf(bwall)>=d*3.8);assert.equal(equipmentIceHeatRadius(b.p),48);
 b.p.underWildIce=true;b.p.swimming=true;b.p.diveDepth=1;assert.equal(energyBladeCanCut(b.p),false);
});

test('Overlook saber contact cuts at once while torch-only behavior still ignites',()=>{
 const {g,p}=setup();assert.ok(enterWildLands(g,{persistent:true}).ok);
 const maze=overlookMazeFor(g),part=maze.parts.find?.(r=>r.w&&r.h)||Object.values(maze.parts)[0];
 assert.ok(part);Object.assign(p,{x:part.x+part.w/2,y:part.y-16,faceX:0,faceY:1});
 // Pick clear candidate with one known part; the real maze query chooses nearest.
 assert.ok(damageOverlookMelee(g,p,21,48,false,true,true));
 assert.ok(Object.values(maze.state.damage).some(v=>v===21),'physical damage, not delayed fire only');
 assert.ok(Object.keys(maze.state.burning||{}).length>0);
 const sum=Object.values(maze.state.damage).reduce((a,b)=>a+b,0);
 assert.ok(damageOverlookMelee(g,p,12,48,false,true,false));
 assert.equal(Object.values(maze.state.damage).reduce((a,b)=>a+b,0),sum);
});


test('scorching dense grass does not steal the same saber swing from the tree behind it, with true debug contact',()=>{
 const {g,p,tap,tree}=setup('energy_blade_green'),prop=tree(452),grass={kind:'tall_grass',x:p.x+33,y:p.y-11,rootY:p.y+14,size:72};
 g.scenery=[grass,prop];setDamageDebug('player',true);
 try{tap();assert.ok(grass.charred&&grass.grassFire>0);assert.ok(prop.harvest>0);assert.ok(snapshotDamageDebug(g,'player').some(v=>v.label==='Saber physical scenery contact'));assert.ok(!p.gatherTime);}
 finally{setDamageDebug('player',false);}
});