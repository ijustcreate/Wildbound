import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {travelTrial,tickTrial} from '../src/sister-trial.mjs';
import {altarDoor,canEnterTemple,lessons,joinReedwatchRun} from '../src/reedwatch-lessons.mjs';
import {interactReedwatch} from '../src/reedwatch.mjs';
import {REEDWATCH_CAST} from '../src/reedwatch-layout.mjs';
import {npcDialogueAction as act,npcDialogueView as view} from '../src/npc-quests.mjs';
import {ITEMS,give,count,equip,unequip,transfer,stat} from '../src/items.mjs';
import {cleanSaberName,SABER_NAME_LIMIT,saberPaths,SABER_MATERIALS,DISENCHANT_GUIDE} from '../src/saber-forge-data.mjs';
import {salvageYield} from '../src/salvage.mjs';
import {npcPanelPadInput} from '../src/inventory-input.mjs';

function forge({materials=true,legacy=false}={}){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Acolyte');g.persist=()=>{};
 enterWildLands(g,{persistent:true});
 p.inventory=[];p.equipment={hand1:'old_acolyte_saber'};Object.assign(p,altarDoor);
 assert.equal(travelTrial(g,p,true),true);
 const q=g.trainTest.reedwatch.trials[g.trainTest.design.activeRoom];
 Object.assign(q,{stage:3,coreAwarded:true,daka:{...REEDWATCH_CAST.find(a=>a.id==='daka'),x:800,y:223}});
 if(legacy)p.npcQuests={reedwatch:{saber:'sister_saber_red'}};
 p.ui={shop:'npc-dialogue',reedwatch:'daka',npcId:'reedwatch:daka',ownerDevice:p.device,index:0,color:0};
 if(materials)for(const type of SABER_MATERIALS)give(p.inventory,type);
 act(g,p,'forge');return {g,p,q};
}
const place=(g,p)=>{for(const type of SABER_MATERIALS)act(g,p,'material:'+type);};

test('Physical menu buttons place, remove, navigate and close through the adventure input loop',()=>{
 const {g,p}=forge();p.device='pad:0';p.ui.ownerDevice=p.device;
 const press=button=>{
  const input=npcPanelPadInput({axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:i===button}))});
  g.tickAdventure(.016,{[p.device]:input});g.tickAdventure(.016,{[p.device]:{}});
 };
 press(15);assert.equal(p.ui.index,1);
 press(0);assert.ok(p.ui.placed.shadow_kyber_core);assert.equal(p.ui.index,1);
 press(0);assert.ok(!p.ui.placed.shadow_kyber_core);
 press(14);assert.equal(p.ui.index,0);
 press(0);assert.ok(p.ui.placed.legendary_essence);
 press(1);assert.equal(p.ui,null);
 for(const type of SABER_MATERIALS)assert.equal(count(p,type),1);
});

test('Controller activation retains material focus and returning to Daka preserves the recipe',()=>{
 const {g,p}=forge();
 p.ui.index=1;g.inventoryAction(p,'use');
 assert.equal(p.ui.index,1);assert.ok(p.ui.placed.shadow_kyber_core);
 g.inventoryAction(p,'use');assert.equal(p.ui.index,1);assert.ok(!p.ui.placed.shadow_kyber_core);
 place(g,p);act(g,p,'crystal:Teal');p.ui.saberName='River';
 act(g,p,'name');assert.equal(view(g,p).choices[p.ui.index].action,'name');
 act(g,p,'back');g.inventoryAction(p,'use');
 assert.equal(view(g,p).forge.color,'Teal');assert.equal(view(g,p).forge.reason,'');
 assert.equal(p.ui.saberName,'River');
 for(const type of SABER_MATERIALS)assert.equal(count(p,type),1);
 act(g,p,'back');assert.equal(p.ui.index,0);assert.ok(!p.ui.forge);
 g.inventoryAction(p,'use');assert.ok(p.ui.forge);assert.equal(view(g,p).forge.reason,'');
});

