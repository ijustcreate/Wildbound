import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {Game} from '../src/core.mjs';
import {ensureSkeletonEquipment,REGULAR_SKELETON_WEAPONS} from '../src/skeleton-equipment.mjs';
import {SPECIES_ATTACKS,regularSkeletonAttack,tickSpeciesCombat} from '../src/enemy-species-combat.mjs';
import {tickZombie} from '../src/zombies.mjs';
import {CUES,creatureCue} from '../src/sound-bank.mjs';
import {rigSubject} from '../src/rig-subjects.mjs';
import {drawSkeletonBoneRagdoll} from '../src/corpse-pose.mjs';
test('The three regular skeleton weapon roles have distinct reach, damage and rhythm; save and specialized equipment remain intact',()=>{
 const actors=Array.from({length:9},(_,i)=>ensureSkeletonEquipment({id:i,kind:'skeleton'}));assert.deepEqual([...new Set(actors.map(a=>a.equipment.hand1))],REGULAR_SKELETON_WEAPONS);
 for(const a of actors){const saved=JSON.parse(JSON.stringify(a));ensureSkeletonEquipment(saved);assert.deepEqual(saved.equipment,a.equipment);}
 const [sword,axe,stick]=actors.map(a=>regularSkeletonAttack(SPECIES_ATTACKS.skeleton,a));assert.ok(axe.range>sword.range&&axe.windup>sword.windup&&axe.damageScale>1);assert.ok(stick.range<sword.range&&stick.windup<sword.windup&&stick.damageScale<1);assert.equal(actors[1].equipment.hand2,'occupied');
 for(const [kind,weapon] of [['archer','bow'],['skeleton_wizard','warlock_staff'],['skeleton_boss','sun_blade']])assert.equal(ensureSkeletonEquipment({id:2,kind}).equipment.hand1,weapon);
});
test('Zombie groan only on actual new sighting, not per frame; boar spot, charge, and death cues differ',()=>{
 const p={id:1,hp:100,x:45,y:0},e={id:8,kind:'zombie',x:0,y:0,faceX:1,faceY:0,hp:80,maxHp:80,speed:32,damage:14,cooldown:0,zombieVariant:'runner'},events=[];
 const g={players:[p],enemies:[e],time:0,projectileBlocked:()=>false,onSound:v=>events.push(v),hurt(){},moveActor(a,dx,dy){a.x+=dx;a.y+=dy;}};
 for(let i=0;i<20;i++){g.time+=.01;tickZombie(g,e,[p],.01);}assert.deepEqual(events,['zombieGroan']);e.zombieWindup=0;e.zombieLastSeen=null;tickZombie(g,e,[],.1);tickZombie(g,e,[p],.01);assert.equal(events.filter(x=>x==='zombieGroan').length,2);
 const game=new Game(()=>.5),q=game.addPlayer('keyboard');game.start();Object.assign(game,{scenery:[],house:null,enemies:[],traps:[],openingBoard:false,weather:null,time:20});game.terrain.fill('grass');Object.assign(q,{x:600,y:600,hp:1000,maxHp:1000});const boar={id:game.nextId++,kind:'boar',x:730,y:600,hp:100,maxHp:100,speed:70,damage:10,state:'hunt',cooldown:0,faceX:-1,faceY:0,group:12,flash:0,tacticTime:0};game.configureCreature(boar,false);game.enemies=[boar];const cues=[];game.onSound=x=>cues.push(x);game.hurt=()=>{};for(let i=0;i<50;i++){game.time+=.02;tickSpeciesCombat(game,boar,.02,[q]);}assert.equal(cues.filter(x=>x==='boarSpot').length,1);assert.equal(cues.filter(x=>x==='boarCharge').length,1);assert.equal(creatureCue('boar','death').key,'boarDeath');assert.equal(creatureCue('skeleton','death').key,'skeletonBoneCrack');
 for(const key of ['zombieGroan','boarSpot','boarCharge','boarDeath','skeletonBoneCrack'])assert.ok(CUES[key].files.every(f=>existsSync(f)));
});
test('Skeleton death reuses native articulated solver and produces moving separate bone pixels',()=>{
 const model=rigSubject('skeleton').data,e={kind:'skeleton',id:2,hp:0,faceX:0,faceY:1,deathTimer:.1},pixels=[];
 const ctx={globalAlpha:1,save(){},restore(){},translate(){},fillRect(...v){pixels.push(v);}};assert.equal(drawSkeletonBoneRagdoll(ctx,e,model,{x:0,y:0},64),true);assert.ok(pixels.length>70);const first=JSON.stringify(pixels);pixels.length=0;e.deathTimer=.8;assert.equal(drawSkeletonBoneRagdoll(ctx,e,model,{x:0,y:0},64),true);assert.notEqual(JSON.stringify(pixels),first);assert.ok(pixels.every(v=>v.every(Number.isFinite)));assert.equal(drawSkeletonBoneRagdoll(ctx,{kind:'boar'},model,{x:0,y:0},64),false);
});
