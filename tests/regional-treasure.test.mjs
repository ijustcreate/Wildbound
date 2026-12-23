import test from 'node:test';
import assert from 'node:assert/strict';
import {ITEMS,forgeRoll,give,equip,unequip,stat,transfer,moveInventoryItem,rollStat} from '../src/items.mjs';
import {awardHomeChest,openWorkshop,workshopAction,workshopRows,openedRegions} from '../src/treasure-workshop.mjs';
import {fieldTier,rollProgressionGear} from '../src/loot-progression.mjs';
import {caches} from '../src/regional-caches.mjs';
import {interactWildLandsSite,WILD_LANDS_SITES,tickWildLandsContent} from '../src/wild-lands-content.mjs';
import {homeChestAt} from '../src/victory-chest.mjs';
import {wildHomestead} from '../src/wild-homestead-layout.mjs';
import {salvageYield} from '../src/salvage.mjs';

function setup(){
 const p={id:1,profileId:'a',equipment:{},inventory:[],hp:100,level:12};
 const t={design:{wildLands:true},time:1,homesteadBoard:{treasureMarks:3}};
 const g={house:wildHomestead(t.design),trainTest:t,players:[p],effects:[],random:()=>.1,openInventory(p){p.ui={};}};
 return {g,p,t,press:a=>workshopAction(g,p,a)};
}

test('ordinary rolls match each 1,000-drop distribution and respect regional caps',()=>{
 for(const [level,expected] of [[1,[650,280,65,5,0]],[6,[400,380,190,29,1]],[11,[200,380,330,87,3]],[21,[100,300,420,174,6]]]){
  const counts={common:0,uncommon:0,rare:0,unique:0,legendary:0};
  for(let i=0;i<1000;i++)counts[fieldTier(level,(i+.5)/1000)]++;
  assert.deepEqual(Object.values(counts),expected);
 }
 for(const [biome,tier] of [['forest','rare'],['desert','unique'],['ice','legendary']]){
  const id=rollProgressionGear(()=>.99999,{party:[{level:30}],biome});
  assert.equal(ITEMS[id].rarity,tier);assert.ok(!ITEMS[id].questReward);
 }
});

test('bonuses follow individual items through equipment, storage, serialization and drag moves',()=>{
 const {p}=setup(),item={type:'hunter_bow',qty:1,...forgeRoll('hunter_bow',()=>0)};
 assert.equal(item.roll.affixes.length,2);
 give(p.inventory,item.type,1,32,item);assert.ok(equip(p,0));
 assert.equal(stat(p,'maxHp'),(ITEMS.hunter_bow.maxHp||0)+4);
 const saved=JSON.parse(JSON.stringify(p));
 assert.ok(unequip(saved,'hand1'));
 const chest=[];assert.ok(transfer(saved.inventory,chest,0));
 assert.deepEqual(chest[0].roll,item.roll);
 assert.ok(moveInventoryItem(saved,chest,{mode:'chest',index:0},{mode:'gear',slot:'hand1'}));
 assert.equal(stat(saved,'damageBonus'),1);
 assert.ok(moveInventoryItem(saved,chest,{mode:'gear',slot:'hand1'},{mode:'pack',index:0}));
 assert.deepEqual(saved.inventory[0].roll,item.roll);
 assert.equal(stat(saved,'damageBonus'),0);
});

test('regional sites are one-time, keyed, capped and cursed only on first opening',()=>{
 const {g,t,p}=setup();
 const visit=id=>{
  const site=WILD_LANDS_SITES.find(s=>s.id===id);
  Object.assign(p,{x:site.x,y:site.y});t.design.activeRoom=site.room;
  assert.ok(interactWildLandsSite(g,p));
 };
 visit('greywake-summit');assert.ok(!p.ui);assert.match(t.notice,/FERN GLADE/);
 for(const id of Object.keys(caches)){
  visit(id);const box=t.wildExploration.chests[id];
  assert.ok(box.loot.length<=2);
  assert.equal(box.loot.filter(i=>ITEMS[i.type].slot).length,1);
  const reward=box.loot.find(i=>i.type===caches[id][2]);
  assert.equal(reward.roll.origin,caches[id][1]);assert.ok(reward.roll.affixes.length>0);
  if(id==='cemetery-cache')assert.equal(p.hp,80);
  const hp=p.hp;box.loot=[];visit(id);
  assert.equal(p.hp,hp);assert.deepEqual(box.loot,[]);
 }
 assert.equal(openedRegions(t).length,12);
});

test('co-op offers stay personal, persist unclaimed, and cannot be consumed by full bags',()=>{
 const {g,p,t,press}=setup(),q={...p,profileId:'b',id:2,inventory:[],level:1};
 awardHomeChest(g,[p,q]);assert.ok(homeChestAt(t));assert.equal(t.homeChest.offers.length,2);
 for(const o of t.homeChest.offers)assert.equal(new Set(o.choices.map(i=>i.type)).size,3);
 assert.equal(ITEMS[t.homeChest.offers[0].choices[0].type].rarity,'legendary');
 assert.equal(ITEMS[t.homeChest.offers[1].choices[0].type].rarity,'rare');
 p.inventory=Array.from({length:32},()=>({type:'sword',qty:1}));
 openWorkshop(g,p,true);press('use');assert.equal(t.homeChest.offers.length,2);
 p.inventory=[];press('use');assert.equal(p.coins,6);assert.equal(p.inventory.length,1);
 press('use');press('use');assert.equal(p.inventory.length,2);
 assert.equal(t.homeChest.offers[0].owner,'profile:b');
 awardHomeChest(g,[p,q]);assert.equal(t.homeChest.offers.length,3);
});

