import test from 'node:test';
import assert from 'node:assert/strict';
import {cemeteryDoors,stairs,VAULTS,useCemetery} from '../src/cemetery-vaults.mjs';
import {cemeteryResidents} from '../src/cemetery-residents.mjs';
import {COTTAGE,cottageCompany} from '../src/keeper-cottage.mjs';
import {npcDialogueView,npcDialogueAction} from '../src/npc-quests.mjs';
function fixture(){const p={id:1,hp:100,device:'keyboard',inventory:[],coins:0};return {g:{trainTest:{design:{wildLands:true},nativeCollision:new Map(),time:0},players:[p]},p};}
function talk(g,p,id){const t=g.trainTest,a=(t.design.activeRoom===COTTAGE?cottageCompany(t):cemeteryResidents(t,cemeteryDoors)).find(o=>o.id===id);Object.assign(p,{x:a.x,y:a.y,ui:null});assert.ok(useCemetery(g,p));assert.equal(p.ui.shop,'npc-dialogue');const view=npcDialogueView(g,p);assert.equal(view.npc.name,a.name);assert.ok(view.text);return view;}
test('all seven named cemetery residents open the same universal NPC model with their own exact lines, close and no toast',()=>{
 const {g,p}=fixture();for(const id of ['keeper','dog',0,1,2,3,4]){const v=talk(g,p,id);assert.equal(v.choices.length,1);assert.equal(v.choices[0].action,'close');assert.equal(g.trainTest.notice,undefined);assert.equal(npcDialogueAction(g,p,'use'),true);assert.equal(p.ui,null);}
 const t=g.trainTest;t.keeperHome=true;t.design.activeRoom=COTTAGE;const v=talk(g,p,'keeper');assert.match(v.text,/Come warm your hands/);npcDialogueAction(g,p,'close');
});
test('Nell and Bram messages/shell stages occur exactly once per talk, not render or close; saved story unchanged',()=>{
 const {g,p}=fixture(),t=g.trainTest;
 let v=talk(g,p,0);assert.match(v.text,/dance/);assert.equal(t.cemeteryStory.love,1);for(let i=0;i<10;i++)npcDialogueView(g,p);assert.equal(t.cemeteryStory.love,1);npcDialogueAction(g,p,'close');
 v=talk(g,p,2);assert.match(v.text,/dance card/);assert.equal(t.cemeteryStory.love,2);npcDialogueAction(g,p,'close');
 v=talk(g,p,0);assert.equal(t.cemeteryStory.love,3);npcDialogueAction(g,p,'close');
 talk(g,p,3);assert.equal(t.cemeteryStory.shell,1);npcDialogueAction(g,p,'close');t.design.activeRoom=VAULTS;Object.assign(p,{x:stairs[3].x,y:stairs[3].y-180});assert.ok(useCemetery(g,p));assert.equal(t.cemeteryStory.shell,2);assert.equal(p.ui,null);delete t.design.activeRoom;
 talk(g,p,4);assert.equal(t.cemeteryStory.shell,3);npcDialogueAction(g,p,'close');
});
test('conversation expires safely for dead or departing owner, no ownership transfer',()=>{
 const {g,p}=fixture();talk(g,p,1);p.x+=120;assert.equal(npcDialogueView(g,p),null);assert.equal(npcDialogueAction(g,p,'use'),true);assert.equal(p.ui,null);talk(g,p,1);p.hp=0;assert.equal(npcDialogueView(g,p),null);
});
