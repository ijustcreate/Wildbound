import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildHomestead} from '../src/wild-homestead-layout.mjs';
import {beginBoardEncounter,tickBoardEncounters} from '../src/wild-board-encounters.mjs';
import {wildBoardCards} from '../src/wild-board-cards.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {openRaidDoor} from '../src/zombie-house-raid.mjs';
function setup(){
 const g=new Game(()=>.31,{deferWorld:true}),p=g.addPlayer('keyboard','Defender');
 g.persist=g.onSound=()=>{};enterWildLands(g,{persistent:true,homeStart:true});
 const house=wildHomestead(g.trainTest.design),home={x:house.board.x+house.board.w/2,y:house.board.y+house.board.h/2},s=g.trainTest.homesteadBoard={quests:[]};
 const card=structuredClone(wildBoardCards.find(c=>c.id==='wild-4')),q=beginBoardEncounter(g,s,card,home,p.id,home);
 return {g,p,house,home,s,card,q};
}
const live=(g,q)=>g.enemies.filter(e=>e.group===q.group&&e.hp>0);
const issued=q=>q.homeRaid.members.filter(m=>m.status!=='queued');
const inside=(h,e)=>h.floors.some(f=>e.x>f.x&&e.x<f.x+f.w&&e.y>f.y&&e.y<f.y+f.h);
const advance=(g,s,dt=.016)=>tickBoardEncounters(g,s,dt,{});
test('three board, five distinct other rooms and five safe outdoor spawns; all target board',()=>{
 const {g,p,house,home,s,card,q}=setup(),members=issued(q);
 assert.equal(members.length,13);assert.equal(live(g,q).length,13);
 assert.equal(members.filter(m=>m.zone==='board').length,3);
 assert.equal(new Set(members.filter(m=>m.zone==='room').map(m=>m.spawnRoom)).size,5);
 assert.equal(members.filter(m=>m.zone==='outside').length,5);
 for(const e of live(g,q)){assert.equal(inside(house,e),e.boardCardMember<8);assert.equal(e.houseRaid,true);assert.deepEqual(e.raidBoard,home);}
 for(const a of live(g,q))for(const b of live(g,q))if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=35);
 const exterior=live(g,q).filter(e=>e.boardCardMember>=8);
 assert.ok(new Set(exterior.map(e=>Math.round(Math.atan2(e.y-home.y,e.x-home.x)*2/Math.PI))).size>=3);
 assert.equal(beginBoardEncounter(g,s,card,home,p.id,home),q);assert.equal(live(g,q).length,13);
});
test('inside defeats release exactly two reinforcements, then delayed boss wave survives real save/reload',()=>{
 let {g,s,q}=setup();
 advance(g,s,20);assert.equal(issued(q).length,13);
 for(const i of [0,1]){
  live(g,q).find(e=>e.boardCardMember===i).hp=0;advance(g,s);assert.equal(issued(q).length,14+i);
 }
 for(const e of live(g,q))e.hp=0;
 advance(g,s);assert.equal(issued(q).length,15);assert.equal(q.homeRaid.phase,'warning');assert.equal(q.done,false);
 assert.ok(q.steps[0].label.includes('Bellkeeper'));
 const stored=JSON.parse(JSON.stringify(saveSession(g)));g=restoreSession(stored);g.persist=g.onSound=()=>{};s=g.trainTest.homesteadBoard;q=s.quests[0];
 advance(g,s,2.4);assert.equal(issued(q).length,15);
 advance(g,s,.2);assert.equal(issued(q).length,20);
 assert.equal(live(g,q).filter(e=>e.zombieVariant==='gravebell').length,1);
 assert.equal(live(g,q).filter(e=>e.zombieVariant==='runner').length,4);
 assert.equal(new Set(issued(q).map(m=>m.actorId)).size,20);
 assert.equal(q.done,false);
 const savedAgain=JSON.parse(JSON.stringify(saveSession(g)));g=restoreSession(savedAgain);g.persist=g.onSound=()=>{};s=g.trainTest.homesteadBoard;q=s.quests[0];
 assert.equal(live(g,q).length,5);advance(g,s,20);assert.equal(live(g,q).length,5);
 for(const e of live(g,q))e.hp=0;
 advance(g,s);assert.equal(q.done,true);const marks=s.treasureMarks;advance(g,s,10);assert.equal(s.treasureMarks,marks);
});
test('luring all ordinary zombies outside does not softlock; doors open only at real contact',()=>{
 const {g,house,s,q}=setup();
 const exterior=live(g,q).find(e=>e.boardCardMember===8);
 for(const e of live(g,q)){e.x=exterior.x;e.y=exterior.y;e.hp=0;}
 advance(g,s);assert.equal(issued(q).length,15);
 const door=house.doors.find(d=>d.kind==='door'&&!d.open);
 const actor=live(g,q)[0];actor.x=door.x+door.w/2;actor.y=door.y+door.h/2+28;
 assert.equal(openRaidDoor(g,actor),true);assert.equal(door.open,true);
 const other=house.doors.find(d=>d.kind==='door'&&!d.open);
 actor.x=other.x-200;actor.y=other.y-200;
 assert.equal(openRaidDoor(g,actor),false);assert.equal(other.open,false);
});
