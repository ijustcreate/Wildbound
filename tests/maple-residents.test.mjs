import test from 'node:test';
import assert from 'node:assert/strict';
import {neighbors,residentAt,residents,standBlocked,neighborTarget,visitNeighbor} from '../src/maple-court-people.mjs';
import {courtBlocked,X,Y,lots,inCottage} from '../src/maple-court.mjs';
import {BACKPACK_SLOTS} from '../src/items.mjs';

test('Each household walks a clear round trip and goes home before dark',()=>{
 assert.equal(new Set(neighbors.map(n=>n.lot)).size,8);
 for(const n of neighbors){
  for(let k=0;k<=2500;k++){
   const t=k/10,a=residentAt(n,t);
   assert.ok(!courtBlocked(a.x,a.y,6)&&!standBlocked({sky:{elapsed:t}},a.x,a.y,6),a.name+' at '+t);
  }
  const g={sky:{elapsed:255},players:[]};
  const atHome=residents(g).find(a=>a.id===n.actor.id);
  assert.ok(inCottage(n.home,atHome));
  assert.equal(neighborTarget(g,atHome.homeUse?.anchor||atHome)?.person?.id,n.actor.id);
  assert.equal(neighborTarget({sky:{elapsed:105}},residentAt(n,105))?.person?.id,n.actor.id);
  assert.ok(!residentAt(n,105).indoors);
 }
});
test('A full bag does not consume the daily lemonade allowance',()=>{
 const g={sky:{elapsed:90},message(){}},p={x:X(76),y:Y(103),hp:1,maxHp:120,
  inventory:Array.from({length:BACKPACK_SLOTS},()=>({type:'wood',qty:999}))};
 const use=()=>visitNeighbor(g,p,neighborTarget(g,p));
 use();assert.equal(p.mapleLemonDay,undefined);
 p.inventory.pop();use();
 assert.equal(p.inventory.filter(i=>i.type==='maple_lemonade').length,1);
 use();assert.equal(p.inventory.find(i=>i.type==='maple_lemonade').qty,1);
});
test('Both garages admit the full width and length of the neighborhood cars',()=>{
 const bays=lots.map(l=>l.garage).filter(Boolean);
 assert.equal(bays.length,2);
 for(const {x,y,w,h,west} of bays){
  for(let d=-72;d<=144;d+=4)for(const side of [-36,0,36]){
   const px=west?x+d:x+w/2+side,py=west?y+h/2+side:y+h-d;
   assert.ok(!courtBlocked(px,py,1,[]));
  }
 }
});
test('Both children staff the counter. Free cups reset the following day and bread needs a coin',()=>{
 const g={sky:{elapsed:90},message:()=>{}},p={x:X(76),y:Y(103),hp:1,maxHp:120,coins:0,inventory:[]};
 assert.equal(neighbors.filter(n=>n.actor.size===35&&Math.hypot(residentAt(n,90).x-p.x,residentAt(n,90).y-p.y)<52).length,2);
 const use=()=>visitNeighbor(g,p,neighborTarget(g,p));
 use();use();assert.equal(p.hp,1);assert.deepEqual(p.inventory,[{type:'maple_lemonade',qty:1}]);
 g.sky.elapsed=360;
 assert.equal(neighborTarget(g,p),null);
 assert.equal(standBlocked(g,X(76),Y(101),8),false);
 g.sky.elapsed=570;use();assert.equal(p.hp,1);assert.equal(p.inventory[0].qty,2);
 p.x=X(29);p.y=Y(309);use();assert.equal(p.hp,1);
 p.coins=1;use();assert.equal(p.hp,46);assert.equal(p.coins,0);
});
