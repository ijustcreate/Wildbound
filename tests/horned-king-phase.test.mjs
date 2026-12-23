import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,EVENTS} from '../src/core.mjs';
import {damageEnemy} from '../src/enemy-damage.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {HORNED_KING_HEAL_CHARGES,hornedPriestTarget} from '../src/horned-king-phase.mjs';
import {collisionOffset} from '../src/navigation.mjs';

const summons=(g,boss)=>g.enemies.filter(e=>e.hornedKingOwner===boss.id);
const tick=(g,n)=>{for(let i=0;i<n;i++)g.update(.05,{});};
function create(){
 const g=new Game(()=>.5),p=g.addPlayer('keyboard','Royal guard tester');g.start();g.openingBoard=false;g.persist=()=>{};g.onSound=()=>{};
 const event=EVENTS.findIndex(e=>e.kind==='skeleton_boss');g.spawnEvent(event);
 const boss=g.enemies.find(e=>e.kind==='skeleton_boss');assert.ok(boss);
 p.hp=p.maxHp=5000;p.invuln=50;
 return {g,p,boss};
}
function phase(g,p,boss,amount=boss.maxHp*.55){
 boss.spawnReadyAt=g.time;
 damageEnemy(boss,amount,'magic',{g,p,secondary:true});
 tick(g,1);return summons(g,boss);
}
test('Horned King only calls two guards and one priest on surviving half-health threshold, even burst hit',()=>{
 const {g,p,boss}=create();
 boss.spawnReadyAt=g.time;
 damageEnemy(boss,boss.maxHp*.49,'magic',{g,p,secondary:true});tick(g,1);
 assert.equal(summons(g,boss).length,0);
 damageEnemy(boss,boss.maxHp*.3,'magic',{g,p,secondary:true});tick(g,1);
 const units=summons(g,boss);assert.equal(units.length,3);
 assert.deepEqual(units.map(a=>a.kind),['skeleton','skeleton','skeleton_wizard']);
 assert.ok(boss.hornedKingPhase.casting&&boss.summonPulse>0&&boss.animationAction==='cast');
 const priest=units.find(a=>a.hornedKingPriest);assert.equal(priest.priestHealCharges,HORNED_KING_HEAL_CHARGES);
 assert.equal(priest.equipment.head,'skeleton_skull');assert.equal(priest.equipment.hand1,'keeper_staff');
 for(const a of units){assert.equal(a.group,boss.group);assert.ok(!g.blocked(a.x,a.y,8,false,false,false,collisionOffset(g,a),0,false,a));assert.ok(Math.hypot(a.x-boss.x,a.y-boss.y)>35);}
 assert.equal(new Set(units.map(a=>a.id)).size,3);
 assert.ok(g.effects.some(a=>a.text==='RISE, MY GUARD!'));
 // Healing back across half does not allow another event.
 const ids=units.map(a=>a.id);boss.hp=boss.maxHp;tick(g,24);boss.hp=boss.maxHp*.3;tick(g,12);
 assert.deepEqual(summons(g,boss).map(a=>a.id),ids);assert.ok(!boss.hornedKingPhase.casting);
});
test('Saved phase ledger and wounded/defeated summons persist, never duplicate on reload or threshold repeat',()=>{
 const {g,p,boss}=create(),units=phase(g,p,boss);
 const ids=units.map(a=>a.id),guard=units[0],priest=units.find(a=>a.hornedKingPriest);
 guard.hp=5;priest.priestHealCharges=1;
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 restored.persist=()=>{};restored.onSound=()=>{};
 const b=restored.enemies.find(e=>e.id===boss.id);
 assert.deepEqual(summons(restored,b).map(a=>a.id),ids);assert.equal(summons(restored,b)[0].hp,5);assert.equal(summons(restored,b).find(a=>a.hornedKingPriest).priestHealCharges,1);
 tick(restored,24);
 const old=summons(restored,b)[0];damageEnemy(old,old.hp+100,'magic',{g:restored,p:restored.players[0],secondary:true});tick(restored,90);
 b.hp=Math.min(b.hp,b.maxHp*.2);tick(restored,20);
 assert.equal(summons(restored,b).filter(a=>a.hp>0).length,2);
 assert.equal(Object.values(b.hornedKingPhase.slots).length,3);
 assert.ok(!summons(restored,b).some(a=>!ids.includes(a.id)));
});
test('Actual priest has limited healing, native offensive bolt when exhausted, and cannot heal unrelated or allied enemies',()=>{
 const {g,p,boss}=create(),units=phase(g,p,boss);
 const priest=units.find(a=>a.hornedKingPriest);
 // Keep the actual encounter active and isolate its support action from the
 // moving guard combat while leaving the engine AI, collision and timing real.
 for(const a of [boss,...units.filter(a=>a!==priest)])a.frozen=60;
 assert.ok(hornedPriestTarget(priest,boss));
 assert.equal(hornedPriestTarget(priest,{...units[0],faction:'ally'}),false);
 assert.equal(hornedPriestTarget(priest,{...units[0],hornedKingOwner:boss.id+99}),false);
 const initial=boss.hp;
 for(let i=0;i<360&&priest.priestHealCharges===3;i++)tick(g,1);
 assert.equal(priest.priestHealCharges,2,JSON.stringify({boss:boss.hp,priest:priest.hp,phase:priest.speciesCombat,player:p.x,py:p.y,px:priest.x,y:priest.y}));assert.ok(boss.hp>initial&&boss.hp-initial<=38);
 boss.hp=initial;
 for(let i=0;i<600&&priest.priestHealCharges>0;i++)tick(g,1);
 assert.equal(priest.priestHealCharges,0);
 boss.hp=initial;
 let bolt=false;
 for(let i=0;i<300;i++){tick(g,1);if(g.arrows.some(a=>a.hostile&&a.ice))bolt=true;}
 assert.equal(boss.hp,initial,'after three heals, persistent mana cannot restore more boss health');
 assert.ok(bolt,'priest still casts hostile bolts');
});
test('A defeated king does not summon from corpse, and legendary crown remains his own loot only',()=>{
 const {g,p,boss}=create();
 damageEnemy(boss,boss.hp+100,'magic',{g,p,secondary:true});g.random=()=>0;tick(g,1);
 assert.equal(summons(g,boss).length,0);
 assert.equal(g.loot.filter(o=>o.type==='horned_king_crown').length,1);
});
