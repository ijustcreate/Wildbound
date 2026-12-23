import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {growthScale,giantDamageScale,giantSceneryScale,STRANGE_MUSHROOM} from '../src/strange-mushroom.mjs';
import {meleeProfile} from '../src/melee-geometry.mjs';
import {propBase} from '../src/environment.mjs';
import {chargedProjectileRange,arrowFlightGravity} from '../src/projectile-range.mjs';
import {rangedLaunchOrigin,rangedRenderSize} from '../src/ranged-launch.mjs';
import {projectedAimTrajectory} from '../src/bow-aim.mjs';
import {traceSwordCharge,swordChargeReach,swordChargeWidth} from '../src/sword-charge-state.mjs';
import {swordDashContact} from '../src/sword-feel.mjs';
import {ITEMS} from '../src/items.mjs';
function setup(weapon='sword'){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Giant explorer');g.start();g.persist=()=>{};g.onSound=()=>{};
 g.phase='play';g.openingBoard=false;g.scenery=[];g.enemies=[];g.terrain.fill('grass');g.house=null;g.weather=null;g.loot=[];
 Object.assign(p,{x:400,y:400,faceX:1,faceY:0,hp:100,maxHp:100,mana:100,equipment:weapon?{hand1:weapon}:{},inventory:[{type:STRANGE_MUSHROOM,qty:1},{type:'arrow',qty:20}],attack:0,attackReach:1,attackArc:90,charge:0});
 function grow(){p.ui={panel:'pack',index:0};g.inventoryAction(p,'use');p.ui=null;g.tickHeroVitals(p,1);assert.equal(growthScale(p),2);}
 function strike(){g.resolveMelee(p,0,{damage:1});}
 return {g,p,grow,strike};
}
const wall=(x=440,extra={})=>({kind:'wall',x,y:348,w:20,h:104,...extra});
function house(g,b){g.house={walls:[b],doors:[],furniture:[],floors:[],pools:[],featuresVersion:1};}
const totalDamage=b=>Object.values(b.sectionDamage||{}).reduce((n,c)=>n+c.damage,0);
test('Strength ramps and resets with the actual mushroom effect; no permanent character stats change',()=>{
 const {g,p,grow}=setup();const reach=meleeProfile(p).range;
 assert.equal(giantDamageScale(p),1);assert.equal(giantSceneryScale(p),1);
 grow();assert.equal(giantDamageScale(p),2);assert.equal(giantSceneryScale(p),4);assert.equal(meleeProfile(p).range,reach*2);
 g.tickHeroVitals(p,14);assert.equal(growthScale(p),1);assert.equal(meleeProfile(p).range,reach);
 assert.equal(giantDamageScale(p),1);assert.equal(giantSceneryScale(p),1);
});
test('Giant attacks deal twice the actual creature damage and hit farther away',()=>{
 const {g,p,grow,strike}=setup();const reach=meleeProfile(p).range;
 const target={id:77,kind:'skeleton',x:430,y:400,hp:1000,maxHp:1000,state:'idle'};
 g.enemies=[target];strike();const normal=1000-target.hp;assert.ok(normal>0);
 Object.assign(target,{x:430,y:400,hp:1000,state:'idle'});grow();strike();assert.equal(1000-target.hp,normal*2);
 Object.assign(target,{x:p.x+reach*1.6,y:p.y,hp:1000,state:'idle'});strike();assert.ok(target.hp<1000);
 g.tickHeroVitals(p,14);Object.assign(target,{x:p.x+reach*1.6,y:p.y,hp:1000,state:'idle'});strike();assert.equal(target.hp,1000);
});
test('Full-grown blows apply fourfold structural impact, can punch destructible walls, and respect protected fixtures',()=>{
 const normal=setup(),a=wall();house(normal.g,a);normal.strike();assert.equal(totalDamage(a),20);
 const giant=setup(),b=wall();house(giant.g,b);giant.grow();giant.strike();assert.equal(totalDamage(b),80);
 giant.strike();giant.strike();assert.ok(Object.values(b.sectionDamage).some(c=>c.broken),'wall should break much sooner');
 const distant=setup(),far=wall(distant.p.x+meleeProfile(distant.p).range*1.6);house(distant.g,far);distant.strike();assert.equal(totalDamage(far),0);distant.grow();distant.strike();assert.ok(totalDamage(far)>0);
 const bare=setup(null),punchable=wall();house(bare.g,punchable);bare.strike();assert.equal(totalDamage(punchable),0);bare.grow();bare.strike();assert.equal(totalDamage(punchable),80);
 const protectedWall=wall(440,{destructible:false});house(bare.g,protectedWall);bare.strike();assert.equal(totalDamage(protectedWall),0);
});
function treeAt(g,p,distance,maxHarvest=1000){
 const tree={id:'test-tree',kind:'tree',x:p.x+distance,y:p.y-30,size:90,procedural:true,maxHarvest};
 const b=propBase(tree);tree.y+=p.y+14-b.y;g.scenery=[tree];return tree;
}
test('Giant harvest impact quadruples and falls a normal tree in fewer blows, including enlarged range',()=>{
 const normal=setup(),a=treeAt(normal.g,normal.p,42);normal.strike();const d=a.harvest;assert.ok(d>0);
 const giant=setup(),b=treeAt(giant.g,giant.p,42);giant.grow();giant.strike();assert.equal(b.harvest,d*4);
 const trunk=treeAt(giant.g,giant.p,42,d*3);giant.strike();assert.ok(trunk.falling>0);
 const distant=setup(),far=treeAt(distant.g,distant.p,meleeProfile(distant.p).range*1.65);distant.strike();assert.equal(far.harvest??0,0);distant.grow();distant.strike();assert.ok(far.harvest>0);
});
test('Giant ranged arrows and ordinary magic use matching enlarged damage and reach guides',()=>{
 const {g,p,grow}=setup('bow');const origin=()=>rangedLaunchOrigin(p,g.time,'bow',{world:g,charge:1.2,size:rangedRenderSize(g)});
 const trajectory=()=>projectedAimTrajectory(p,{origin:origin(),direction:{x:1,y:0},kind:'bow',charge:1.2});
 const normal=trajectory().at(-1);g.fireArrow(p,1.2);const shot=g.arrows[0];grow();g.fireArrow(p,1.2);const big=g.arrows.at(-1);
 assert.equal(big.damage,shot.damage*2);assert.equal(trajectory().at(-1).distance,normal.distance*2);
 assert.equal(big.gravity,arrowFlightGravity(Math.hypot(big.vx,big.vy),1.2,big.z,false,2));assert.ok(Math.abs(big.gravity-shot.gravity)<1e-8);assert.ok(Math.abs(Math.hypot(big.vx,big.vy)-2*Math.hypot(shot.vx,shot.vy))<1e-8);
 p.equipment.hand1='wand';g.fireSpell(p,1.2);const spell=g.spells.at(-1);
 assert.equal(spell.remaining,chargedProjectileRange(1.2,2));g.tickHeroVitals(p,14);g.fireSpell(p,1.2);const small=g.spells.at(-1);assert.equal(spell.damage,small.damage*2);
});
test('Giant sword charge preview length and swept width stay in sync and normal size stays unchanged',()=>{
 const {g,p,grow}=setup();assert.equal(traceSwordCharge(g,p,1.2).requested,180);grow();
 assert.equal(swordChargeReach(1.2,p),360);assert.equal(traceSwordCharge(g,p,1.2).requested,360);
 p.swordDash={originX:p.x,originY:p.y,x:1,y:0,length:360,width:swordChargeWidth*growthScale(p),sweepFrom:{x:p.x,y:p.y},sweepTo:{x:p.x+60,y:p.y}};
 assert.ok(swordDashContact(p,{x:p.x+25,y:p.y+26,hitRadius:0}));
 assert.equal(swordDashContact(p,{x:p.x+25,y:p.y+35,hitRadius:0}),null);
});

