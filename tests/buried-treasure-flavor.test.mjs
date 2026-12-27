import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {alleyGate,inDiagon,alleyBlocked} from '../src/diagon-alley.mjs';
import {cemeteryResidents} from '../src/cemetery-residents.mjs';
import {npcDialogueView,npcDialogueAction} from '../src/npc-quests.mjs';
import {nativeWildProps} from '../src/wild-native-biomes.mjs';
import {cemeteryDoors} from '../src/cemetery-vaults.mjs';
import {drawAlleyFountain} from '../src/diagon-alley-street-art.mjs';

function setup(){
 const g=new Game(()=>.5);g.addPlayer('keyboard');g.phase='play';g.openingBoard=false;
 g.persist=()=>{};g.onSound=()=>{};assert.ok(enterWildLands(g,{persistent:true}).ok);
 g.trainTest.preparing=false;return {g,p:g.players[0]};
}
const count=(p,type)=>p.inventory.reduce((n,i)=>n+(i?.type===type?i.qty:0),0);
const ring='buried_wedding_ring',penny='buried_wishing_penny';
test('Bram offers the ring return through the normal interaction; no further reward without a ring',()=>{
 const {g,p}=setup(),t=g.trainTest;
 p.inventory=[{type:ring,qty:1}];p.coins=10;
 const bram=cemeteryResidents(t,cemeteryDoors).find(a=>a.id===2);
 Object.assign(p,{x:bram.x,y:bram.y});
 nativeWildProps(t,{left:p.x-120,right:p.x+120,top:p.y-120,bottom:p.y+120});
 assert.match(trainPrompt(g,p),/RETURN LOST WEDDING RING TO BRAM/);
 assert.ok(trainInteraction(g,p));
 assert.equal(count(p,ring),0);assert.equal(p.coins,36);
 assert.equal(npcDialogueView(g,p).npc.name,'Bram');assert.match(npcDialogueView(g,p).text,/The ring I chose for Nell/);
 npcDialogueAction(g,p,'close');
 assert.ok(trainInteraction(g,p));assert.equal(p.coins,36);
 assert.equal(npcDialogueView(g,p).npc.name,'Bram');npcDialogueAction(g,p,'close');
});
test('wishing at the Diagon fountain consumes one penny and starts only a bounded sparkle',()=>{
 const {g,p}=setup(),t=g.trainTest;
 const gate=alleyGate(g);Object.assign(p,{x:gate.x,y:gate.y+55});p.equipment.hand1='starter_wand';
 assert.ok(trainInteraction(g,p));t.time+=1;assert.ok(trainInteraction(g,p));assert.ok(inDiagon(g));
 p.inventory=[{type:penny,qty:1}];
 Object.assign(p,{x:8000,y:4220});assert.equal(alleyBlocked(g,p.x,p.y,8),false);
 assert.match(trainPrompt(g,p),/TOSS WISHING PENNY INTO FOUNTAIN/);
 assert.ok(trainInteraction(g,p));
 assert.equal(count(p,penny),0);assert.equal(t.wishingStar.started,g.time);
 assert.doesNotMatch(trainPrompt(g,p),/TOSS WISHING PENNY/);
 const colors=[];const c=new Proxy({},{
  get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>{if(k==='fillStyle')colors.push(v);o[k]=v;return true;}
 });
 drawAlleyFountain(c,g.time+1,t.wishingStar);assert.ok(colors.includes('#fff5bd'));
 colors.length=0;drawAlleyFountain(c,g.time+3,t.wishingStar);assert.ok(!colors.includes('#fff5bd'));
});