test('Daka explains absent essence in conversation and the empty recipe slot returns to her without losing the blade',()=>{
 const {g,p,q}=forge({materials:false});
 act(g,p,'back');assert.equal(view(g,p).text,DISENCHANT_GUIDE);
 assert.ok(!view(g,p).forge);
 give(p.inventory,'legendary_essence');assert.notEqual(view(g,p).text,DISENCHANT_GUIDE);
 p.inventory=[];give(p.inventory,'shadow_kyber_core');
 act(g,p,'forge');act(g,p,'material:shadow_kyber_core');act(g,p,'crystal:Teal');p.ui.saberName='River';
 assert.ok(!view(g,p).choices.some(c=>c.action==='disenchant'||c.action.startsWith('guide-')));
 p.ui.index=0;g.inventoryAction(p,'use');
 assert.ok(!p.ui.forge);assert.equal(view(g,p).text,DISENCHANT_GUIDE);
 assert.equal(view(g,p).choices[p.ui.index].label,'Return to my blade');
 g.inventoryAction(p,'use');assert.ok(p.ui.forge);
 assert.equal(view(g,p).forge.color,'Teal');assert.equal(p.ui.saberName,'River');
 assert.ok(p.ui.placed.shadow_kyber_core);assert.equal(count(p,'shadow_kyber_core'),1);
 give(p.inventory,'legendary_essence');g.inventoryAction(p,'use');
 assert.ok(p.ui.forge);assert.ok(p.ui.placed.legendary_essence);
 p.inventory=p.inventory.filter(item=>item?.type!=='legendary_essence');
 g.inventoryAction(p,'use');assert.ok(!p.ui.forge);assert.equal(view(g,p).text,DISENCHANT_GUIDE);
 g.inventoryAction(p,'use');give(p.inventory,'legendary_essence');g.inventoryAction(p,'use');
 act(g,p,'bind');assert.ok(q.forged);assert.notEqual(view(g,p).text,DISENCHANT_GUIDE);
});

test('An unavailable forge action consumes nothing and a mismatched owner cannot navigate or close it',()=>{
 const {g,p}=forge({materials:false});
 p.ui.index=view(g,p).choices.findIndex(c=>c.action==='bind');g.inventoryAction(p,'use');
 assert.equal(p.inventory.length,0);assert.match(p.ui.notice,/Missing/);
 const original=p.ui;p.ui.ownerDevice='pad:7';const before=p.ui.index;
 for(const action of ['down','right','use','close'])g.inventoryAction(p,action);
 assert.equal(p.ui,original);assert.equal(p.ui.index,before);assert.equal(p.inventory.length,0);
});

test('Recipe requires both deliberate placements, commits once and keeps custom names through equipment, storage and reload',()=>{
 const {g,p,q}=forge({legacy:true});
 p.ui.saberName='  Night\n  Promise  ';act(g,p,'crystal:Teal');
 act(g,p,'bind');assert.equal(count(p,'sister_saber_teal'),0);
 act(g,p,'material:legendary_essence');act(g,p,'bind');assert.equal(count(p,'legendary_essence'),1);
 act(g,p,'material:shadow_kyber_core');act(g,p,'bind');act(g,p,'bind');
 assert.equal(count(p,'sister_saber_teal'),1);assert.equal(q.forged,'sister_saber_teal');
 for(const type of SABER_MATERIALS)assert.equal(count(p,type),0);
 const name=p.inventory.find(i=>i?.type==='sister_saber_teal').roll.customName;assert.equal(name,'Night Promise');
 assert.ok(equip(p,p.inventory.findIndex(i=>i?.type==='sister_saber_teal')));
 assert.equal(p.equipmentRolls.hand1.customName,name);assert.ok(unequip(p,'hand1'));
 const chest=[];assert.ok(transfer(p.inventory,chest,p.inventory.findIndex(i=>i?.type==='sister_saber_teal')));
 assert.equal(chest[0].roll.customName,name);assert.ok(transfer(chest,p.inventory,0));
 const copy=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.equal(copy.players[0].inventory.find(i=>i?.type==='sister_saber_teal').roll.customName,name);
 assert.equal(copy.trainTest.reedwatch.trials[copy.trainTest.design.activeRoom].forged,'sister_saber_teal');
});

