import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {npcDialogueAction,npcDialogueView} from '../src/npc-quests.mjs';
import {lagoonMermaids,interactLagoonMermaid} from '../src/lagoon-mermaids.mjs';
import {trainPrompt,trainWorldBlocked} from '../src/train-test.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {mermaidLagoonSurface} from '../src/wild-mermaid-lagoon.mjs';

test('all four lagoon conversations are accessible from the water and stay local to the coast',()=>{
 const g=new Game(()=>.5,{deferWorld:true});
 g.addPlayer('keyboard');
 assert.ok(enterWildLands(g).ok);
 const t=g.trainTest,[p]=g.players;
 for(const [x,y,name,pose] of [
  [17345,5424,'Vespera','brush'],[17410,5424,'Luma','harp'],
  [17546,5454,'Coralie','rest'],[17473,5460,'Neri','swim'],
 ]){
  assert.notEqual(mermaidLagoonSurface(x,y),'grass');
  assert.equal(trainWorldBlocked(g,x,y,9,false,true),false);
  Object.assign(p,{x,y});
  assert.match(trainPrompt(g,p),new RegExp('TALK TO '+name.toUpperCase()));
  g.update(.05,{keyboard:{interact:true}});
  g.update(.05,{keyboard:{}});
  const first=npcDialogueView(g,p);
  assert.equal(first.npc.name,name);
  assert.equal(first.npc.mermaidPose,pose);
  assert.match(first.text,/\bdrown(?:ing)? you\b/i);
  assert.equal(first.choices.length,4,'three starter topics plus goodbye');
  assert.ok(npcDialogueAction(g,p,'up'));
  assert.equal(p.ui.index,3,'D-pad wraps backward to goodbye');
  assert.ok(npcDialogueAction(g,p,'down'));
  assert.equal(p.ui.index,0);
  const replies=new Set([first.text]);
  for(const [index,topic] of first.choices.slice(0,-1).entries()){
   assert.ok(npcDialogueAction(g,p,'choice:'+index));
   const reply=npcDialogueView(g,p);
   assert.equal(p.ui.index,0);
   assert.notEqual(reply.text,first.text);
   assert.ok(reply.choices.some(c=>c.action==='greeting'));
   replies.add(reply.text);
   assert.ok(npcDialogueAction(g,p,'not-a-real-choice'));
   assert.equal(npcDialogueView(g,p).text,reply.text,'rejects unavailable actions');
   assert.ok(npcDialogueAction(g,p,'use'),'face button selects first follow-up');
   const further=npcDialogueView(g,p);
   assert.notEqual(further.text,reply.text);
   replies.add(further.text);
   assert.ok(npcDialogueAction(g,p,'greeting'));
   assert.equal(npcDialogueView(g,p).text,first.text);
   assert.equal(p.ui.index,0);
  }
  assert.equal(replies.size,7,'each mermaid has seven distinct authored lines');
  assert.ok(npcDialogueAction(g,p,'close'));
  assert.equal(p.ui,null);
 }
 const [, ,friend,first]=lagoonMermaids(t);
 t.time+=3;
 const [, , ,later]=lagoonMermaids(t);
 assert.notDeepEqual([first.x,first.y],[later.x,later.y]);
 for(const actor of [first,later]){
  assert.equal(mermaidLagoonSurface(actor.x,actor.y),'water');
  assert.ok(Math.abs(actor.faceX*(friend.y-actor.y)-actor.faceY*(friend.x-actor.x))<1e-8);
  assert.ok(actor.faceX*(friend.x-actor.x)+actor.faceY*(friend.y-actor.y)>0);
 }
 t.design.activeRoom='castle-greyhaven-1';
 assert.equal(lagoonMermaids(t).length,0);
});


test('mermaid sessions reject another device, expire on leaving the lagoon, and retain valid selection on reopen',()=>{
 const g=new Game(()=>.5,{deferWorld:true});const p=g.addPlayer('keyboard');
 assert.ok(enterWildLands(g).ok);
 Object.assign(p,{x:17345,y:5424});
 assert.ok(interactLagoonMermaid(g,p));
 assert.equal(npcDialogueView(g,p).npc.name,'Vespera');
 const initial=npcDialogueView(g,p).text;
 p.ui.ownerDevice='gamepad0';assert.equal(npcDialogueView(g,p).npc,undefined);
 assert.ok(npcDialogueAction(g,p,'use'));assert.equal(p.ui,null);
 assert.ok(interactLagoonMermaid(g,p));
 assert.equal(npcDialogueView(g,p).text,initial);assert.equal(p.ui.index,0);
 Object.assign(p,{x:1000,y:1000});
 assert.match(npcDialogueView(g,p).text,/Only the water answers/);
 assert.ok(npcDialogueAction(g,p,'close'));assert.equal(p.ui,null);
});