test('garage offers only confirmed salvage for a broom',()=>{
 const {g,p,press}=setup();
 p.inventory=[{type:'firebolt',qty:1},{type:'mounted_broom',qty:1}];openWorkshop(g,p);
 const select=action=>{const i=workshopRows(g,p).findIndex(r=>r.action===action);assert.ok(i>=0,action);press('select:'+i);press('use');};
 select('open-salvage');
 assert.deepEqual(workshopRows(g,p).filter(r=>r.action==='gear').map(r=>r.slot),[0]);
 select('gear');assert.deepEqual(workshopRows(g,p).map(r=>r.action),['salvage']);
 select('salvage');assert.equal(p.inventory[0].type,'firebolt');assert.equal(workshopRows(g,p)[0].action,'cancel');
 select('confirm');assert.equal(p.inventory[1].type,'mounted_broom');
 assert.deepEqual(p.inventory.filter(i=>i&&i.type!=='mounted_broom').map(i=>[i.type,i.qty]),[['relic_dust',4],['magic_essence',2]]);
});
test('garage spends only on success, rerolls one bonus, caps upgrades and confirms salvage',()=>{
 const {g,p,press}=setup();
 const gear={type:'hunter_bow',qty:1,...forgeRoll('hunter_bow',()=>0),sockets:['starheart']};
 p.inventory=[gear];openWorkshop(g,p);
 const select=action=>{
  const i=workshopRows(g,p).findIndex(r=>r.action===action);assert.ok(i>=0,action);
  press('select:'+i);press('use');
 };
 select('open-improve');select('gear');select('temper');assert.deepEqual(p.inventory,[gear]);
 give(p.inventory,'relic_dust',18);give(p.inventory,'magic_essence',1);
 select('reroll');assert.equal(p.inventory[0].roll.affixes[1],gear.roll.affixes[1]);
 assert.notEqual(p.inventory[0].roll.affixes[0],gear.roll.affixes[0]);
 for(let i=0;i<3;i++)select('temper');
 assert.equal(rollStat(gear.type,p.inventory[0].roll,'damageBonus'),4);
 assert.ok(!workshopRows(g,p).some(r=>r.action==='temper'));
 press('close');press('close');select('open-salvage');select('gear');
 select('salvage');assert.equal(p.inventory[0].type,gear.type);
 select('confirm');assert.ok(p.inventory.some(i=>i?.type==='starheart'));
 assert.ok(!p.inventory.some(i=>i?.type===gear.type));
});

test('mythical compass requires both objectives and can be restored only once',()=>{
 const {g,t,p,press}=setup();openWorkshop(g,p);
 press('select:'+workshopRows(g,p).findIndex(r=>r.action==='collection'));press('use');
 const slot=()=>workshopRows(g,p).findIndex(r=>r.action==='compass');
 t.wildExploration={opened:new Set(Object.keys(caches).slice(0,6)),discovered:new Set(),nextCheck:0};
 assert.equal(slot(),-1);awardHomeChest(g,[p]);assert.ok(slot()>=0);
 press('select:'+slot());press('use');assert.equal(p.inventory[0].type,'wildbound_compass');
 assert.deepEqual(salvageYield('wildbound_compass'),[]);
 p.inventory=[];assert.equal(slot(),-1);
 p.equipment.neck='wildbound_compass';p.x=8100;p.y=7050;
 tickWildLandsContent(g);assert.ok(g.effects.length>0);
});

test('a dry spell increases legendary odds, one offer resets it, and coins follow claims',()=>{
 const {g,p,t}=setup();g.random=()=>.27;
 awardHomeChest(g,[p]);assert.equal(t.treasureHistory.misses['profile:a'],1);
 awardHomeChest(g,[p]);assert.equal(t.treasureHistory.misses['profile:a'],0);
 assert.ok(!p.coins);
 const [one,two]=t.homeChest.offers;
 assert.equal(new Set(one.choices.map(i=>ITEMS[i.type].slot)).size,3);
 assert.equal(ITEMS[two.choices[0].type].rarity,'legendary');
});
test('living bow needs trees and stops at twelve arrows',()=>{
 const {g,p,t}=setup();p.equipment.hand1='living_longbow';p.x=80;p.y=90;
 g.scenery=[];tickWildLandsContent(g);t.time=17;tickWildLandsContent(g);assert.equal(p.inventory.length,0);
 g.scenery=[{kind:'tree',x:100,y:100}];
 for(let i=0;i<20;i++){t.time+=16;tickWildLandsContent(g);}
 assert.deepEqual(p.inventory,[{type:'arrow',qty:12}]);
});
test('awakening replaces the ancient find once and consumes one legendary essence',()=>{
 const {g,p,press}=setup();p.inventory=[{type:'summit_crown',qty:1,roll:{type:'summit_crown',rank:3,affixes:[]}},{type:'legendary_essence',qty:1}];
 openWorkshop(g,p);const select=action=>{const index=workshopRows(g,p).findIndex(r=>r.action===action);assert.ok(index>=0);press('select:'+index);press('use');};
 select('open-improve');select('gear');select('awaken');assert.equal(p.inventory[0].type,'summit_crown');
 select('confirm');assert.deepEqual(p.inventory.filter(Boolean),[{type:'gravekeeper_light',qty:1}]);
});
