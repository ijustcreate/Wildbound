import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enableExpeditionLayers,focusExpeditionLayer} from '../src/expedition-player-layers.mjs';
import {BRINEBELL_CAST} from '../src/brinebell-data.mjs';
import {brinebellActors,brinebellState} from '../src/brinebell.mjs';
import {trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {npcDialogueView,npcDialogueAction} from '../src/npc-quests.mjs';
import {DREAMEMBER_LANTERN} from '../src/iri-dream.mjs';
import {tickTwilightLucidity} from '../src/twilight-lucidity.mjs';
function setup(){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Brinebell echo QA');g.persist=g.onSound=()=>{};
 assert.ok(enterWildLands(g,{persistent:true}).ok);g.phase='play';g.openingBoard=false;g.trainTest.preparing=false;
 enableExpeditionLayers(g);return {g,p,t:g.trainTest};
}
const place=(p,a,lit)=>Object.assign(p,{x:a.x,y:a.y,hp:1000,maxHp:1000,room:null,ui:null,swimming:false,underBridge:false,jumpHeight:0,groundHeight:0,trainRide:null,consumeInput:false,interactUsed:false,equipment:lit?{hand1:DREAMEMBER_LANTERN}:{}});
test('Alternate Brinebell residents use authored work anchors independent of ordinary routines and Iri',()=>{
 const {g,p,t}=setup();const ordinary=brinebellActors(g);assert.equal(ordinary.length,BRINEBELL_CAST.length);
 const fenna=ordinary.find(a=>a.id==='brinebell_fenna');fenna.x+=13;fenna.sleepBedId='test-bed';const saved=JSON.stringify(brinebellState(g));
 p.twilightReality=true;focusExpeditionLayer(g);const echo=brinebellActors(g);
 assert.equal(echo.length,BRINEBELL_CAST.length-1);assert.ok(echo.every(a=>a.twilightEcho&&!a.sleepBedId&&a.animationAction==='idle'));
 assert.ok(!echo.some(a=>a.id==='brinebell_iri'||a.id==='brinebell_iri_dream'));
 assert.deepEqual({x:echo.find(a=>a.id==='brinebell_fenna').x,y:echo.find(a=>a.id==='brinebell_fenna').y},BRINEBELL_CAST.find(a=>a.id==='brinebell_fenna').work);
 assert.equal(JSON.stringify(brinebellState(g)),saved);p.twilightReality=false;focusExpeditionLayer(g);assert.equal(brinebellActors(g).find(a=>a.id==='brinebell_fenna').sleepBedId,'test-bed');
});
test('All Brinebell echoes have real mumbling interactions and unique coherent lines, without ordinary errands',()=>{
 const {g,p,t}=setup();p.twilightReality=true;focusExpeditionLayer(g);const echo=brinebellActors(g),first=new Set();const saved=JSON.stringify(brinebellState(g));
 for(const npc of echo){place(p,npc,false);assert.ok(trainPrompt(g,p),npc.name);assert.ok(trainInteraction(g,p),npc.name);
  const v=npcDialogueView(g,p);assert.equal(v.twilightMumble,true,npc.name);assert.equal(v.npc.name,npc.name);
  npcDialogueAction(g,p,'close');place(p,npc,true);assert.ok(trainInteraction(g,p));
  assert.equal(npcDialogueView(g,p).twilightAwakeningStage,0,npc.name);
  for(let i=0;i<31;i++)tickTwilightLucidity(g,p,.05);const lucid=npcDialogueView(g,p);assert.equal(lucid.twilightLucid,true,npc.name);
  assert.equal(lucid.twilightAwakeningStage,2,npc.name);first.add(lucid.text);assert.deepEqual(lucid.choices.map(c=>c.action),['close']);
  npcDialogueAction(g,p,'claim');npcDialogueAction(g,p,'close');
  p.equipment={};tickTwilightLucidity(g,p,.05);
 }
 assert.equal(first.size,echo.length);assert.equal(p.npcQuests.brinebell,undefined);assert.equal(JSON.stringify(brinebellState(g)),saved);
});
