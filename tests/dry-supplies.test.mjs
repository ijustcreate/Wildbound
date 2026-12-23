import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildBoardCards} from '../src/wild-board-cards.mjs';
import {beginBoardEncounter,boardLanding,tickBoardEncounters,availablePieces} from '../src/wild-board-encounters.mjs';
import {wildHomestead} from '../src/wild-homestead-layout.mjs';
import {syncStationAssets} from '../src/railway-station.mjs';
import {drySupplyInside,drySupplyPrompt,interactDrySupplies,tickDrySupplies,reconcileDrySupplyCarry} from '../src/dry-supply-event.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';

function setup(){
 const g=new Game(()=>.31,{deferWorld:true}),p=g.addPlayer('keyboard','Rowan'),a=g.addPlayer('pad:0','Rook');
 g.persist=g.onSound=()=>{};
 assert.ok(enterWildLands(g,{persistent:true,homeStart:true}).ok);g.trainTest.preparing=false;syncStationAssets(g);
 const h=wildHomestead(g.trainTest.design),s=g.trainTest.homesteadBoard={pawns:[{id:p.id,progress:0},{id:a.id,progress:0}],turnOrder:[p.id,a.id],locked:true,turn:0,round:1,rollCooldown:0},home={x:p.x,y:p.y};
 const q=beginBoardEncounter(g,s,wildBoardCards.find(c=>c.id==='wild-6'),home,p.id,home);
 assert.equal(q.drySupplies.crates.length,3);
 return {g,p,a,h,s,q,crates:q.drySupplies.crates};
}
const place=(p,x,y,faceX=0,faceY=-1)=>Object.assign(p,{x,y,faceX,faceY,hp:100,room:null,swimming:false,groundHeight:0,jumpHeight:0,ui:null});
function indoors(g,h,other=[]){
 const out=[];
 for(const f of h.floors)for(let y=f.y+45;y<f.y+f.h-45;y+=44)for(let x=f.x+45;x<f.x+f.w-45;x+=44)
  if(drySupplyInside(h,x,y)&&!g.blocked(x,y,12)&&!(h.doors||[]).some(d=>!d.open&&!d.destroyed&&Math.hypot(x-d.x-d.w/2,y-d.y-d.h/2)<75)&&out.every(p=>Math.hypot(x-p.x,y-p.y)>55)&&other.every(p=>Math.hypot(x-p.x,y-p.y)>55))out.push({x,y});
 return out;
}
const pulse=(g,s,q)=>tickDrySupplies(g,s,q,boardLanding);

test('all three real crates spawn dry and separated outside house with locked deterministic independent rewards',()=>{
 const {g,h,q,crates,p}=setup();
 assert.ok(crates.every(c=>!drySupplyInside(h,c.x,c.y)&&!g.blocked(c.x,c.y,10)&&!c.opened&&c.carrier==null));
 assert.ok(crates.every((c,i)=>crates.filter((_,j)=>i!==j).every(d=>Math.hypot(c.x-d.x,c.y-d.y)>30)));
 assert.deepEqual(crates.map(c=>c.reward.type).sort(),['gold','gold','potion']);
 assert.equal(availablePieces(q).length,3);
 assert.equal(q.drySupplies.unlocked,false);
 place(p,crates[0].x,crates[0].y+18);
 assert.match(drySupplyPrompt(g,p),/PICK UP CRATE/);
});