test('Closing, removing, lost materials and full packs never consume a partial recipe',()=>{
 const {g,p,q}=forge();place(g,p);act(g,p,'material:shadow_kyber_core');
 assert.match(view(g,p).forge.reason,/Place Shadow/);act(g,p,'close');
 for(const type of SABER_MATERIALS)assert.equal(count(p,type),1);
 p.ui={shop:'npc-dialogue',reedwatch:'daka',npcId:'reedwatch:daka',ownerDevice:p.device,index:0,color:0};act(g,p,'forge');
 assert.ok(view(g,p).forge.reason);place(g,p);
 p.inventory=[{type:'legendary_essence',qty:2},{type:'shadow_kyber_core',qty:2},...Array.from({length:30},()=>({type:'iron_sword',qty:1}))];
 const before=JSON.stringify(p.inventory);assert.match(view(g,p).forge.reason,/slot/);act(g,p,'bind');
 assert.equal(JSON.stringify(p.inventory),before);assert.equal(q.forged,undefined);
 p.inventory.pop();act(g,p,'bind');assert.equal(count(p,'sister_saber_red'),1);
 for(const type of SABER_MATERIALS)assert.equal(count(p,type),1);
});

test('A consumed material slot can hold the new blade even in a full backpack',()=>{
 const {g,p}=forge();p.inventory.push(...Array.from({length:30},()=>({type:'iron_sword',qty:1})));
 place(g,p);assert.equal(view(g,p).forge.reason,'');act(g,p,'bind');assert.equal(count(p,'sister_saber_red'),1);
});

test('Pending shadow rewards survive a full pack and can only be collected once',()=>{
 const {g,p,q}=forge({materials:false});q.stage=2;q.started=true;q.wave=0;q.remaining=[987];delete q.coreAwarded;
 p.ui=null;p.y=320;p.inventory=Array.from({length:32},()=>({type:'iron_sword',qty:1}));
 g.enemies=[{id:987,trialRole:'shadow',hp:0}];tickTrial(g);
 assert.equal(q.stage,3);assert.equal(q.coreAwarded,false);
 act(g,p,'core');assert.equal(count(p,'shadow_kyber_core'),0);
 p.inventory.pop();act(g,p,'core');act(g,p,'core');assert.equal(count(p,'shadow_kyber_core'),1);
 tickTrial(g);assert.equal(count(p,'shadow_kyber_core'),1);
});

test('New worlds repeat the chain without removing earned gear or unrelated quests; resume preserves progress',()=>{
 const {g,p}=forge();place(g,p);act(g,p,'bind');
 p.npcQuests.other={done:true};
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));assert.equal(restored.players[0].npcQuests.reedwatch.saber,'sister_saber_red');
 const fresh=new Game(()=>.5,{deferWorld:true}),next=fresh.addPlayer('keyboard','Returning');
 next.inventory=structuredClone(p.inventory);next.npcQuests=structuredClone(p.npcQuests);
 enterWildLands(fresh,{persistent:true});assert.equal(next.npcQuests.reedwatch,undefined);
 assert.equal(next.npcQuests.other.done,true);assert.equal(count(next,'sister_saber_red'),1);
 assert.equal(canEnterTemple(next),true);
 const late=fresh.addPlayer('pad:0','Late arrival');late.profileId='returning-profile';late.npcQuests={reedwatch:{acolyte:true,saber:'sister_saber_blue'},other:{done:true}};
 joinReedwatchRun(fresh,late);assert.equal(late.npcQuests.reedwatch,undefined);assert.ok(late.npcQuests.other.done);
 late.npcQuests.reedwatch={sent:true};joinReedwatchRun(fresh,late);assert.ok(late.npcQuests.reedwatch.sent);
});

test('Ventress gates the acolyte gift on the full chain, preserves it for a full pack, and never duplicates it',()=>{
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Acolyte');g.persist=()=>{};enterWildLands(g,{persistent:true});
 g.trainTest.reedwatch.sparred=true;Object.assign(p,REEDWATCH_CAST.find(a=>a.id==='ventress'));
 // Keep the player id and device independent of the NPC record.
 p.id=1;p.device='keyboard';p.inventory=[];p.hp=100;p.room=null;p.swimming=false;
 assert.ok(interactReedwatch(g,p));assert.ok(!view(g,p).choices.some(c=>c.action==='acolyte'));
 p.npcQuests={reedwatch:{gear:Object.fromEntries(lessons.map(l=>[l.item,true]))}};
 p.inventory=Array.from({length:32},()=>({type:'iron_sword',qty:1}));act(g,p,'acolyte');
 assert.ok(!p.npcQuests.reedwatch.acolyte);assert.match(p.ui.notice,/slot/);
 p.inventory.pop();act(g,p,'acolyte');act(g,p,'acolyte');assert.equal(count(p,'old_acolyte_saber'),1);
 assert.ok(p.npcQuests.reedwatch.acolyte);assert.ok(!view(g,p).choices.some(c=>c.action==='acolyte'));
});

