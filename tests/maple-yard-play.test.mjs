import test from 'node:test';
import assert from 'node:assert/strict';
import {courtBlocked,lots,makeCourtCars} from '../src/maple-court.mjs';
import {courtTarget,interactCourt} from '../src/maple-court-life.mjs';
import {advanceResidents,residents} from '../src/maple-court-people.mjs';
import {activity,parking,tickYard,borrower} from '../src/maple-yard-play.mjs';
import {BACKPACK_SLOTS} from '../src/items.mjs';

function setup(f,dx=0,dy=0,time=90){
 const p={id:1,hp:40,maxHp:100,x:f.cx+dx,y:f.cy+dy,inventory:[]};
 const g={time,sky:{elapsed:time},players:[p],house:{furniture:[],vehicles:makeCourtCars()},
  trainTest:{design:{},finalGame:{neighborhood:true},time},message(m){this.last=m;}};
 const blocked=g.blocked=(x,y)=>courtBlocked(x,y,8,g.house.vehicles);
 function step(input={},use=false,jump=false){
  g.time+=.05;
  g.sky.elapsed+=.05;
  tickYard(g,p,input,use,jump,.05,blocked);
 }
 return {g,p,step,blocked};
}
test('Each yard prop has a reachable interaction on a clear approach',()=>{
 for(const l of lots)for(const f of l.props){
  if(f.kind==='chair')continue;
  const {g,p,blocked}=setup(f);
  let reached=false;
  for(let i=0;i<16&&!reached;i++){
   const a=i*Math.PI/8;
   p.x=f.cx+(f.w/2+16)*Math.cos(a);p.y=f.cy+(f.h/2+16)*Math.sin(a);
   if(blocked(p.x,p.y)||courtTarget(g,p)?.yard!==f)continue;
   interactCourt(g,p);
   reached=activity(g,p)?.f===f;
  }
  assert.ok(reached,l.index+' '+f.kind);
 }
});
test('Bikes and scooters steer, stop at fences and are shared and returned',()=>{
 for(const f of [lots[0].props[3],lots[0].props[6],lots[2].props[0]]){
  const {g,p,step,blocked}=setup(f,f.kind==='repair'?44:0,24);
  assert.ok(interactCourt(g,p));
  assert.equal(borrower(g,f),activity(g,p));
  const q={...p,id:2};g.players.push(q);
  assert.notEqual(courtTarget(g,q)?.yard,f);
  const y=p.y;
  for(let i=0;i<90;i++){step({y:-1});assert.ok(!blocked(p.x,p.y));}
  assert.ok(p.y<y-10&&blocked(p.x,p.y-4));
  step({},true);
  assert.equal(parking(g).get(f).x,p.x);
  assert.equal(courtTarget(g,p)?.yard,f);
  interactCourt(g,p);assert.equal(activity(g,p).f,f);
  step({},false,true);g.time+=31;
  assert.equal(parking(g).size,0);
 }
});
test('Both Parks return shots. Placement and timing score a match, missed shots lose it',()=>{
 const f=lots[1].props[0];
 for(const side of [-1,1]){
  const {g,p,step,blocked}=setup(f,72*side,0,189);
  interactCourt(g,p);
  const s=activity(g,p);
  assert.equal(s.opponent,side===-1?'June Park':'Wes Park');
  for(let i=0;i<900&&activity(g,p);i++){
   advanceResidents(g,blocked);
   const swing=s.dir===1&&s.phase>.72&&!s.swing;
   step({y:Math.sign(f.cy+s.to-p.y)},side===-1&&swing);
   if(i===15)assert.deepEqual(residents(g).filter(a=>a.yardUse?.f===f).map(a=>a.name),[s.opponent]);
  }
  assert.equal(activity(g,p),undefined);
  assert.equal(side===-1?s.you:s.them,3);
 }
 const {g,p,step}=setup(f,72);
 interactCourt(g,p);assert.equal(activity(g,p).opponent,undefined);
 step({},false,true);assert.equal(activity(g,p),undefined);
});
test('Cooking waits for both sides and gives one inventory hamburger per completed meal',()=>{
 const f=lots[0].props[0],{g,p,step}=setup(f,0,26);
 for(let meal=0;meal<2;meal++){
  interactCourt(g,p);step({},true);
  assert.ok(!activity(g,p).flipped);
  for(let i=0;i<2;i++){for(let k=0;k<31;k++)step();step({},true);}
  assert.equal(p.hp,40);assert.equal(activity(g,p),undefined);
  assert.deepEqual(p.inventory,[{type:'maple_hamburger',qty:meal+1}]);
  step({},true);assert.equal(p.inventory[0].qty,meal+1);
 }
});
test('A cooked hamburger waits on the grill until inventory has room',()=>{
 const {g,p,step}=setup(lots[0].props[0],0,26);
 p.inventory=Array.from({length:BACKPACK_SLOTS},()=>({type:'wood',qty:999}));
 interactCourt(g,p);
 for(let side=0;side<2;side++){for(let k=0;k<31;k++)step();step({},true);}
 assert.ok(activity(g,p)?.flipped);assert.equal(p.inventory.length,BACKPACK_SLOTS);
 p.inventory.pop();step({},true);
 assert.equal(activity(g,p),undefined);
 assert.deepEqual(p.inventory.at(-1),{type:'maple_hamburger',qty:1});
 step({},true);assert.equal(p.inventory.at(-1).qty,1);
});
