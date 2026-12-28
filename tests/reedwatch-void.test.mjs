import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enableExpeditionLayers,focusExpeditionLayer} from '../src/expedition-player-layers.mjs';
import {reedwatchResidents,reedwatchDialogueAction,tickReedwatch} from '../src/reedwatch.mjs';
import {REEDWATCH_CAST,REEDWATCH_GATE,REEDWATCH_CAMP_SHELTER,reedwatchActive,reedwatchSceneActive,reedwatchBlocked} from '../src/reedwatch-layout.mjs';
import {trainPrompt,trainInteraction} from '../src/train-test.mjs';
import {npcDialogueView,npcDialogueAction} from '../src/npc-quests.mjs';
function setup(){
 const g=new Game(()=>.5,{deferWorld:true});const p=g.addPlayer('keyboard','Void Reedwatch QA');g.persist=g.onSound=()=>{};
 assert.ok(enterWildLands(g,{persistent:true}).ok);enableExpeditionLayers(g);g.phase='play';g.openingBoard=false;g.trainTest.preparing=false;return {g,p,t:g.trainTest};
}
const place=(p,a)=>Object.assign(p,{x:a.x,y:a.y,hp:100,room:null,ui:null,swimming:false,underBridge:false,trainRide:null,jumpHeight:0,consumeInput:false,interactUsed:false});
test('Reedwatch echo cast and geometry are present without waking the ordinary quest',()=>{
 const {g,p,t}=setup();t.reedwatch.wards=0;t.reedwatch.sparring=true;
 assert.equal(reedwatchResidents(t).length,8);assert.equal(reedwatchActive(t),true);
 p.twilightReality=true;focusExpeditionLayer(g);assert.equal(reedwatchSceneActive(t),true);assert.equal(reedwatchActive(t),false);
 assert.deepEqual(reedwatchResidents(t).map(a=>a.id),REEDWATCH_CAST.map(a=>a.id));
 const q=JSON.stringify(t.reedwatch);
 place(p,REEDWATCH_CAST.find(a=>a.id==='ventress'));tickReedwatch(g,1);
 assert.equal(JSON.stringify(t.reedwatch),q);assert.ok(!g.enemies.some(a=>a.reedwatchFighter));
 assert.ok(reedwatchBlocked(t,REEDWATCH_CAMP_SHELTER.x+15,REEDWATCH_CAMP_SHELTER.y+12,5));
 assert.ok(reedwatchBlocked(t,REEDWATCH_GATE.x+4,REEDWATCH_GATE.y+12,5));
 p.twilightReality=false;focusExpeditionLayer(g);assert.equal(reedwatchResidents(t).length,8);
});
test('Every restored Twilight Reedwatch resident is reachable by native dialogue but cannot advance the ordinary quest',()=>{
 const {g,p,t}=setup();t.reedwatch.wards=2;t.reedwatch.started=true;const before=JSON.stringify(t.reedwatch);
 p.twilightReality=true;focusExpeditionLayer(g);
 for(const a of REEDWATCH_CAST){place(p,a);assert.ok(trainPrompt(g,p),a.name);assert.ok(trainInteraction(g,p),a.name);
  const view=npcDialogueView(g,p);assert.equal(view.npc.name,a.name);assert.equal(view.twilightMumble,true);assert.deepEqual(view.choices.map(c=>c.action),['close']);
  npcDialogueAction(g,p,'claim');npcDialogueAction(g,p,'spar');npcDialogueAction(g,p,'close');assert.equal(p.ui,null);
 }
 assert.equal(JSON.stringify(t.reedwatch),before);
 place(p,REEDWATCH_CAST.find(a=>a.id==='ventress'));p.ui={shop:'npc-dialogue',reedwatch:'ventress',ownerDevice:p.device,index:0};
 reedwatchDialogueAction(g,p,'spar');assert.equal(t.reedwatch.sparring,undefined);
});
