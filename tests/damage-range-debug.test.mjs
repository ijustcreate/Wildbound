import test from 'node:test';
import assert from 'node:assert/strict';
import {damageDebug,setDamageDebug,traceCircle,traceSector,traceCone,traceCapsule,traceRect,traceSwordDash,traceHalfDisk,traceRing,traceCross,traceDiskIntersection,snapshotDamageDebug,drawDamageDebug} from '../src/damage-range-debug.mjs';
import {Game} from '../src/core.mjs';
import {meleeProfile,meleeTargetInArc} from '../src/melee-geometry.mjs';
import {tickZombie} from '../src/zombies.mjs';

test('disabled traces are not retained; independent toggles and bounded temporal storage',()=>{
 const g={time:1};
 setDamageDebug('player',false);setDamageDebug('enemy',false);
 traceCircle(g,'player',0,0,10,'no');assert.deepEqual(snapshotDamageDebug(g,'player'),[]);
 setDamageDebug('player',true);
 for(let i=0;i<400;i++)traceCircle(g,'player',i,0,10,'projectile',null,'sample');
 assert.equal(snapshotDamageDebug(g,'player').length,96);
 assert.deepEqual(snapshotDamageDebug(g,'enemy'),[]);
 setDamageDebug('enemy',true);traceCircle(g,'enemy',11,12,22,'enemy');
 assert.equal(snapshotDamageDebug(g,'enemy').length,1);setDamageDebug('player',false);
 setDamageDebug('player',true);assert.deepEqual(snapshotDamageDebug(g,'player'),[]);
 assert.equal(snapshotDamageDebug(g,'enemy').length,1);g.time=2;
 assert.deepEqual(snapshotDamageDebug(g,'enemy'),[]);setDamageDebug('player',false);setDamageDebug('enemy',false);
});
test('repeated area samples replace last identical sample',()=>{
 const g={time:1};setDamageDebug('player',true);
 for(let i=0;i<100;i++)traceCircle(g,'player',1,2,3,'stationary');
 assert.equal(snapshotDamageDebug(g,'player').length,1);setDamageDebug('player',false);
});
test('geometry records exact directional parameters, adjusted charge radius and swept slice',()=>{
 const g={time:2};setDamageDebug('player',true);setDamageDebug('enemy',true);
 traceCone(g,'enemy',11,12,57,0,-1,.35,'Wolf');
 const cone=snapshotDamageDebug(g,'enemy')[0];assert.equal(cone.a,57);assert.equal(cone.b,-Math.PI/2);assert.ok(Math.abs(cone.c-Math.acos(.35))<1e-12);
 const p={x:100,y:200,swordDash:{originX:100,originY:200,x:1,y:0,length:90,width:24,sweepFrom:{x:123,y:200},sweepTo:{x:127,y:200}}};
 traceSwordDash(g,p);const dash=snapshotDamageDebug(g,'player')[0];assert.deepEqual([dash.shape,dash.x,dash.y,dash.a,dash.b,dash.c,dash.d],['lane',100,200,0,23,27,12]);
 traceCapsule(g,'player',10,20,14,20,22,'Boom');const boomerang=snapshotDamageDebug(g,'player').at(-1);assert.deepEqual([boomerang.x,boomerang.y,boomerang.a,boomerang.b,boomerang.c],[10,20,14,20,22]);
 setDamageDebug('player',false);setDamageDebug('enemy',false);
});
test('draw remains inert when disabled, culls stale records; active traces preserve canvas state',()=>{
 const g={time:2,players:[]};let calls=[];
 const ctx=new Proxy({}, {get:(t,key)=>key in t?t[key]:(...args)=>calls.push([key,...args])});
 const renderer={ctx,viewport:{w:800,h:600},camera:{x:0,y:0,zoom:1}};
 drawDamageDebug(renderer,g);assert.equal(calls.length,0);
 setDamageDebug('enemy',true);traceCircle(g,'enemy',0,0,40,'at center');traceCircle(g,'enemy',9999,9999,40,'offscreen');traceRect(g,'enemy',3,4,32,32,'fire');
 drawDamageDebug(renderer,g);assert.ok(calls.some(c=>c[0]==='arc'&&c[3]===40));assert.ok(!calls.some(c=>c[0]==='arc'&&c[1]===9999));assert.ok(calls.some(c=>c[0]==='rect'&&c[3]===32));assert.equal(calls[0][0],'save');assert.equal(calls.at(-1)[0],'restore');
 setDamageDebug('enemy',false);calls=[];drawDamageDebug(renderer,g);assert.equal(calls.length,0);
});
test('hero melee emits an authoritative sector even on miss and separately records actual enemy HP contact',()=>{
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','debug QA');g.persist=()=>{};g.onSound=()=>{};g.time=3;
 Object.assign(p,{x:100,y:100,faceX:1,faceY:0,attackReach:1.3,attackArc:100,equipment:{hand1:'sword'}});
 g.enemies=[];g.projectileBlocked=()=>false;g.blocked=()=>false;g.scenery=[];g.house=null;
 const e={id:500,kind:'wolf',x:130,y:100,hp:100,maxHp:100,faceX:-1,faceY:0,state:'idle',frozen:1,faction:'enemy'};
 const behind={...e,id:501,x:40};g.enemies=[e,behind];
 const shape=meleeProfile(p);assert.ok(meleeTargetInArc(p,e,shape));assert.ok(!meleeTargetInArc(p,behind,shape));
 setDamageDebug('player',true);g.resolveMelee(p,0,{damage:1,arc:100,reach:1.3});
 const trace=snapshotDamageDebug(g,'player'),sector=trace.find(s=>s.label.startsWith('Melee'));
 assert.ok(sector);assert.equal(sector.a,shape.range);assert.equal(sector.c,shape.arc*Math.PI/360);assert.ok(e.hp<100);assert.equal(behind.hp,100);
 assert.ok(trace.some(s=>s.shape==='point'&&s.x===130&&s.y===100));
 setDamageDebug('player',false);
});

