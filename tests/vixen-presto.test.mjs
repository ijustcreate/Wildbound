import test from 'node:test';import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {tickWildBiomeSpawns,wildBiomeSafe} from '../src/wild-biome-spawns.mjs';
import {VIXEN_PRESTO,GREYHAVEN_FOX_PLANS,dropVixenHide} from '../src/forest-fox-habitat.mjs';
import {wildLandsSurfaceAt} from '../src/wild-lands-world.mjs';
import {brinebellActors,brinebellDialogue,brinebellDialogueAction} from '../src/brinebell.mjs';
import {stat,ITEMS,count,BACKPACK_SLOTS} from '../src/items.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {vixenIcons} from '../src/vixen-cowl-art.mjs';
function fixture(){const g=new Game(()=>.5),p=g.addPlayer('keyboard');g.start();g.openingBoard=false;g.persist=g.onSound=()=>{};enterWildLands(g,{persistent:true});g.trainTest.streamDisabled=true;g.trainTest.preparing=false;return{g,p,t:g.trainTest};}
function wake(g,p,x,y){Object.assign(p,{x,y,ui:null});for(let i=0;i<40;i++){g.trainTest.time+=.36;tickWildBiomeSpawns(g);}}
test('Greyhaven woodland wakes the boss and additional fox dens on clear land',()=>{
 const {g,p,t}=fixture();wake(g,p,VIXEN_PRESTO.x-650,VIXEN_PRESTO.y);
 const boss=g.enemies.find(e=>e.vixenPresto);assert.ok(boss,'boss wakes on southwest approach');assert.equal(boss.name,VIXEN_PRESTO.name);assert.equal(boss.maxHp,440);
 const found=new Set();for(const plan of GREYHAVEN_FOX_PLANS){const a=plan.members[0].positions[0];wake(g,p,a.x-600,a.y);for(const e of g.enemies.filter(e=>e.wildSpawnKey?.startsWith('greyhaven-'))){found.add(e.wildSpawnKey);assert.equal(wildLandsSurfaceAt(t.design,e.x,e.y),'grass');assert.ok(!wildBiomeSafe(t,e.x,e.y));assert.ok(!g.blocked(e.x,e.y,10));}assert.ok(g.enemies.filter(e=>e.wildSpawnKey&&e.hp>0).length<=24);}
 assert.ok(found.size>=5,'several fox residents are reachable');
 const drops=[];const fresh={vixenPresto:true,x:1,y:2};const game={dropLoot:(...a)=>drops.push(a)};dropVixenHide(game,fresh);dropVixenHide(game,fresh);assert.equal(drops.length,1);assert.equal(drops[0][2],'vixen_hide');
});
test('Nella exchanges one hide atomically and preserves the reward through save/reload',()=>{
 const {g,p}=fixture(),nella=brinebellActors(g).find(a=>a.id==='brinebell_nella');Object.assign(p,{x:nella.x,y:nella.y,ui:{shop:'npc-dialogue',brinebell:nella.id,index:0,ownerDevice:p.device},inventory:[{type:'vixen_hide',qty:1}]});
 assert.ok(brinebellDialogue(g,p).choices.some(c=>c.action==='fox-cowl-craft'));brinebellDialogueAction(g,p,'fox-cowl-craft');assert.equal(count(p,'vixen_hide'),0);assert.equal(count(p,'vixen_cowl'),1);brinebellDialogueAction(g,p,'fox-cowl-craft');assert.equal(count(p,'vixen_cowl'),1);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));assert.equal(count(restored.players[0],'vixen_cowl'),1);
 p.inventory=Array.from({length:BACKPACK_SLOTS},()=>({type:'sword',qty:1}));p.inventory[0]={type:'vixen_hide',qty:2};const before=JSON.stringify(p.inventory);brinebellDialogueAction(g,p,'fox-cowl-craft');assert.equal(JSON.stringify(p.inventory),before,'full inventory consumes no hide');
});
test('cowl grants 20 percent running speed and double active dash recharge only while equipped',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard');g.start();g.openingBoard=false;p.equipment={};p.field={};p.inventory=[{type:'vixen_cowl',qty:3}];p.rooted=0;p.dashTime=0;p.dashRecovery=0;p.walking=false;
 const baseline=g.playerDashMotion(p,{},0,1,0).speed;assert.equal(stat(p,'speedBonus'),0);
 p.equipment.head='vixen_cowl';assert.equal(g.playerDashMotion(p,{},0,1,0).speed,baseline*1.2);assert.equal(stat(p,'dashRechargeBonus'),1);
 p.dodge=1;g.tickPlayerCombatTimers(p,.1);assert.ok(Math.abs(p.dodge-.8)<1e-8);p.equipment.head=null;g.tickPlayerCombatTimers(p,.1);assert.ok(Math.abs(p.dodge-.7)<1e-8);assert.equal(g.playerDashMotion(p,{},0,1,0).speed,baseline);
 assert.equal(ITEMS.vixen_cowl.slot,'head');
});
test('hide and cowl inventory artwork is authored on the 48 pixel grid',()=>{for(const [id,paint]of Object.entries(vixenIcons)){let coverage=0;paint({fillRect(x,y,w,h){assert.ok([x,y,w,h].every(Number.isInteger));assert.ok(x>=0&&y>=0&&x+w<=48&&y+h<=48,id);coverage+=w*h;}});assert.ok(coverage>250);}});
