
import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildBoardCards} from '../src/wild-board-cards.mjs';
import {beginBoardEncounter,tickBoardEncounters,availablePieces} from '../src/wild-board-encounters.mjs';
import {wildHomestead} from '../src/wild-homestead-layout.mjs';
import {waterAt} from '../src/environment.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {navigateKitchenMonkey,tickKitchenDisposition} from '../src/kitchen-monkeys.mjs';
import {tickBananaAttack} from '../src/enemy-banana.mjs';
import {tickBoardBananas} from '../src/kitchen-monkey-projectiles.mjs';
import {clearShot} from '../src/navigation.mjs';
function setup(){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer');
 g.persist=g.onSound=()=>{};
 assert.ok(enterWildLands(g,{persistent:true,homeStart:true,finalGame:true}).ok);
 g.trainTest.preparing=false;
 const s=g.trainTest.homesteadBoard={},home={x:p.x,y:p.y},card=wildBoardCards.find(c=>c.id==='wild-12');
 const q=beginBoardEncounter(g,s,card,home,p.id,home),house=wildHomestead(g.trainTest.design);
 const monkeys=()=>g.enemies.filter(e=>e.group===q.group&&e.hp>0&&!e.escaped);
 return {g,p,s,q,house,monkeys};
}
test('Eight unique dry kitchen monkeys, three unique banana objectives, cap and restore',()=>{
 const {g,p,s,q,house,monkeys}=setup();
 assert.equal(monkeys().length,8);assert.equal(q.kitchenInitial,8);
 const kitchen=house.floorZones.find(r=>r.material==='checker');
 for(const a of monkeys()){
  assert.ok(a.x>kitchen.x&&a.x<kitchen.x+kitchen.w&&a.y>kitchen.y&&a.y<kitchen.y+kitchen.h);
  assert.equal(waterAt(g,a.x,a.y),'grass');
  assert.ok(!g.blocked(a.x,a.y,9,false,false,false,0));
  assert.ok(monkeys().filter(b=>a!==b).every(b=>Math.hypot(a.x-b.x,a.y-b.y)>=22));
 }
 assert.equal(availablePieces(q).length,3);
 assert.equal(new Set(q.steps.map(a=>a.x+','+a.y)).size,3);
 for(let i=0;i<4;i++)tickBoardEncounters(g,s,5,{});
 assert.equal(monkeys().length,12);
 const incoming=monkeys().filter(e=>e.kitchenIncoming);
 assert.equal(incoming.length,4);assert.ok(incoming.every(a=>house.floors.every(f=>a.x<f.x||a.x>f.x+f.w||a.y<f.y||a.y>f.y+f.h)));
 const saved=JSON.parse(JSON.stringify(saveSession(g))),next=restoreSession(saved);
 assert.equal(next.trainTest.homesteadBoard.quests[0].kitchenInitial,8);
 for(const point of q.steps){Object.assign(p,point);tickBoardEncounters(g,s,.05,{keyboard:{interact:true}});tickBoardEncounters(g,s,.05,{keyboard:{}});}
 assert.equal(q.done,true);assert.equal(monkeys().length,12);assert.ok(monkeys().every(a=>a.kitchenFlee&&a.throwTime===0));
 tickBoardEncounters(g,s,60,{});assert.equal(monkeys().length,12,'no reinforcement after completion');
});
test('Kitchen monkey opens a real closed door en route; locked door remains shut',()=>{
 const {g,p,house,monkeys}=setup(),e=monkeys()[0];g.enemies=[e];
 const d=house.doors.find(a=>a.x===8022&&a.y===6730);
 assert.ok(d&&!d.open);Object.assign(e,{x:d.x+d.w/2,y:d.y-48});Object.assign(p,{x:d.x+d.w/2,y:d.y+48});
 for(let i=0;i<130&&e.y<d.y+30;i++){g.time+=.05;navigateKitchenMonkey(g,e,p,.05);}
 assert.ok(d.open,'opened actual house door');assert.ok(e.y>d.y+25,'crossed threshold');
 d.open=false;d.locked=true;Object.assign(e,{x:d.x+d.w/2,y:d.y-48});
 for(let i=0;i<40;i++){g.time+=.05;navigateKitchenMonkey(g,e,p,.05);}
 assert.equal(d.open,false,'locked door was not opened');
});
test('Native kitchen throw launches one finite prop and harms player only along valid ray',()=>{
 const {g,p,monkeys}=setup(),e=monkeys()[0];g.enemies=[e];
 let found=false;
 for(let i=0;i<16;i++){const a=i*Math.PI/8;const target={x:e.x+Math.cos(a)*92,y:e.y+Math.sin(a)*92};if(!g.blocked(target.x,target.y,8,false,false,false,0)&&clearShot(g,e,target)){Object.assign(p,target);found=true;break;}}
 assert.ok(found,'clear throw position');
 e.bananaTimer=0;e.cooldown=0;e.flash=0;p.hp=p.maxHp=100;
 const prior=p.hp;
 assert.ok(tickBananaAttack(g,e,p,.05,true,{}));
 assert.ok(e.pendingBanana&&!g.bananas.length);
 for(let i=0;i<30;i++){g.time+=.05;tickBananaAttack(g,e,p,.05,false,{});tickBoardBananas(g,.05);}
 assert.ok(p.hp<prior);assert.equal(g.bananas.length,0);
});