test('All eleven paths expose distinct working stats; acolyte grants entry without combat enchantments',()=>{
 const names=new Set(),keys=new Set();
 for(const [color,path] of Object.entries(saberPaths)){
  const type='sister_saber_'+color.toLowerCase(),p={equipment:{hand1:type},inventory:[]};
  names.add(ITEMS[type].name);assert.equal(ITEMS[type].name,path.name);
  for(const [key,value] of Object.entries(path.stats)){keys.add(key);assert.equal(stat(p,key),value);}
  assert.match(ITEMS[type].description,new RegExp(path.title));
 }
 assert.equal(names.size,11);assert.equal(keys.size,11);
 const acolyte=ITEMS.old_acolyte_saber;
 for(const key of ['fire','armor','hpRegen','maxHp','maxMana','speedBonus','poisonResist','incomingSpellHealing','manaRegen','spellDamage'])assert.ok(!acolyte[key],key);
 assert.equal(acolyte.bladeColor,'#ff283e');assert.ok(canEnterTemple({inventory:[{type:'old_acolyte_saber',qty:1}]}));
 assert.equal(cleanSaberName('X'.repeat(60)).length,SABER_NAME_LIMIT);
 assert.equal(cleanSaberName('\u202e\u0000   '),'');
 const legendary=Object.keys(ITEMS).find(id=>ITEMS[id].rarity==='legendary'&&ITEMS[id].slot);
 assert.deepEqual(salvageYield(legendary).find(i=>i.type==='legendary_essence'),{type:'legendary_essence',qty:1});
 assert.ok(!salvageYield('sister_saber_red').some(i=>i.type==='legendary_essence'));
});

test('Forged orange blades keep normal reach and a capped 12% faster normal sword cycle',()=>{
 const {g,p}=forge();place(g,p);act(g,p,'crystal:Orange');p.ui.saberName='Ember Tempo';
 assert.match(view(g,p).forge.path.bonus,/12% shorter normal melee/);
 act(g,p,'bind');p.ui=null;assert.ok(equip(p,p.inventory.findIndex(i=>i?.type==='sister_saber_orange')));
 assert.equal(p.equipmentRolls.hand1.customName,'Ember Tempo');
 assert.equal(ITEMS.sister_saber_orange.reach,ITEMS.sister_saber_blue.reach);
 assert.equal(stat(p,'meleeRecovery'),.12);
 assert.equal(ITEMS.sister_saber_orange.damage,ITEMS.sister_saber_blue.damage);
 const cycle=(slots)=>{
  g.enemies=[];g.phase='play';g.openingBoard=false;
  Object.assign(p,{hp:100,room:null,ui:null,swimming:false,stun:0,frozen:0,sleeping:false,attack:0,dashTime:0,comboStep:0,comboTime:-100,equipment:slots});
  delete p.comboId;delete p.comboIndex;delete p.comboUntil;delete p.swordDashRequested;
  assert.ok(g.attack(p,0));assert.ok(p.swordStrike);
  return {duration:p.attackDuration,reach:p.attackReach,arc:p.attackArc};
 };
 const b='sister_saber_blue',o='sister_saber_orange';
 const blue=cycle({hand1:b}),orange=cycle({hand1:o});
 assert.ok(Math.abs(orange.duration-blue.duration*.88)<1e-9);
 assert.equal(orange.reach,blue.reach);assert.equal(orange.arc,blue.arc);
 const dualBlue=cycle({hand1:b,hand2:b}),dualOrange=cycle({hand1:o,hand2:o});
 assert.ok(Math.abs(dualOrange.duration-dualBlue.duration*.88)<1e-9);
 const mixed=cycle({hand1:b,hand2:o});assert.equal(mixed.duration,dualOrange.duration);
});