import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {waterAt} from '../src/environment.mjs';
import {ignite,tickActorBurns} from '../src/burn-status.mjs';
import {actorWaterContact} from '../src/actor-water-contact.mjs';
import {tickWetWeather} from '../src/wet-weather.mjs';
import {tickMurlocFireEscape} from '../src/shore-fire-escape.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enableExpeditionLayers,focusExpeditionLayer} from '../src/expedition-player-layers.mjs';
const actor=(kind='shore_goblin',x=400,y=400)=>({kind,id:101,x,y,hp:72,maxHp:72,speed:65,damage:11,faction:'enemy',state:'hunt',faceX:1,faceY:0});
function terrain(){const tiles=Array(2500).fill('grass');for(let y=0;y<50;y++)for(let x=15;x<18;x++)tiles[y*50+x]=x===15?'shallow':'water';return tiles;}
function fixture(){
 const e=actor(),p=actor(undefined,420,400);delete p.kind;p.id=1;p.hp=100;
 const g={phase:'play',time:0,seed:1,players:[p],enemies:[e],terrain:terrain(),traps:[],blocked:()=>false,moveActor(a,dx,dy){a.x+=dx;a.y+=dy;return Math.hypot(dx,dy);},hurt(a,n){a.hp-=n;}};
 return {g,e,p};
}
function advance(g,e,frames=120){for(let i=0;i<frames&&e.burning>0;i++){g.time+=.05;tickMurlocFireEscape(g,e,.05,true);tickActorBurns(g,.05);}}
test('all player and mob kinds extinguish on actual shallow/deep immersion, stop burn damage, clear only fire state',()=>{
 const {g,e,p}=fixture(),extra=[actor('wolf'),actor('dragon'),actor('bullywug'),actor('squirrel')];g.enemies.push(...extra);
 const followers=[actor('skeleton'),actor('ghost')];g.villageFollowers=[followers[0]];g.ghosts=[followers[1]];
 for(const a of [p,e,...extra,...followers]){Object.assign(a,{x:500,y:400,burning:4,burnTick:.01,burnDamage:8,burnOwner:110,poison:3,rooted:.8});}
 const hp=[p,e,...extra,...followers].map(a=>a.hp);g.time=.05;tickActorBurns(g,.05);
 for(const [i,a] of [p,e,...extra,...followers].entries()){assert.equal(a.burning,0);assert.equal(a.burnTick,undefined);assert.equal(a.burnOwner,undefined);assert.equal(a.hp,hp[i]);assert.equal(a.poison,3);assert.equal(a.rooted,.8);}
});
test('dry bank, airborne stale-swimming, broom/wing hover, vehicles and deck do not quench, including wet-weather tick',()=>{
 const {g,e,p}=fixture();const cases=[{x:479},{x:500,jumpHeight:15,swimming:true},{x:500,wingHover:true},{x:500,broomMount:{kind:'broom'}},{x:500,groundHeight:14},{x:500,vehicleId:8},{x:500,trainDeck:true},{x:500,impFlightHeight:20}];
 for(const c of cases){Object.assign(e,actor(),{jumpHeight:0,swimming:false,wingHover:false,broomMount:null,groundHeight:0,vehicleId:null,trainDeck:false,impFlightHeight:0,burnWetUntil:0,...c});ignite(e,4,2);assert.ok(e.burning>0);tickWetWeather(g,.05);g.time+=.05;tickActorBurns(g,.05);assert.ok(e.burning>0,JSON.stringify(c));}
 Object.assign(e,actor(),{x:500,swimming:true,underWildIce:true,jumpHeight:0,wingHover:false,broomMount:null,groundHeight:0,vehicleId:null,trainDeck:false,impFlightHeight:0});
 assert.equal(actorWaterContact(g,e),true);
});
test('burning murloc abandons a pending attack and runs to reachable water, even with player closer',()=>{
 const {g,e,p}=fixture();Object.assign(e,{shoreAction:'spear',shoreRecovery:.6,shoreAim:{x:p.x,y:p.y}});ignite(e,4,3);
 const x=e.x,y=e.y;advance(g,e,1);assert.equal(e.state,'flee');assert.equal(e.shoreAction,null);assert.ok(Math.hypot(e.x-x,e.y-y)>0);
 advance(g,e);assert.ok(e.x>=480);assert.equal(e.burning,0);assert.equal(p.hp,100);
 const hp=e.hp;for(let i=0;i<40;i++)tickActorBurns(g,.05);assert.equal(e.hp,hp);
});
test('escape goes around a blocked short wall using reachable water, never phases, re-plans after JSON restore',()=>{
 const {g,e}=fixture();g.blocked=(x,y)=>x>423&&x<446&&y>368&&y<430;
 g.moveActor=(a,dx,dy)=>{const x=a.x+dx,y=a.y+dy;if(g.blocked(x,y))return 0;a.x=x;a.y=y;return Math.hypot(dx,dy);};ignite(e,8,2);
 advance(g,e,10);assert.ok(!g.blocked(e.x,e.y));const restored=JSON.parse(JSON.stringify(e));g.enemies=[restored];
 advance(g,restored);assert.equal(restored.burning,0);assert.ok(restored.x>=480);assert.ok(!g.blocked(restored.x,restored.y));
});
test('unreachable water never makes the murloc phase through a wall; hard disables remain respected',()=>{
 const {g,e}=fixture();g.blocked=(x,y)=>x>=425;ignite(e,3,2);assert.equal(tickMurlocFireEscape(g,e,.05),false);assert.equal(e.x,400);
 g.blocked=()=>false;e.stun=1;assert.equal(tickMurlocFireEscape(g,e,.05),false);assert.equal(e.x,400);
});
test('actual Game combat update prioritizes fleeing, then real surface entry clears burn',()=>{
 const g=new Game(()=>.42);const p=g.addPlayer('keyboard','Iris');g.phase='play';g.openingBoard=false;g.generatedEnvironment='forest';g.environment='forest';g.terrain=terrain();g.scenery=[];g.house=null;g.persist=()=>{};
 Object.assign(p,{x:420,y:400});const e=actor();g.configureCreature(e,false);Object.assign(e,{hp:72,speed:65,shoreAction:'spear',shoreRecovery:.8});g.enemies=[e];ignite(e,4,3);
 const before=e.x;
 for(let i=0;i<40&&e.burning>0;i++){g.time+=.05;g.updateCombatActors(.05);tickActorBurns(g,.05);}
 assert.ok(e.x>before);assert.equal(e.burning,0);assert.ok(['water','shallow'].includes(waterAt(g,e.x,e.y)));assert.equal(p.hp,p.maxHp);
});
test('native Wilds and Twilight immersion share real surface and clear fire only after landing',()=>{
 const g=new Game(()=>.37,{deferWorld:true}),p=g.addPlayer('keyboard','Iris');assert.ok(enterWildLands(g,{persistent:true}).ok);g.trainTest.preparing=false;enableExpeditionLayers(g);
 // Find a true dry/water boundary from the native painted terrain rather than
 // inventing a different Twilight tile map.
 let wet=null,dry=null;for(let y=4800;y<5500&&!wet;y+=16)for(let x=14500;x<16500&&!wet;x+=16){if(!['water','shallow'].includes(waterAt(g,x,y)))continue;const nearby=[[-16,0],[16,0],[0,-16],[0,16]].map(([dx,dy])=>({x:x+dx,y:y+dy})).find(q=>waterAt(g,q.x,q.y)==='grass'||waterAt(g,q.x,q.y)==='sand');if(nearby){wet={x,y};dry=nearby;}}
 assert.ok(wet&&dry);
 for(const twilight of [false,true]){p.twilightReality=twilight;focusExpeditionLayer(g);Object.assign(p,dry,{swimming:false,jumpHeight:0,groundHeight:0,burnWetUntil:0});ignite(p,4,3);g.time+=.05;tickActorBurns(g,.05);assert.ok(p.burning>0);
 Object.assign(p,wet,{jumpHeight:40});g.time+=.05;tickActorBurns(g,.05);assert.ok(p.burning>0);
 p.jumpHeight=0;g.time+=.05;tickActorBurns(g,.05);assert.equal(p.burning,0);}
});
