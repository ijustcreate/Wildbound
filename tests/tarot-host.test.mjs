import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {trainInteraction,trainPrompt,trainWorldBlocked,tickTrainTest} from '../src/train-test.mjs';
import {npcDialogueView,npcDialogueAction} from '../src/npc-quests.mjs';
import {npcPanelPadInput,npcPanelReleasePad,playerInput,guardInventoryKeys} from '../src/inventory-input.mjs';
import {TAROT_WITCH} from '../src/tarot-reading.mjs';
import {hogsmeadeSubjects} from '../src/hogsmeade-art.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
test('actual train/world prompt, witch seat, universal dialogue and controller actions, unmodified saves',()=>{
 const g=new Game(()=>.24,{deferWorld:true});g.addPlayer('keyboard','Inn visitor');g.addPlayer('pad:1','Inn guest');g.phase='play';assert.ok(enterWildLands(g,{persistent:true}).ok);g.trainTest.preparing=false;g.persist=()=>{};
 const [p,guest]=g.players;Object.assign(p,{hp:100,x:TAROT_WITCH.x-12,y:TAROT_WITCH.y+18,coins:40,equipment:{},inventory:[],faceX:1,faceY:-1});Object.assign(guest,{hp:100,x:TAROT_WITCH.x+80,y:TAROT_WITCH.y+30});
 assert.equal(trainWorldBlocked(g,p.x,p.y,7,false,true,0,false,p),false);
 assert.match(trainPrompt(g,p),/TALK TO MADAM ELSPETH ROWAN/);
 assert.ok(trainInteraction(g,p));assert.equal(npcDialogueView(g,p).npc.id,TAROT_WITCH.id);assert.equal(guest.ui,null);
 assert.ok(hogsmeadeSubjects(g,()=>true).some(s=>s.hogsmeade?.npc?.id===TAROT_WITCH.id&&s.hogsmeade.npc.animationAction==='train_sit'));
 npcDialogueAction(g,p,'use');assert.equal(p.ui.tarot.screen,'private');
 npcDialogueAction(g,p,'next');npcDialogueAction(g,p,'use');assert.equal(p.ui.tarot.privateQuestion,false);
 npcDialogueAction(g,p,'use');assert.equal(p.ui.tarot.spread,'three');
 for(let i=0;i<3;i++){npcDialogueAction(g,p,'use');npcDialogueAction(g,p,'use');npcDialogueAction(g,p,'choice:2');}
 assert.equal(p.ui.tarot.screen,'summary');assert.equal(p.coins,40);assert.deepEqual(p.inventory,[]);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));assert.ok(!restored.players[0].ui?.tarot);assert.equal(restored.players[0].coins,40);
 npcDialogueAction(g,p,'close');assert.equal(p.ui,null);assert.equal(guest.ui,null);
});

test('controller physical selection and mid-flip exit restore world movement without affecting the keyboard partner',()=>{
 const g=new Game(()=>.24,{deferWorld:true});g.addPlayer('keyboard','Partner');g.addPlayer('pad:1','Reader');g.phase='play';assert.ok(enterWildLands(g,{persistent:true}).ok);
 g.trainTest.preparing=false;g.trainTest.streamDisabled=true;g.persist=g.onSound=()=>{};g.enemies=[];
 const [partner,p]=g.players;Object.assign(p,{hp:100,x:TAROT_WITCH.x-12,y:TAROT_WITCH.y+18,coins:40,equipment:{},inventory:[],faceX:1,faceY:-1});Object.assign(partner,{hp:100,x:TAROT_WITCH.x+80,y:TAROT_WITCH.y+30});
 assert.ok(trainInteraction(g,p));assert.equal(p.ui.ownerDevice,'pad:1');assert.equal(partner.ui,null);
 const pad=(pressed=[],axes=[0,0])=>({index:1,buttons:Array.from({length:16},(_,i)=>({pressed:pressed.includes(i),value:pressed.includes(i)?1:0})),axes});
 const send=(pressed)=>{const input=npcPanelPadInput(pad(pressed));for(const key of ['close','next','prev','down','up','use'])if(input[key])g.inventoryAction(p,key);};
 send([0]);send([0]);send([13]);send([0]);send([0]);assert.equal(p.ui.tarot.spread,'cross');assert.equal(p.ui.tarot.screen,'question');
 assert.ok(Date.now()-p.ui.tarot.flipAt<800);assert.equal(p.ui.tarot.revealed,1);
 const held=new Map(),closePad=pad([1],[0,1]);npcPanelReleasePad(held,closePad,true);
 // Physical B/circle routes to the same inventory close action as Escape.
 tickTrainTest(g,1/60,{'pad:1':npcPanelPadInput(closePad),keyboard:{}});
 assert.equal(p.ui,null);assert.equal(partner.ui,null);
 const filtered=npcPanelReleasePad(held,closePad,false);assert.equal(filtered.buttons[1].pressed,false);assert.deepEqual(filtered.axes,[0,1]);
 const y=p.y;for(let i=0;i<3;i++)tickTrainTest(g,1/60,{'pad:1':{x:filtered.axes[0],y:filtered.axes[1]},keyboard:{}});
 assert.ok(p.y>y,'held stick resumes movement immediately after the panel closes');assert.equal(p.ui,null);
 assert.equal(playerInput(g.players,p,{'pad:1':{x:1}}).x,1);assert.equal(partner.ui,null);
 // Keyboard focus cannot accidentally accept/close another controller's panel.
 let prevented=false;guardInventoryKeys({key:'Enter',target:{closest:()=>({dataset:{ownerDevice:'pad:1'}})},preventDefault(){prevented=true;},stopPropagation(){}});
 assert.equal(prevented,true);
 assert.equal(p.coins,40);assert.deepEqual(p.inventory,[]);
});
