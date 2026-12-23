import test from 'node:test';
import assert from 'node:assert/strict';
import {ITEMS,RASPUTIN_EQUIPMENT} from '../src/items.mjs';
import {rigSubject} from '../src/rig-subjects.mjs';
import {shadowReliquaryActors} from '../src/shadow-reliquary-art.mjs';

test('Shadow Realm visitors are separate native Wildbound rigs with fitted signature gear',()=>{
 const visitors=shadowReliquaryActors(0),rasputin=visitors.find(v=>v.role==='rasputin'),bartok=visitors.find(v=>v.role==='bartok');
 assert.ok(rasputin&&bartok);assert.notEqual(rasputin.actor.id,bartok.actor.id);
 assert.equal(rasputin.actor.sprite,'necromancer');assert.equal(rasputin.actor.equipment.hand1,'rasputin_telequary');
 assert.equal(rasputin.actor.rigOverride,true);assert.equal(rasputin.actor.rasputinBeard,true);
 assert.equal(ITEMS.rasputin_telequary.telequaryBatWand,true);assert.equal(ITEMS.rasputin_hood.rasputinGear,true);
 assert.equal(bartok.actor.sprite,'bartok');assert.equal(rigSubject('bartok').data.name,'Bartok / pink-eared bat companion');
 assert.notEqual(rigSubject('bartok').data,rigSubject('bat').data);
 assert.equal(rigSubject('bartok').data.palette.ears,'#eb6385');
 assert.deepEqual(RASPUTIN_EQUIPMENT,rasputin.actor.equipment);
 assert.notEqual(rasputin.actor.x,bartok.actor.x);
 assert.ok(rasputin.depth>5478&&bartok.depth>5478);
});

test('Shadow Realm visitors have distinct stable prompts and accessible dialogue choices throughout flight',async()=>{
 const {Game}=await import('../src/core.mjs'),{enterWildLands}=await import('../src/wild-lands.mjs');
 const {switchWildLandsLayer}=await import('../src/wild-lands-world.mjs');
 const {trainPrompt,trainInteraction}=await import('../src/train-test.mjs');
 const {npcDialogueView,npcDialogueAction,tickNpcQuests}=await import('../src/npc-quests.mjs');
 const {nearShrineVisitor}=await import('../src/shadow-reliquary-art.mjs');
 const g=new Game(()=>.5);g.addPlayer('keyboard');g.persist=()=>{};g.start();enterWildLands(g,{persistent:true});switchWildLandsLayer(g,'shadow');g.trainTest.preparing=false;g.openingBoard=false;
 const p=g.players[0],testPos=(v)=>Object.assign(p,{x:v.actor.x,y:v.depth+18,room:null,trainRide:null,ui:null});
 for(const time of [0,2,4,10,30]){
  g.trainTest.time=time;
  for(const v of shadowReliquaryActors(time)){
   testPos(v);
   assert.equal(nearShrineVisitor(g,p),v.role);
   assert.match(trainPrompt(g,p),new RegExp('Talk to '+(v.role==='bartok'?'Bartok':'Rasputin')));
   assert.ok(trainInteraction(g,p));assert.equal(p.ui.npcId,v.role);
   const view=npcDialogueView(g,p);assert.ok(view.text.length>20&&view.choices.length===4);
   tickNpcQuests(g,.016);assert.equal(p.ui.npcId,v.role);
   assert.ok(npcDialogueAction(g,p,'next'));assert.equal(p.ui.index,1);
   assert.ok(npcDialogueAction(g,p,'use'));assert.equal(p.ui.node,v.role==='bartok'?'master':'relic');
   assert.notEqual(npcDialogueView(g,p).text,view.text);
   assert.ok(npcDialogueAction(g,p,'choice:0'));assert.equal(p.ui.node,'mirror');
   assert.ok(npcDialogueAction(g,p,'close'));assert.equal(p.ui,null);
  }
 }
 // The actual movement/input loop once let the nearby 130px exit gate
 // consume Interact before the shrine dialogue handler ever got a turn.
 for(const v of shadowReliquaryActors(0)){
  testPos(v);p.jumpHeight=0;g.update(.016,{keyboard:{}});
  g.update(.016,{keyboard:{interact:true}});assert.equal(p.ui?.npcId,v.role);
  assert.equal(g.trainTest.design.activeRoom,'shadow');
  g.update(.016,{keyboard:{}});g.update(.016,{keyboard:{down:true}});
  g.update(.016,{keyboard:{}});g.update(.016,{keyboard:{interact:true}});
  assert.equal(p.ui?.node,v.role==='bartok'?'master':'relic');
  g.update(.016,{keyboard:{}});g.update(.016,{keyboard:{close:true}});assert.equal(p.ui,null);
 }
 const [rasputin,bartok]=shadowReliquaryActors(0);assert.ok(rasputin.size<=48&&bartok.size<=24);
 testPos(rasputin);assert.ok(trainInteraction(g,p));p.x+=250;tickNpcQuests(g,.016);assert.equal(p.ui,null);
 testPos(bartok);p.trainRide={};assert.equal(nearShrineVisitor(g,p),null);
 p.trainRide=null;switchWildLandsLayer(g,null);assert.equal(nearShrineVisitor(g,p),null);
 switchWildLandsLayer(g,'shadow');Object.assign(p,{x:8058,y:5520,ui:null});assert.match(trainPrompt(g,p),/Read scrying journal/);assert.ok(trainInteraction(g,p));assert.equal(p.shrineLedgerPage,1);
 Object.assign(p,{x:8000,y:5600,ui:null,jumpHeight:0});g.update(.016,{keyboard:{}});g.update(.016,{keyboard:{interact:true}});assert.notEqual(g.trainTest.design.activeRoom,'shadow','exit gate still works outside visitor reach');
});
