import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {BRINEBELL_CAST} from '../src/brinebell-data.mjs';
import {brinebellActors,brinebellSchedule,brinebellState,tickBrinebell,interactBrinebell,brinebellDialogue,brinebellDialogueAction} from '../src/brinebell.mjs';
import {brinebellBedFor} from '../src/brinebell-bed-routines.mjs';
import {brinebellBuildings,brinebellBlocked,brinebellHearth,BRINEBELL} from '../src/brinebell-layout.mjs';
import {drawKnownHearthRunes} from '../src/floo-travel.mjs';
import {ALLEY_SHOP_HEARTH} from '../src/diagon-alley.mjs';
import {advanceWake,drawSchoonerWake} from '../src/brinebell-schooner.mjs';
test('all 17 villagers have real reachable bed approaches, unique guest mattresses, and no standing floor sleep',()=>{
 const g={trainTest:{design:{wildLands:true},time:0},players:[],sky:{elapsed:340},time:0};
 const bedKeys=new Set();
 for(const spec of BRINEBELL_CAST){
  const bed=brinebellBedFor(g.trainTest.design,spec);assert.ok(bed,spec.key);
  assert.equal(brinebellBlocked(g.trainTest.design,bed.x,bed.y,8),false,spec.key);
  assert.ok(!bedKeys.has(bed.bedId+':'+bed.slot));bedKeys.add(bed.bedId+':'+bed.slot);
  assert.equal(brinebellSchedule(g,{id:spec.id}).bedId,bed.bedId);
 }
 const state=brinebellState(g);g.players=[{id:1,hp:100,x:BRINEBELL.x,y:BRINEBELL.y}];g.blocked=()=>false;
 for(const a of brinebellActors(g)){const t=brinebellSchedule(g,a);Object.assign(a,{x:t.x,y:t.y});}
 tickBrinebell(g,.05);
 assert.ok(state.actors.filter(a=>a.sleepBedId).length>=16);
 assert.ok(state.actors.filter(a=>a.animationAction==='sleep').every(a=>a.sleepBedId&&a.bedRest));
});
test('both bell-side chartmakers open and close dialogue, including partial older quest record and stale NPC ID',()=>{
 const g={trainTest:{design:{wildLands:true},time:0},players:[],sky:{elapsed:40},time:0,persist(){}};
 const p={id:1,hp:100,device:'keyboard',npcQuests:{brinebell:{happyUntil:80}},inventory:[]};g.players=[p];
 for(const key of ['rowan','rowan_native']){
  const a=brinebellActors(g).find(a=>a.brinebellSpec.key===key);
  Object.assign(p,{x:a.x,y:a.y+6,ui:null});assert.ok(interactBrinebell(g,p));assert.equal(p.ui.brinebell,a.id);
  const view=brinebellDialogue(g,p);assert.equal(view.npc.id,a.id);assert.ok(view.text&&view.choices.length);brinebellDialogueAction(g,p,'close');assert.equal(p.ui,null);
 }
 p.ui={brinebell:'missing',ownerDevice:p.device,index:0};assert.ok(brinebellDialogue(g,p).text);brinebellDialogueAction(g,p,'close');assert.equal(p.ui,null);
});
test('boat wake draws no pixel lines on dry terrain',()=>{
 const b={x:0,y:0,heading:0};advanceWake(b,.1,true);
 const ctx={globalAlpha:1,calls:0,save(){},restore(){},fillRect(){this.calls++;}};
 drawSchoonerWake(ctx,b,()=> 'grass');assert.equal(ctx.calls,0);
 drawSchoonerWake(ctx,b,()=> 'water');assert.ok(ctx.calls>0);
});
