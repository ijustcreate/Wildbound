import test from 'node:test';import assert from 'node:assert/strict';
import data from '../src/forest-fox-data.mjs';
import {defaultNightMotion,nightAction,nightFrame,replaceNightMotion,nightMotions} from '../src/night-rigs.mjs';
import {NIGHT_EVENTS,tickNightEnemy} from '../src/night-enemies.mjs';
import {RIG_SUBJECTS} from '../src/rig-subjects.mjs';
import {poseAt} from '../src/player-motion.mjs';
import {Game,EVENTS} from '../src/core.mjs';
import {eventAvailable} from '../src/night-cycle.mjs';
import {WILD_BIOME_GROUPS} from '../src/wild-biome-spawns.mjs';
import {ENEMY_COMBAT_CATALOG,combatPhase} from '../src/enemy-combat-catalog.mjs';
import {initializeVixenPresto} from '../src/forest-fox-habitat.mjs';
function setup(){const p={id:1,x:125,y:100,hp:100,equipment:{},invuln:0},e={...NIGHT_EVENTS.find(e=>e.kind==='forest_fox'),id:2,x:100,y:100,maxHp:58,state:'hunt',faceX:1,faceY:0};const g={phase:'play',time:0,players:[p],enemies:[e],traps:[],blocked:()=>false,projectileBlocked:()=>false,shieldBlocks:()=>false,moveActor(a,dx,dy){a.x+=dx;a.y+=dy;a.moving=true;},hurt(p,n){p.hp-=n}};return{g,e,p,tick(dt=.05){g.time+=dt;return tickNightEnemy(g,e,p,dt);}};}
test('exact fox donor preserves timing and loops without duplicated terminal samples',()=>{
 assert.equal(data.provenance.npc,36512);assert.equal(data.provenance.model,321131);assert.equal(data.provenance.sourceAnimations,44);assert.equal(data.provenance.distinctSequences,37);assert.equal(data.provenance.externalAnimations.length,6);
 const m=defaultNightMotion('forest_fox');assert.equal(Object.keys(m.joints).length,33);assert.equal(Object.keys(m.clips).length,47);
 for(const s of data.provenance.inventory){const clip=m.clips[s.name];assert.ok(Math.abs((clip.length-(clip.loop?0:1))/clip.fps-s.duration/1000)<1e-8);for(let f=0;f<clip.length;f+=.5)assert.ok(Object.values(poseAt(m,s.name,f)).flat().every(Number.isFinite));if(clip.loop)assert.deepEqual(poseAt(m,s.name,clip.length),poseAt(m,s.name,0));}
 assert.match(defaultNightMotion('fox').provenance.url,/171702/);
});
test('forest fox has separate editable Studio persistence, keeping Copperfur unchanged',()=>{
 assert.equal(RIG_SUBJECTS.forest_fox.selected,'head');const before=structuredClone(nightMotions.fox),stock=structuredClone(nightMotions.forest_fox),custom=structuredClone(stock);
 custom.clips.bite.keys[3].joints.earL[2]+=2;custom.boneSprites={'Forest fox ear L':{0:{width:1,height:1,x:0,y:0,palette:['transparent','#ff00ff'],pixels:[1]}}};
 try{replaceNightMotion('forest_fox',JSON.parse(JSON.stringify(custom)));assert.deepEqual(nightMotions.forest_fox,custom);assert.deepEqual(nightMotions.fox,before);}finally{replaceNightMotion('forest_fox',stock);}
});
test('fox forest encounters and Wild Lands groups coexist with peaceful fox wildlife',()=>{
 const event=EVENTS.find(e=>e.kind==='forest_fox');assert.ok(event&&event.count===2&&event.weight>0);assert.ok(WILD_BIOME_GROUPS.forest.some(g=>g.includes('forest_fox')));assert.equal(EVENTS[54].kind,'banshee_queen');assert.ok(ENEMY_COMBAT_CATALOG.forest_fox);
 for(const zone of ['forest','temple'])assert.ok(eventAvailable({generatedEnvironment:zone,sky:{elapsed:120}},event));for(const zone of ['ice','desert','graveyard','beach'])assert.equal(eventAvailable({generatedEnvironment:zone,sky:{elapsed:120}},event),false);
 const g=new Game(()=>.5);g.addPlayer('keyboard');g.start();g.enemies=[];g.openingBoard=false;g.generatedEnvironment='forest';g.spawnEvent(EVENTS.indexOf(event),{test:true,force:true});const foxes=g.enemies.filter(e=>e.kind==='forest_fox');assert.equal(foxes.length,2);assert.ok(foxes.every(e=>e.faction==='enemy'&&!e.wildlife));
});
test('bite warns, locks direction, strikes once, and exposes recovery with phase-aligned art',()=>{
 const{e,p,tick}=setup();tick();assert.equal(e.night.phase,'windup');assert.equal(nightAction(e.kind,e),'ready');tick(.51);assert.equal(e.night.phase,'bite');assert.equal(combatPhase(e),'active');assert.equal(nightAction(e.kind,e),'bite');assert.equal(nightFrame(e.kind,e,99),0);tick(.59);assert.equal(p.hp,100);tick(.03);assert.equal(p.hp,90);assert.ok(nightFrame(e.kind,e,99)>0);tick(.3);assert.equal(p.hp,90);tick(.7);assert.equal(e.night.phase,'recover');tick(.5);assert.equal(p.hp,90);
});
test('bite respects dodges, walls, shields, invulnerability, lost targets and interrupted traps',()=>{
 for(const mode of ['behind','away','wall','shield','invuln','room','stun','interrupt','capture']){const{g,e,p,tick}=setup();tick();tick(.51);
  if(mode==='behind')p.x=80;if(mode==='away')p.x=200;if(mode==='wall')g.projectileBlocked=()=>true;if(mode==='shield')g.shieldBlocks=()=>true;if(mode==='invuln')p.invuln=1;if(mode==='room')p.room='shop';if(mode==='stun')e.stun=1;if(['interrupt','capture'].includes(mode))g.traps=[{x:e.x,y:e.y,life:2,variant:mode==='capture'?'capture':'interrupt'}];tick(.7);assert.equal(p.hp,100,mode);if(mode==='stun'||mode==='interrupt')assert.equal(e.night.phase,'recover');if(mode==='capture')assert.equal(e.state,'snared');
 }
});
test('paused and serialized attacks preserve save-safe combat bookkeeping',()=>{
 const{g,e,tick}=setup();tick();const saved=JSON.stringify(e);g.paused=true;tick(.4);assert.equal(JSON.stringify(e),saved);g.paused=false;tick(.51);const restored=JSON.parse(JSON.stringify(e));assert.equal(restored.night.phase,'bite');assert.equal(restored.night.struck,false);
});
test('Presto warns before a collision-aware lunge and leaves a recovery opening',()=>{
 for(const dodge of [false,true]){const {g,e,p,tick}=setup();initializeVixenPresto(e);p.x=190;p.hp=200;tick();assert.equal(e.night.phase,'windup');const aim={...e.night.aim};if(dodge)p.y+=110;for(let i=0;i<48;i++)tick(.05);assert.deepEqual(e.night.aim,aim);assert.ok(e.x>100&&e.x<=166);assert.equal(p.hp,dodge?200:176);assert.equal(e.night.phase,'recover');}
});
