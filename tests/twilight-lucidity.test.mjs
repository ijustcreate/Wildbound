import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enableExpeditionLayers,focusExpeditionLayer} from '../src/expedition-player-layers.mjs';
import {REEDWATCH_CAST} from '../src/reedwatch-layout.mjs';
import {DREAMEMBER_RADIUS,DREAMEMBER_LANTERN} from '../src/iri-dream.mjs';
import {trainInteraction} from '../src/train-test.mjs';
import {npcDialogueView,npcDialogueAction} from '../src/npc-quests.mjs';
import {tickTwilightLucidity,DREAM_AWAKENING_SECONDS} from '../src/twilight-lucidity.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
const actor=id=>REEDWATCH_CAST.find(a=>a.id===id);
const place=(p,a)=>Object.assign(p,{x:a.x,y:a.y,hp:1000,maxHp:1000,ui:null,room:null,swimming:false,underBridge:false,groundHeight:0,jumpHeight:0,trainRide:null,consumeInput:false,interactUsed:false,equipment:{hand1:DREAMEMBER_LANTERN}});
const setup=()=>{const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Lucid QA');g.persist=g.onSound=()=>{};assert.ok(enterWildLands(g,{persistent:true}).ok);enableExpeditionLayers(g);g.phase='play';g.openingBoard=false;g.trainTest.preparing=false;p.twilightReality=true;focusExpeditionLayer(g);place(p,actor('talia'));return {g,p}};
const talk=(g,p)=>{assert.ok(trainInteraction(g,p));return npcDialogueView(g,p);};
const awake=(g,p)=>{for(let i=0;i<Math.ceil(DREAM_AWAKENING_SECONDS/.05)+1;i++)tickTwilightLucidity(g,p,.05);return npcDialogueView(g,p);};
test('Actual Reedwatch speaker awakens gradually, remains lucid while lit, and recognizes on return',()=>{
 const {g,p}=setup(),a=actor('talia');let v=talk(g,p);assert.equal(v.twilightAwakeningStage,0);assert.equal(v.npc.name,'Talia');
 for(let i=0;i<12;i++)tickTwilightLucidity(g,p,.05);v=npcDialogueView(g,p);assert.equal(v.twilightAwakeningStage,1);
 const first=awake(g,p);assert.equal(first.twilightAwakening,false);assert.ok(first.text);assert.equal(p.npcQuests.twilightLucidity['reedwatch:talia'],1);
 assert.deepEqual(first.choices.map(x=>x.action),['close']);npcDialogueAction(g,p,'claim');assert.equal(p.npcQuests.twilightLucidity['reedwatch:talia'],1);
 npcDialogueAction(g,p,'close');v=talk(g,p);assert.equal(v.twilightAwakeningStage,2);assert.equal(v.text,first.text);assert.equal(p.npcQuests.twilightLucidity['reedwatch:talia'],1);
 // Radius is the exact active light center, including the lantern's elevated
 // anchor (y-15), not a generic contact radius or a timer.
 p.x=a.x+DREAMEMBER_RADIUS-1;p.y=a.y+15;tickTwilightLucidity(g,p,.05);assert.equal(npcDialogueView(g,p).twilightLucid,true);
 p.x=a.x+DREAMEMBER_RADIUS+1;tickTwilightLucidity(g,p,.05);assert.equal(npcDialogueView(g,p).twilightMumble,true);
 npcDialogueAction(g,p,'close');place(p,a);v=talk(g,p);assert.equal(v.twilightAwakeningStage,0);
 const returned=awake(g,p);assert.notEqual(returned.text,first.text);assert.equal(p.npcQuests.twilightLucidity['reedwatch:talia'],2);
 // A different named actor has a different first line and record.
 npcDialogueAction(g,p,'close');place(p,actor('archer'));talk(g,p);const archer=awake(g,p);
 assert.notEqual(archer.text,first.text);assert.equal(p.npcQuests.twilightLucidity['reedwatch:archer'],1);
});
test('Unequipping, crossing realities and save/load clear transient lucidity but retain memory of recognition',()=>{
 let {g,p}=setup();talk(g,p);const first=awake(g,p);npcDialogueAction(g,p,'close');
 p.equipment={};tickTwilightLucidity(g,p,.05);const unlit=talk(g,p);assert.equal(unlit.twilightMumble,true);npcDialogueAction(g,p,'close');
 place(p,actor('talia'));assert.equal(talk(g,p).twilightAwakeningStage,0);const returned=awake(g,p);assert.notEqual(returned.text,first.text);npcDialogueAction(g,p,'close');
 p.twilightReality=false;focusExpeditionLayer(g);tickTwilightLucidity(g,p,.05);p.twilightReality=true;focusExpeditionLayer(g);
 place(p,actor('talia'));assert.equal(talk(g,p).twilightAwakeningStage,0);awake(g,p);npcDialogueAction(g,p,'close');
 g=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));p=g.players[0];g.persist=g.onSound=()=>{};focusExpeditionLayer(g);
 assert.equal(p.npcQuests.twilightLucidity['reedwatch:talia'],3);place(p,actor('talia'));
 assert.equal(talk(g,p).twilightAwakeningStage,0);assert.notEqual(awake(g,p).text,first.text);
});
test('Recognition is isolated by character and requires the holder’s own active Dreamember',()=>{
 const {g,p}=setup();const other=g.addPlayer('pad:0','Second QA');other.twilightReality=true;place(other,actor('talia'));other.equipment={};
 focusExpeditionLayer(g);talk(g,p);const first=awake(g,p);assert.equal(first.twilightLucid,true);
 assert.equal(talk(g,other).twilightMumble,true);assert.equal(other.npcQuests?.twilightLucidity,undefined);
 npcDialogueAction(g,other,'close');place(other,actor('talia'));other.equipment={hand2:DREAMEMBER_LANTERN};talk(g,other);assert.equal(awake(g,other).text,first.text);
 assert.equal(other.npcQuests.twilightLucidity['reedwatch:talia'],1);assert.equal(p.npcQuests.twilightLucidity['reedwatch:talia'],1);
});
