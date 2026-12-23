import test from 'node:test';import assert from 'node:assert/strict';
import {ITEMS} from '../src/items.mjs';
import {STORMGLASS_WAND,STORM_CHANNEL_INTERVAL,stormglassCircle,chainStormglass,tickStormglassInput,stormglassEffects,drawStormglass} from '../src/stormglass-lightning.mjs';
import {starfallCircle} from '../src/redwood-starfall.mjs';
const hero=()=>({id:0,hp:100,maxHp:100,mana:100,maxMana:100,x:0,y:0,faceX:1,faceY:0,bowAiming:true,charge:1,equipment:{hand1:STORMGLASS_WAND},field:{}});
const actor=(id,x,y,extra={})=>({id,x,y,hp:100,...extra});
test('existing wand preserved; charged chain is one roll, distinct max two hops, no ally or blocked target',()=>{
 const p=hero(),primary=actor(1,20,0),a=actor(2,52,0),b=actor(3,90,0),c=actor(4,160,0),pet=actor(5,30,0,{allyOwner:0}),blocked=actor(6,25,0);
 let rolls=0,g={time:1,players:[p],random:()=>{rolls++;return 0;}},list=[primary,pet,blocked,a,b,c],hits=[];
 const bolt={stormglass:true,stormCharge:1,damage:60,visualSeed:12};
 const sight=(_,from,to)=>to!==blocked,hit=(e,damage)=>hits.push([e.id,damage]);
 assert.equal(chainStormglass(g,p,primary,bolt,()=>list,sight,hit),2);
 assert.deepEqual(hits,[[2,33],[3,21]]);assert.equal(rolls,1);
 assert.equal(chainStormglass(g,p,primary,bolt,()=>list,sight,hit),0);
 assert.equal(chainStormglass(g,p,primary,{...bolt,stormChained:false,stormCharge:.1},()=>list,sight,hit),0);
 g.random=()=>.99;assert.equal(chainStormglass(g,p,primary,{...bolt,stormChained:false},()=>list,sight,hit),0);
 assert.equal(stormglassEffects(g).length,2);assert.ok(ITEMS[STORMGLASS_WAND].stormglass&&ITEMS[STORMGLASS_WAND].description.includes('circle'));
});
test('real aim radius matches Starfall; hold consumes limited mana per timed pulse and no double release shot',()=>{
 const p=hero(),g={time:2,players:[p],random:()=>0};const site=stormglassCircle(p);assert.deepEqual(site,starfallCircle(p));
 const enemies=[actor(1,site.x,site.y),actor(2,site.x+64,site.y),actor(3,site.x+65,site.y),actor(4,site.x+2,site.y,{friendly:true}),actor(5,site.x+3,site.y),actor(6,site.x+4,site.y,{jumpHeight:31})],hits=[];
 const input={attack:true,block:true},old={},hit=(e,d)=>hits.push([e.id,d]);
 const sight=(_,a,b)=>b.id!==5;
 tickStormglassInput(g,p,input,old,()=>enemies,sight,hit);
 assert.deepEqual(hits.map(h=>h[0]),[1,2]);assert.equal(p.mana,88);
 g.time+=.3;tickStormglassInput(g,p,input,input,()=>enemies,sight,hit);assert.equal(hits.length,2);
 g.time+=STORM_CHANNEL_INTERVAL;tickStormglassInput(g,p,input,input,()=>enemies,sight,hit);assert.equal(hits.length,4);
 assert.equal(p.mana,76);assert.equal(tickStormglassInput(g,p,{},input,()=>enemies,sight,hit),true);
 assert.equal(tickStormglassInput(g,p,{}, {},()=>enemies,sight,hit),false);
 p.bowAiming=false;p.charge=1;tickStormglassInput(g,p,{attack:true},{},()=>enemies,sight,hit);assert.equal(p.mana,76);
 assert.equal(tickStormglassInput(g,p,{},input,()=>enemies,sight,hit),false);
});
test('aim without attack spends nothing; empty mana cannot damage; visual array bounded and expiry prunes',()=>{
 const p=hero(),g={time:0,players:[p],random:()=>0},enemy=actor(9,110,0);let hits=0,noMana=0;
 tickStormglassInput(g,p,{block:true},{},()=>[enemy],()=>true,()=>hits++);assert.equal(p.mana,100);
 p.mana=0;tickStormglassInput(g,p,{block:true,attack:true},{},()=>[enemy],()=>true,()=>hits++,()=>noMana++);assert.equal(noMana,1);assert.equal(hits,0);
 p.mana=10000;for(let i=0;i<50;i++){g.time+=.72;tickStormglassInput(g,p,{block:true,attack:true},{block:true,attack:true},()=>[enemy],()=>true,()=>hits++);}
 assert.ok(stormglassEffects(g).length<=32);g.time+=3;assert.equal(stormglassEffects(g).length,0);
});
