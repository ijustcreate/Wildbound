import test from 'node:test';
import assert from 'node:assert/strict';
import {openWorkshop,workshopRows,workshopAction,workshopGearStats} from '../src/treasure-workshop.mjs';
import {ITEMS,give,count} from '../src/items.mjs';
function setup(inventory){const p={id:1,hp:100,inventory,equipment:{},field:{favorites:[]}},g={trainTest:{design:{},wildExploration:{opened:new Set()},treasureHistory:{wins:0,restored:[]}},openInventory(p){p.ui={}},persist(){},onSound(){},random:()=>0};openWorkshop(g,p);return {g,p,select(action){const i=workshopRows(g,p).findIndex(r=>r.action===action);assert.ok(i>=0,action);workshopAction(g,p,'select:'+i);workshopAction(g,p,'use');},back(){workshopAction(g,p,'close')}};}
test('root categories segregate collection from craft and equipment; arrow recipe is atomic',()=>{
 const {g,p,select}=setup([{type:'iron_sword',qty:1},{type:'relic_dust',qty:1}]);
 assert.deepEqual(workshopRows(g,p).map(r=>r.action),['open-craft','open-improve','open-salvage','collection']);
 select('open-craft');let row=workshopRows(g,p)[0];assert.deepEqual(row.cost,[{type:'relic_dust',qty:2}]);assert.deepEqual(row.output,[{type:'arrow',qty:6}]);assert.match(row.reason,/have 1/);
 select('arrows');assert.equal(count(p,'relic_dust'),1);assert.equal(count(p,'arrow'),0);
 give(p.inventory,'relic_dust',1);select('arrows');assert.equal(count(p,'relic_dust'),0);assert.equal(count(p,'arrow'),6);
});
test('improve previews real damage 22→23 (actual definition plus rank), cost and lock reasons',()=>{
 const item={type:'iron_sword',qty:1};const {g,p,select}=setup([item,{type:'relic_dust',qty:3},{type:'firebolt',qty:1}]);
 p.field.favorites=['iron_sword'];select('open-improve');assert.equal(workshopRows(g,p).length,1);assert.match(workshopRows(g,p)[0].reason,/Unlock/);
 select('gear');assert.equal(p.ui.mode,'improve');p.field.favorites=[];select('gear');
 const row=workshopRows(g,p)[0],stat=workshopGearStats(item);assert.equal(row.stat.current,ITEMS.iron_sword.damage+Number(ITEMS.iron_sword.damageBonus||0));assert.equal(stat.next,stat.current+1);assert.equal(row.cost[0].qty,3);
 select('temper');assert.equal(p.inventory[0].roll.rank,1);assert.equal(workshopGearStats(p.inventory[0]).current,stat.next);assert.equal(count(p,'relic_dust'),0);
});
test('salvage requires explicit confirm after default cancel and returns exact yields including sockets; stale selection never destroys swapped gear',()=>{
 const item={type:'iron_sword',qty:1,sockets:['starheart']},other={type:'iron_sword',qty:1,roll:{type:'iron_sword',rank:1,affixes:[]}};
 const {g,p,select,back}=setup([item,other]);select('open-salvage');select('gear');select('salvage');
 assert.equal(workshopRows(g,p)[0].action,'cancel');workshopAction(g,p,'use');assert.deepEqual(p.inventory,[item,other]);
 select('salvage');p.inventory[0]=other;select('confirm');assert.equal(p.inventory[0].roll.rank,1);assert.match(p.ui.notice,/changed/i);
 p.inventory[0]=item;back();select('salvage');select('confirm');assert.equal(p.inventory.filter(x=>x?.type==='iron_sword').length,1);
 assert.equal(count(p,'relic_dust'),3);assert.equal(count(p,'magic_essence'),1);assert.equal(count(p,'starheart'),1);
});
