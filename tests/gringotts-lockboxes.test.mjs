import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {switchAlleyLayer} from '../src/diagon-alley.mjs';
import {give} from '../src/items.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {
  BANK_LOCKBOX_ROOM,BANK_LOCKBOX_STORAGE,bankCartPosition,bankLockboxAction,
  interactBankCarriage,interactBankLockbox,lockboxAccount,tickBankLockboxes,
} from '../src/gringotts-lockbox.mjs';

const readInput=(_party,p,inputs)=>inputs[p.device]||{};
function advance(g,seconds){
  for(let i=0;i<Math.ceil(seconds/.05);i++){
    if(g.trainTest.design.activeRoom!==BANK_LOCKBOX_ROOM)break;
    tickBankLockboxes(g,.05,{},readInput,true);
  }
}
function setup(){
  const g=new Game(()=>.4);
  const a=g.addPlayer('keyboard','Hazel'),b=g.addPlayer('pad:0','Poppy');
  g.start();
  assert.equal(enterWildLands(g,{persistent:true}).ok,true);
  switchAlleyLayer(g,'diagon');
  for(const p of [a,b]){
    Object.assign(p,{x:7957,y:3804,room:null,ui:null,inventory:[],chests:[[],[],[]]});
    assert.match(lockboxAccount(p,give),/Here is your key/);
  }
  return {g,a,b};
}

test('minecart carries nearby guests and the attendant switches only after everyone leaves',()=>{
  const {g,a,b}=setup();
  assert.equal(interactBankCarriage(g,a),true);
  assert.equal(g.trainTest.design.activeRoom,BANK_LOCKBOX_ROOM);
  advance(g,5.5);
  assert.equal(bankCartPosition(g).moving,false);
  assert.equal(a.bankingRider,undefined);
  assert.equal(b.wildLandsRoom,BANK_LOCKBOX_ROOM);

  Object.assign(a,bankCartPosition(g).attendant);
  assert.equal(interactBankLockbox(g,a),true);
  bankLockboxAction(g,a,'open');
  advance(g,.9);
  assert.equal(g.gringottsLockbox.door,1);
  Object.assign(b,bankCartPosition(g).chest);
  assert.equal(interactBankLockbox(g,b),true);
  assert.equal(b.ui.storage,BANK_LOCKBOX_STORAGE);
  give(b.inventory,'fruit',1);
  assert.equal(g.moveInventoryItem(b,{mode:'pack',index:1},{mode:'chest',index:0}),true);
  assert.equal(a.npcQuests.gringottsLockbox.items[0].type,'fruit');
  assert.equal(a.chests[0].length,0);

  Object.assign(b,bankCartPosition(g).attendant,{ui:null});
  Object.assign(a,bankCartPosition(g).chest);
  interactBankLockbox(g,b);
  bankLockboxAction(g,b,'open');
  assert.match(b.ui.notice,/Someone.s in the vault/);
  assert.equal(g.gringottsLockbox.next,null);
  Object.assign(a,bankCartPosition(g).dock);
  bankLockboxAction(g,b,'open');
  advance(g,1.6);
  assert.equal(g.gringottsLockbox.owner,String(b.profileId||b.id));
  assert.equal(g.gringottsLockbox.door,1);
  Object.assign(b,bankCartPosition(g).chest);
  interactBankLockbox(g,b);
  assert.deepEqual(g.storageFor(b),[]);
  assert.equal(a.npcQuests.gringottsLockbox.items[0].type,'fruit');

  const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
  assert.equal(restored.trainTest.design.activeRoom,BANK_LOCKBOX_ROOM);
  assert.equal(restored.players[0].npcQuests.gringottsLockbox.items[0].type,'fruit');
  assert.equal(restored.gringottsLockbox.owner,String(b.profileId||b.id));
});

test('a key cannot open another character’s lockbox and a solo trip leaves distant explorers upstairs',()=>{
  const {g,a,b}=setup();
  [a.inventory,b.inventory]=[b.inventory,a.inventory];
  assert.equal(interactBankCarriage(g,a),true);
  assert.equal(g.trainTest.design.activeRoom,'diagon');
  [a.inventory,b.inventory]=[b.inventory,a.inventory];
  b.x+=120;
  assert.equal(interactBankCarriage(g,a),true);
  assert.equal(b.wildLandsRoom,'diagon');
  assert.equal(a.wildLandsRoom,BANK_LOCKBOX_ROOM);
});