test('two players carry and place separately; outside drop is not credited; all three simultaneously grounded indoors unlock; opening is exactly once',()=>{
 const {g,p,a,h,s,q,crates}=setup();const rooms=indoors(g,h);
 assert.ok(rooms.length>=3);
 for(const [i,c] of crates.entries()){
  const player=i===1?a:p;
  place(player,c.x,c.y+14);assert.ok(interactDrySupplies(g,player));assert.equal(c.carrier,player.id);assert.equal(player.carryingItem,'dry_supply_crate');
  if(i===0){place(player,c.spawnX,c.spawnY+35,1,0);assert.ok(interactDrySupplies(g,player));assert.equal(c.carrier,null);assert.equal(q.drySupplies.secured,0);place(player,c.x,c.y+10);assert.ok(interactDrySupplies(g,player));}
  // Fixture places player at verified indoor floor for targeted state tests.
  // The native script also walks through an actual door with input.
  place(player,rooms[i].x,rooms[i].y,1,0);c.x=player.x;c.y=player.y;
  assert.ok(interactDrySupplies(g,player));assert.equal(c.carrier,null);assert.equal(player.carryingItem,undefined);
  assert.ok(drySupplyInside(h,c.x,c.y));assert.equal(q.drySupplies.secured,i+1);
  assert.equal(q.drySupplies.unlocked,i===2);
 }
 assert.ok(crates.every(c=>c.carrier==null));
 const beforeGold=p.coins||0,beforePotions=p.inventory.filter(i=>i?.type==='potion').reduce((n,i)=>n+i.qty,0);
 const gold=crates.filter(c=>c.reward.type==='gold').reduce((n,c)=>n+c.reward.qty,0),potions=crates.filter(c=>c.reward.type==='potion').length;
 for(const c of crates){
  place(p,c.x,c.y+10);assert.match(drySupplyPrompt(g,p),/OPEN/);assert.ok(interactDrySupplies(g,p));assert.ok(c.opened);assert.equal(interactDrySupplies(g,p),false);
 }
 assert.equal(p.coins,beforeGold+gold);assert.equal(p.inventory.filter(i=>i?.type==='potion').reduce((n,i)=>n+i.qty,0),beforePotions+potions);
 tickBoardEncounters(g,s,.05,{});assert.ok(q.done);assert.equal(s.treasureMarks,1);
 tickBoardEncounters(g,s,.05,{});assert.equal(s.treasureMarks,1);
});

test('re-picking a sheltered crate lowers count; death and scene departure drop crate rather than losing it; saved rewards and carrier identities round trip',()=>{
 const {g,p,a,h,s,q,crates}=setup(),c=crates[0],room=indoors(g,h)[0];
 place(p,c.x,c.y+14);assert.ok(interactDrySupplies(g,p));place(p,room.x,room.y,1,0);c.x=p.x;c.y=p.y;assert.ok(interactDrySupplies(g,p));
 assert.equal(q.drySupplies.secured,1);place(p,c.x,c.y+10);assert.ok(interactDrySupplies(g,p));assert.equal(q.drySupplies.secured,0);
 p.hp=0;pulse(g,s,q);assert.equal(c.carrier,null);assert.equal(p.carryingItem,undefined);
 place(a,c.x,c.y+10);assert.ok(interactDrySupplies(g,a));const reward=structuredClone(c.reward);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 const saved=restored.trainTest.homesteadBoard.quests.find(q=>q.card.id==='wild-6').drySupplies.crates[0];
 assert.deepEqual(saved.reward,reward);assert.equal(saved.carrier,a.id);
 a.wildLandsRoom='shadow';g.trainTest.expeditionRoomActors={};reconcileDrySupplyCarry(g);assert.equal(c.carrier,null);assert.equal(a.carryingItem,undefined);
 assert.equal(q.drySupplies.unlocked,false);
});

test('legacy active marker event converts once into three physical crates; edited porch and partial footprint are excluded',()=>{
 const {g,h,s,q}=setup();const old={...q,drySupplies:undefined,group:999,index:3,carrier:99,heldAt:{x:0,y:0},steps:[{x:1,y:2}],card:{...q.card,mechanic:undefined,hazard:'leaks'}};
 s.quests=[old];assert.equal(pulse(g,s,old),false);assert.equal(old.index,0);assert.equal(old.carrier,undefined);assert.equal(old.drySupplies.crates.length,3);
 const records=old.drySupplies;assert.equal(pulse(g,s,old),false);assert.equal(old.drySupplies,records);
 assert.equal(drySupplyInside({floors:[{x:0,y:0,w:100,h:100,porch:true}]},50,50),false);
 assert.equal(drySupplyInside({floors:[{x:0,y:0,w:100,h:100}]},5,50),false);
});

